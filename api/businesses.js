import crypto from 'node:crypto';
import { json, requireActiveSession, issueSession, setSession, loadBusinesses, saveBusinesses } from './_lib/core.js';

export default async function handler(req,res) {
  const session = await requireActiveSession(req,res);
  if (!session) return;

  if (req.method === 'GET') {
    try {
      const {value:businesses} = await loadBusinesses();
      const visible = session.role === 'Owner'
        ? businesses
        : businesses.filter(item => item.id === session.tenantId);
      return json(res,200,{businesses:visible,activeBusinessId:session.tenantId,canCreate:session.role === 'Owner'});
    } catch(error) {
      return json(res,502,{error:error.message || 'Could not load businesses.'});
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow','GET, POST');
    return json(res,405,{error:'Method not allowed'});
  }

  const action = String(req.body?.action || '');
  if (action === 'select') {
    if (session.role !== 'Owner') return json(res,403,{error:'Only the Owner can switch business workspaces.'});
    const businessId = String(req.body?.businessId || '');
    try {
      const {value:businesses} = await loadBusinesses();
      const selected = businesses.find(item => item.id === businessId && item.active !== false);
      if (!selected) return json(res,404,{error:'Business workspace not found or inactive.'});
      const token = issueSession({...session,tenantId:selected.id});
      setSession(res,token);
      return json(res,200,{ok:true,activeBusinessId:selected.id});
    } catch(error) {
      return json(res,502,{error:error.message || 'Could not switch business.'});
    }
  }

  if (action === 'create') {
    if (session.role !== 'Owner') return json(res,403,{error:'Only the Owner can create business workspaces.'});
    const name = String(req.body?.name || '').trim();
    if (name.length < 2 || name.length > 100) return json(res,400,{error:'Business name must be between 2 and 100 characters.'});
    try {
      const {value:businesses,sha} = await loadBusinesses();
      if (businesses.length >= 50) return json(res,409,{error:'The account has reached its 50-business limit.'});
      if (businesses.some(item => item.name.toLowerCase() === name.toLowerCase())) return json(res,409,{error:'A business with this name already exists.'});
      const business = {id:`biz_${crypto.randomUUID().replace(/-/g,'').slice(0,20)}`,name,active:true,createdAt:new Date().toISOString()};
      await saveBusinesses([...businesses,business],sha);
      return json(res,201,{business});
    } catch(error) {
      return json(res,error.status || 502,{error:error.message || 'Could not create business.'});
    }
  }

  if (action === 'remove') {
    if (session.role !== 'Owner') return json(res,403,{error:'Only the Owner can remove business workspaces.'});
    const businessId = String(req.body?.businessId || '');
    if (!businessId || businessId === 'default') return json(res,400,{error:'The default workspace cannot be removed.'});
    if (businessId === session.tenantId) return json(res,409,{error:'Switch to another business before removing this workspace.'});
    try {
      const {value:businesses,sha} = await loadBusinesses();
      const target = businesses.find(item => item.id === businessId);
      if (!target || target.active === false) return json(res,404,{error:'Active business workspace not found.'});
      const activeCount = businesses.filter(item => item.active !== false).length;
      if (activeCount <= 1) return json(res,409,{error:'At least one active business workspace must remain.'});
      const archivedAt = new Date().toISOString();
      const next = businesses.map(item => item.id === businessId ? {...item,active:false,archivedAt} : item);
      await saveBusinesses(next,sha);
      return json(res,200,{success:true,businessId,archivedAt,preserved:true});
    } catch(error) {
      return json(res,error.status || 502,{error:error.message || 'Could not remove business.'});
    }
  }

  return json(res,400,{error:'Unknown business action.'});
}
