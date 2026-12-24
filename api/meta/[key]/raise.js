import { json, requireSession, readStore, writeStore, canWrite } from '../../_lib/core.js';

export default async function handler(req,res) {
  const session=requireSession(req,res); if(!session) return;
  if(req.method!=='POST') return json(res,405,{error:'Method not allowed'});
  const key=String(req.query?.key||'');
  if(!/^counter_/.test(key)) return json(res,400,{error:'Only invoice counters can be raised.'});
  if(!canWrite(session,'bills')) return json(res,403,{error:'Write access denied.'});
  const requested=Math.floor(Number(req.body?.value));
  if(!Number.isFinite(requested)||requested<1||requested>999999999) return json(res,400,{error:'Invalid counter value.'});
  const path=`tenants/${session.tenantId}/records/meta.json`;
  try {
    for(let attempt=0;attempt<4;attempt++){
      const {value,sha}=await readStore(path,{});
      const next=Math.max(requested,Math.floor(Number(value[key])||0));
      if(next<=(Number(value[key])||0)) return json(res,200,{value:next});
      try { await writeStore(path,{...value,[key]:next},sha); return json(res,200,{value:next}); }
      catch(error) { if(error.status!==409||attempt===3) throw error; }
    }
  } catch(error) { return json(res,error.status||502,{error:error.message||'Could not raise invoice counter.'}); }
}
