import { json, requireSession, readStore, writeStore } from './_lib/core.js';

const DEFAULT_PROFILE = {
  businessName:'', address:'', state:'', gstin:'', pan:'', email:'', phone:'',
  bankName:'', accountNumber:'', ifsc:'', logo:'', signature:'', upiId:''
};

export default async function handler(req,res) {
  const session = requireSession(req,res);
  if (!session) return;
  const path = `tenants/${session.tenantId}/records/profile.json`;
  try {
    if (req.method === 'GET') {
      const {value} = await readStore(path,DEFAULT_PROFILE);
      return json(res,200,value);
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can edit business settings.'});
      const profile = req.body || {};
      if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return json(res,400,{error:'A business profile object is required.'});
      if (JSON.stringify(profile).length > 700000) return json(res,413,{error:'Business profile exceeds the 700 KB cloud storage limit.'});
      const {sha} = await readStore(path,DEFAULT_PROFILE);
      await writeStore(path,profile,sha);
      return json(res,200,{success:true});
    }
    res.setHeader('Allow','GET, POST, PUT');
    return json(res,405,{error:'Method not allowed'});
  } catch(error) {
    return json(res,error.status || 502,{error:error.message || 'Cloud profile operation failed.'});
  }
}
