import { json, requireActiveSession } from '../_lib/core.js';
export default async function handler(req,res) {
  if (req.method !== 'GET') { res.setHeader('Allow','GET'); return json(res,405,{error:'Method not allowed'}); }
  const session = await requireActiveSession(req,res);
  if (!session) return;
  return json(res,200,{user:{id:session.id,email:session.email,name:session.name,role:session.role,tenantId:session.tenantId}});
}
