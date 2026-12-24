import { json, requireActiveSession, readStore, writeStore, canWrite, appendHistory, loadBusinessScope, belongsToBusiness } from '../../_lib/core.js';

export default async function handler(req,res) {
  const session=await requireActiveSession(req,res); if(!session) return;
  const businessScope=session.role==='Admin' ? await loadBusinessScope(session) : null;
  const collection=String(req.query?.collection||'');
  const id=String(req.query?.id||'');
  const action=String(req.query?.action||'');
  if(!collection||!id||!action) return json(res,404,{error:'API route not found.'});

  try {
    if(collection==='meta' && (action==='raise'||action==='increment')) {
      if(req.method!=='POST') return json(res,405,{error:'Method not allowed'});
      if(!/^counter_/.test(id)) return json(res,400,{error:'Only invoice counters can be changed.'});
      if(!canWrite(session,'bills')) return json(res,403,{error:'Write access denied.'});
      const path=`tenants/${session.tenantId}/records/meta.json`;
      for(let attempt=0;attempt<4;attempt++){
        const {value,sha}=await readStore(path,{});
        const current=Math.max(0,Math.floor(Number(value[id])||0));
        let next;
        if(action==='raise'){
          const requested=Math.floor(Number(req.body?.value));
          if(!Number.isFinite(requested)||requested<1||requested>999999999) return json(res,400,{error:'Invalid counter value.'});
          next=Math.max(current,requested);
        } else {
          const start=Math.min(999999999,Math.max(1,Math.floor(Number(req.body?.start)||1)));
          next=Math.max(current+1,start);
        }
        if(next===current) return json(res,200,{value:next});
        try { await writeStore(path,{...value,[id]:next},sha); return json(res,200,{value:next}); }
        catch(error) { if(error.status!==409||attempt===3) throw error; }
      }
    }

    if(collection==='trash' && action==='restore') {
      if(req.method!=='POST') return json(res,405,{error:'Method not allowed'});
      if(!canWrite(session,'bills')) return json(res,403,{error:'Your role cannot restore invoices.'});
      const trashPath=`tenants/${session.tenantId}/records/trash.json`;
      const billsPath=`tenants/${session.tenantId}/records/bills.json`;
      for(let attempt=0;attempt<4;attempt++){
        const {value:trashValue,sha:trashSha}=await readStore(trashPath,[]);
        const trash=Array.isArray(trashValue)?trashValue:[];
        const item=trash.find(row=>String(row.id)===id);
        if(!item) return json(res,404,{error:'Trashed invoice not found.'});
        if(session.role==='Admin' && !belongsToBusiness(item,session,businessScope)) return json(res,403,{error:'This invoice is outside your assigned business.'});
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
          try {
            await appendHistory(session.tenantId,{
              at:new Date().toISOString(),kind:'bills',action:'restored',
              id:String(item.id||'').slice(0,100),
              number:String(item.invoiceNumber||item.id||'').slice(0,80),
              date:String(item.invoiceDate||'').slice(0,10),
              total:Number.isFinite(Number(item.totalAmount))?Number(item.totalAmount):undefined,
              actorRole:session.role
            });
          } catch(error) { console.warn('[lekhveda-history] restore append failed:',error.message); }
          return json(res,200,{success:true});
        } catch(error) { if(error.status!==409||attempt===3) throw error; }
      }
    }

    if(collection==='recurring' && action==='generate' && req.method==='POST')
      return json(res,409,{error:'Recurring invoice generation is not yet migrated to the cloud engine. Templates remain stored safely.'});
    if(collection==='profiles' && action==='hide-pin' && req.method==='POST')
      return json(res,409,{error:'Per-business hidden PINs are not available in the cloud workspace. Use Team roles to control access.'});

    return json(res,409,{error:'This action is not yet available in the cloud workspace.'});
  } catch(error) {
    return json(res,error.status||502,{error:error.message||'Cloud action failed.'});
  }
}
