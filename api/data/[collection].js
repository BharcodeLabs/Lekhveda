import { json, requireSession, collectionPath, readStore, writeStore, canRead, canWrite } from '../_lib/core.js';

export default async function handler(req,res) {
  const session = requireSession(req,res);
  if (!session) return;
  const collection = String(req.query.collection || '');
  const path = collectionPath(session,collection);
  if (!path) return json(res,404,{error:'Unknown data collection.'});
  if (req.method === 'GET') {
    if (!canRead(session)) return json(res,403,{error:'Read access denied.'});
    try { const {value} = await readStore(path,[]); return json(res,200,{data:value}); }
    catch(e) { return json(res,502,{error:e.message || 'Could not read cloud data.'}); }
  }
  if (req.method === 'PUT') {
    if (!canWrite(session,collection)) return json(res,403,{error:'Your role cannot modify this collection.'});
    const data = req.body?.data;
    if (!Array.isArray(data) && (data === null || typeof data !== 'object')) return json(res,400,{error:'Data must be an object or array.'});
    if (JSON.stringify(data).length > 900000) return json(res,413,{error:'Collection exceeds the 900 KB storage limit.'});
    try {
      const {sha} = await readStore(path,[]);
      await writeStore(path,data,sha);
      return json(res,200,{ok:true,savedAt:new Date().toISOString()});
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Could not save cloud data.'}); }
  }
  res.setHeader('Allow','GET, PUT');
  return json(res,405,{error:'Method not allowed'});
}
