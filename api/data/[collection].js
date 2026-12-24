import { json, requireActiveSession, collectionPath, readStore, writeStore, canRead, canWrite, loadBusinessScope, belongsToBusiness, stampBusinessRecord } from '../_lib/core.js';

export default async function handler(req,res) {
  const session = await requireActiveSession(req,res);
  if (!session) return;
  const collection = String(req.query.collection || '');
  const path = collectionPath(session,collection);
  const businessScope = session.role === 'Admin' ? await loadBusinessScope(session) : null;
  if (!path) return json(res,404,{error:'Unknown data collection.'});
  if (req.method === 'GET') {
    if (!canRead(session)) return json(res,403,{error:'Read access denied.'});
    try {
      const {value} = await readStore(path,[]);
      if (session.role === 'Admin' && collection === 'profiles') return json(res,200,{data:[]});
      const data = session.role === 'Admin' && Array.isArray(value)
        ? value.filter(row => belongsToBusiness(row,session,businessScope))
        : value;
      return json(res,200,{data});
    }
    catch(e) { return json(res,502,{error:e.message || 'Could not read cloud data.'}); }
  }
  if (req.method === 'PUT') {
    if (!canWrite(session,collection)) return json(res,403,{error:'Your role cannot modify this collection.'});
    let data = req.body?.data;
    if (session.role === 'Admin' && collection === 'profiles') return json(res,403,{error:'Business Admins cannot create additional business profiles.'});
    if (!Array.isArray(data) && (data === null || typeof data !== 'object')) return json(res,400,{error:'Data must be an object or array.'});
    if (session.role === 'Admin' && Array.isArray(data)) { try { data = data.map(row => stampBusinessRecord(row,session,businessScope)); } catch(error) { return json(res,error.status || 403,{error:error.message}); } }
    if (JSON.stringify(data).length > 700000) return json(res,413,{error:'Collection exceeds the 900 KB storage limit.'});
    try {
      if (session.role === 'Admin' && Array.isArray(data)) {
        const {value:current,sha} = await readStore(path,[]);
        const rows = Array.isArray(current) ? current : [];
        const retained = rows.filter(row => !belongsToBusiness(row,session,businessScope));
        const hiddenIds = new Set(retained.map(row => String(row?.id ?? '')));
        if (data.some(row => hiddenIds.has(String(row?.id ?? '')))) return json(res,409,{error:'A record ID is already used by another business in this workspace.'});
        await writeStore(path,[...retained,...data],sha);
      } else {
        const {sha} = await readStore(path,[]);
        await writeStore(path,data,sha);
      }
      return json(res,200,{ok:true,savedAt:new Date().toISOString()});
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Could not save cloud data.'}); }
  }
  res.setHeader('Allow','GET, PUT');
  return json(res,405,{error:'Method not allowed'});
}
