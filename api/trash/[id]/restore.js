import { json, requireSession, readStore, writeStore, canWrite } from '../../_lib/core.js';

export default async function handler(req,res) {
  const session=requireSession(req,res); if(!session) return;
  if(req.method!=='POST') return json(res,405,{error:'Method not allowed'});
  if(!canWrite(session,'bills')) return json(res,403,{error:'Your role cannot restore invoices.'});
  const id=String(req.query?.id||'');
  if(!id) return json(res,400,{error:'An invoice id is required.'});
  const trashPath=`tenants/${session.tenantId}/records/trash.json`;
  const billsPath=`tenants/${session.tenantId}/records/bills.json`;
  try {
    for(let attempt=0;attempt<4;attempt++){
      const {value:trashValue,sha:trashSha}=await readStore(trashPath,[]);
      const trash=Array.isArray(trashValue)?trashValue:[];
      const item=trash.find(row=>String(row.id)===id);
      if(!item) return json(res,404,{error:'Trashed invoice not found.'});
      const {value:meta}=await readStore(`tenants/${session.tenantId}/records/meta.json`,{});
      const upTo=String(meta?.periodLock?.upTo||'');
      const date=String(item.invoiceDate||'');
      if(/^\d{4}-\d{2}-\d{2}$/.test(date)&&/^\d{4}-\d{2}-\d{2}$/.test(upTo)&&date<=upTo)
        return json(res,423,{error:'This invoice is dated within the closed accounting period.',code:'period-locked'});
      const {value:billsValue,sha:billsSha}=await readStore(billsPath,[]);
      const bills=Array.isArray(billsValue)?billsValue:[];
      if(bills.some(row=>String(row.id)===id)) return json(res,409,{error:'This invoice is already in the active list.'});
      try {
        await writeStore(billsPath,[...bills,item],billsSha);
        await writeStore(trashPath,trash.filter(row=>String(row.id)!==id),trashSha);
        return json(res,200,{success:true});
      } catch(error) { if(error.status!==409||attempt===3) throw error; }
    }
  } catch(error) { return json(res,error.status||502,{error:error.message||'Could not restore invoice.'}); }
}
