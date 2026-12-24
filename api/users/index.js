import { json, requireActiveSession, loadUsers, saveUsers, hashPassword, safeUser, loadBusinesses } from '../_lib/core.js';
import crypto from 'node:crypto';

export default async function handler(req,res) {
  const session = await requireActiveSession(req,res);
  if (!session) return;
  if (req.method === 'GET') {
    if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can manage users.'});
    try { const {value} = await loadUsers(session.tenantId); return json(res,200,{users:value.map(safeUser)}); }
    catch(e) { return json(res,502,{error:e.message}); }
  }
  if (req.method === 'DELETE') {
    const id = String(req.query?.id || '').trim();
    if (!id) return json(res,400,{error:'A user ID is required.'});
    try {
      const {value:users,sha} = await loadUsers(session.tenantId);
      const target = users.find(item => String(item.id) === id);
      if (!target) return json(res,404,{error:'Team member not found.'});
      if (session.role === 'Admin' && !['Staff','Viewer'].includes(target.role)) return json(res,403,{error:'Business Admins can remove Staff and Viewer accounts only.'});
      if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can remove team members.'});
      await saveUsers(session.tenantId,users.filter(item => String(item.id) !== id),sha);
      return json(res,200,{success:true,removedUserId:id});
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Could not remove team member.'}); }
  }
  if (req.method === 'POST') {
    if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can add users.'});
    const {name,email,password,role='Staff'} = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 10 || password.length > 200) return json(res,400,{error:'Provide a name, valid email and password of at least 10 characters.'});
    if (!['Admin','Staff','Viewer'].includes(role) || (session.role === 'Admin' && role !== 'Staff' && role !== 'Viewer')) return json(res,403,{error:'You cannot assign that role.'});
    try {
      const {value:users,sha} = await loadUsers(session.tenantId);
      if (users.length >= 100) return json(res,409,{error:'This workspace has reached its 100-user limit.'});
      const normalized = email.trim().toLowerCase();
      const {value:businesses} = await loadBusinesses();
      if (normalized === process.env.LEKHVEDA_OWNER_EMAIL?.trim().toLowerCase()) return json(res,409,{error:'A user with this email already exists.'});
      for (const business of businesses) {
        const {value:existingUsers} = await loadUsers(business.id);
        if (existingUsers.some(u=>u.email===normalized)) return json(res,409,{error:'This email is already assigned to a Lekhveda business.'});
      }
      const user = {id:crypto.randomUUID(),name:name.trim(),email:normalized,role,tenantId:session.tenantId,active:true,passwordHash:hashPassword(password),createdAt:new Date().toISOString()};
      await saveUsers(session.tenantId,[...users,user],sha);
      return json(res,201,{user:safeUser(user)});
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Could not save user.'}); }
  }
  res.setHeader('Allow','GET, POST, DELETE');
  return json(res,405,{error:'Method not allowed'});
}
