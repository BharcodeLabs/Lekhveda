import { json, verifyPassword, issueSession, setSession, readStore, safeUser, loadBusinesses, hasActiveRental } from '../_lib/core.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow','POST'); return json(res,405,{error:'Method not allowed'}); }
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || password.length < 1 || password.length > 200) return json(res,400,{error:'Enter your email and password.'});
    const normalized = email.trim().toLowerCase();
    const ownerEmail = String(process.env.LEKHVEDA_OWNER_EMAIL || '').trim().toLowerCase();
    const ownerHash = process.env.LEKHVEDA_OWNER_PASSWORD_HASH || '';
    let user = null;
    if (ownerEmail && normalized === ownerEmail && verifyPassword(password, ownerHash)) {
      user = { id:'owner', email:ownerEmail, name:'Owner', role:'Owner', tenantId:'default', active:true };
    } else {
      const {value: businesses} = await loadBusinesses();
      for (const business of businesses.filter(item => item.active !== false && hasActiveRental(item))) {
        const {value: users} = await readStore(`tenants/${business.id}/users.json`, []);
        const match = users.find(u => u.email === normalized && u.tenantId === business.id && u.active !== false && ['Admin','Staff','Viewer'].includes(u.role) && verifyPassword(password, u.passwordHash));
        if (match) { user = match; break; }
      }
    }
    if (!user) return json(res,401,{error:'Invalid email or password.'});
    const token = issueSession({ id:user.id, email:user.email, name:user.name, role:user.role, tenantId:user.tenantId || 'default' });
    setSession(res, token);
    return json(res,200,{user:safeUser(user)});
  } catch (error) { return json(res,500,{error:error.message || 'Login failed.'}); }
}
