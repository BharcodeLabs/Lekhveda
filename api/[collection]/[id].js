import { json, requireActiveSession, readStore, writeStore, canWrite, loadBusinessScope, belongsToBusiness } from '../_lib/core.js';

const COLLECTIONS = new Set([
  'bills','clients','products','expenses','receipts','purchases','suppliers',
  'purchase-orders','debit-notes','cash-book','transfers','stock-adjustments',
  'bank-statements','templates','recurring','productions','staff','attendance',
  'job-work','client-material','profiles','trash'
]);

export default async function handler(req,res) {
  const session = await requireActiveSession(req,res);
  if (!session) return;
  const businessScope = session.role === 'Admin' ? await loadBusinessScope(session) : null;
  const collection = String(req.query?.collection || '');
  const id = String(req.query?.id || '');
  if (!collection || !id) return json(res,404,{error:'API route not found.'});

  try {
    // Device-local controls are intentionally replaced by workspace
    // authentication and Team roles in the cloud edition. Return explicit
    // compatibility responses instead of a misleading generic 404.
    if (collection === 'lock') {
      if (id === 'staff' && req.method === 'GET') return json(res,200,{pinSet:false,staff:[]});
      return json(res,409,{error:'The local application PIN is disabled in cloud workspaces. Use your Lekhveda sign-in and Team roles.'});
    }
    if (collection === 'phone-access') {
      return json(res,403,{error:'Device pairing is not enabled for cloud workspaces. Sign in with a team account.'});
    }
    if (collection === 'profiles' && id === 'unlock' && req.method === 'POST') {
      return json(res,409,{error:'Hidden-company PIN access is not enabled in cloud workspaces. Use Team roles to control workspace access.'});
    }

    if (collection === 'saved-pdf' && id === 'cancel-mark' && req.method === 'POST') {
      return json(res,409,{error:'Saved-PDF folder operations are desktop-only. Download the invoice PDF from the browser instead.'});
    }
    if (collection === 'products' && id === 'price-update' && req.method === 'POST') {
      return json(res,409,{error:'Bulk price-update import is not yet migrated to cloud storage.'});
    }

    if (collection === 'meta') {
      const key = id;
      if (['applock','stafflogins'].includes(key.toLowerCase())) return json(res,403,{error:'This key is reserved for authentication.'});
      const path = `tenants/${session.tenantId}/records/meta.json`;
      if (req.method === 'GET') {
        const {value} = await readStore(path,{});
        return json(res,200,{value:value[key] ?? null});
      }
      if (req.method === 'POST') {
        if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can change shared settings.'});
        if (!req.body || !Object.prototype.hasOwnProperty.call(req.body,'value')) return json(res,400,{error:'A value is required.'});
        for (let attempt=0;attempt<4;attempt++) {
          const {value,sha}=await readStore(path,{});
          const next={...value,[key]:req.body.value};
          if(JSON.stringify(next).length>700000) return json(res,413,{error:'Metadata exceeds the 700 KB cloud storage limit.'});
          try { await writeStore(path,next,sha); return json(res,200,{success:true}); }
          catch(error) { if(error.status!==409||attempt===3) throw error; }
        }
      }
      return json(res,405,{error:'Method not allowed'});
    }

    if (collection === 'number-series' && id === 'rename' && req.method === 'POST') {
      if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can rename invoice series.'});
      const {from,to}=req.body||{};
      if(!from||!to||typeof from!=='string'||typeof to!=='string'||from===to) return json(res,400,{error:'A valid source and destination business key are required.'});
      const path=`tenants/${session.tenantId}/records/meta.json`;
      for(let attempt=0;attempt<4;attempt++){
        const {value:meta,sha}=await readStore(path,{});
        const series={...(meta.invoiceNumberSeries||{})};
        if(!series[from]||series[to]) return json(res,200,{moved:false});
        series[to]=series[from]; delete series[from];
        const next={...meta,invoiceNumberSeries:series};
        for(const key of Object.keys(next)){
          if(key.startsWith('counter_')&&key.endsWith(`@${from}`)){
            const target=key.slice(0,-from.length)+to;
            next[target]=Math.max(Number(next[target])||0,Number(next[key])||0);
            delete next[key];
          }
        }
        try { await writeStore(path,next,sha); return json(res,200,{moved:true}); }
        catch(error) { if(error.status!==409||attempt===3) throw error; }
      }
    }

    if (!COLLECTIONS.has(collection)) return json(res,404,{error:'Unknown API collection.'});
    if (req.method === 'DELETE') {
      if (collection === 'profiles' && session.role === 'Admin') return json(res,403,{error:'Business Admins cannot remove or manage other business profiles.'});
      if (!canWrite(session,collection)) return json(res,403,{error:'Your role cannot delete this record type.'});
      const path=`tenants/${session.tenantId}/records/${collection}.json`;
      for(let attempt=0;attempt<4;attempt++){
        const {value,sha}=await readStore(path,[]);
        const records=Array.isArray(value)?value:[];
        const existing=records.find(item=>String(item.id)===id);
        if(!existing) return json(res,200,{success:true});
        if(session.role==='Admin' && !belongsToBusiness(existing,session,businessScope)) return json(res,403,{error:'This record is outside your assigned business.'});
        const {value:meta}=await readStore(`tenants/${session.tenantId}/records/meta.json`,{});
        const upTo=String(meta?.periodLock?.upTo||'');
        const date=collection==='bills'?String(existing.invoiceDate||''):String(existing.date||'');
        if(['bills','expenses','receipts','purchases','debit-notes','cash-book','stock-adjustments','transfers','job-work','client-material'].includes(collection)
          && /^\d{4}-\d{2}-\d{2}$/.test(date) && /^\d{4}-\d{2}-\d{2}$/.test(upTo) && date<=upTo) {
          return json(res,423,{error:'This record is dated within the closed accounting period.',code:'period-locked'});
        }
        if(collection==='bills'){
          const trashPath=`tenants/${session.tenantId}/records/trash.json`;
          const {value:trashValue,sha:trashSha}=await readStore(trashPath,[]);
          const trash=Array.isArray(trashValue)?trashValue:[];
          if(!trash.some(item=>String(item.id)===id)) await writeStore(trashPath,[...trash,{...existing,_trashedAt:new Date().toISOString()}],trashSha);
        }
        try { await writeStore(path,records.filter(item=>String(item.id)!==id),sha); return json(res,200,{success:true}); }
        catch(error) { if(error.status!==409||attempt===3) throw error; }
      }
    }
    res.setHeader('Allow','DELETE');
    return json(res,405,{error:'Method not allowed'});
  } catch(error) {
    return json(res,error.status||502,{error:error.message||'Cloud record operation failed.'});
  }
}
