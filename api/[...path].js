import { json, requireSession, readStore, writeStore, canWrite } from './_lib/core.js';
import crypto from 'node:crypto';

const MAP = new Set([
  'bills','clients','products','expenses','receipts','purchases','suppliers',
  'purchase-orders','debit-notes','cash-book','transfers','stock-adjustments',
  'bank-statements','templates','recurring','productions'
]);
const DEFAULT_PROFILE = {
  businessName:'', address:'', state:'', gstin:'', pan:'', email:'', phone:'',
  bankName:'', accountNumber:'', ifsc:'', logo:'', signature:'', upiId:''
};

export default async function handler(req,res) {
  const parts = Array.isArray(req.query.path) ? req.query.path : [];
  const collection = String(parts[0] || '');
  const id = parts[1] ? String(parts[1]) : '';
  if (!collection) return json(res,404,{error:'API route not found.'});
  const session = requireSession(req,res);
  if (!session) return;

  if (collection === 'profile') {
    const path = `tenants/${session.tenantId}/records/profile.json`;
    try {
      if (req.method === 'GET') {
        const {value} = await readStore(path,DEFAULT_PROFILE);
        return json(res,200,value);
      }
      if (req.method === 'POST' || req.method === 'PUT') {
        if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can edit business settings.'});
        const {sha} = await readStore(path,DEFAULT_PROFILE);
        await writeStore(path,req.body || {},sha);
        return json(res,200,{success:true});
      }
    } catch(e) { return json(res,e.status || 502,{error:e.message}); }
  }

  if (!MAP.has(collection)) return json(res,501,{error:`The ${collection} endpoint is not yet migrated to cloud storage.`});
  const path = `tenants/${session.tenantId}/records/${collection}.json`;
  try {
    const {value,sha} = await readStore(path,[]);
    const records = Array.isArray(value) ? value : [];
    if (req.method === 'GET' && !id) return json(res,200,records);
    if (req.method === 'POST' && !id) {
      if (!canWrite(session,collection)) return json(res,403,{error:'Your role cannot create or edit this record type.'});
      const record = req.body;
      if (!record || typeof record !== 'object' || Array.isArray(record)) return json(res,400,{error:'A record object is required.'});
      if (collection === 'bills' && !record.id) return json(res,400,{error:'Bill must have an id.'});
      if (!record.id) record.id = `${collection.slice(0,3)}_${crypto.randomUUID()}`;
      const index = records.findIndex(item=>String(item.id)===String(record.id));
      const overwrite = req.query.overwrite === '1' || req.query.overwrite === 'true';
      if (index >= 0 && collection === 'bills' && !overwrite) return json(res,409,{error:'A bill with this invoice number already exists',invoiceNumber:record.id});
      if (JSON.stringify(record).length > 700000) return json(res,413,{error:'Record exceeds the cloud storage limit.'});
      const next = [...records];
      if (index >= 0) next[index] = record; else next.push(record);
      await writeStore(path,next,sha);
      return json(res,200,collection === 'bills' ? {success:true} : {success:true,id:record.id});
    }
    if (req.method === 'DELETE' && id) {
      if (!canWrite(session,collection)) return json(res,403,{error:'Your role cannot delete this record type.'});
      const next = records.filter(item=>String(item.id)!==id);
      if (next.length === records.length) return json(res,200,{success:true});
      await writeStore(path,next,sha);
      return json(res,200,{success:true});
    }
    res.setHeader('Allow','GET, POST, DELETE');
    return json(res,405,{error:'Method not allowed'});
  } catch(e) { return json(res,e.status || 502,{error:e.message || 'Cloud storage request failed.'}); }
}
