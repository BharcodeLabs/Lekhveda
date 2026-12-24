import crypto from 'node:crypto';
import { json, requireActiveSession, issueSession, setSession, loadBusinesses, saveBusinesses } from './_lib/core.js';

const ownerOnly = (session,res) => {
  if (session.role !== 'Owner') {
    json(res,403,{error:'Only the global Platform Owner can manage customer rentals.'});
    return false;
  }
  return true;
};

export default async function handler(req,res) {
  const session = await requireActiveSession(req,res);
  if (!session) return;

  if (req.method === 'GET') {
    try {
      const {value:businesses} = await loadBusinesses();
      const visible = session.role === 'Owner'
        ? businesses
        : businesses.filter(item => item.id === session.tenantId);
      const withRentalState = visible.map(item => ({...item,rentalExpired:Boolean(item.rental?.expiresAt && Date.parse(item.rental.expiresAt) <= Date.now())}));
      return json(res,200,{businesses:withRentalState,activeBusinessId:session.tenantId,canCreate:session.role === 'Owner'});
    } catch(error) {
      return json(res,502,{error:error.message || 'Could not load businesses.'});
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow','GET, POST');
    return json(res,405,{error:'Method not allowed'});
  }
  if (!ownerOnly(session,res)) return;

  const action = String(req.body?.action || '');
  try {
    const {value:businesses,sha} = await loadBusinesses();

    if (action === 'select') {
      const businessId = String(req.body?.businessId || '');
      const selected = businesses.find(item => item.id === businessId && item.active !== false);
      if (!selected) return json(res,404,{error:'Business workspace not found or archived.'});
      const token = issueSession({...session,tenantId:selected.id});
      setSession(res,token);
      return json(res,200,{ok:true,activeBusinessId:selected.id});
    }

    if (action === 'create') {
      const name = String(req.body?.name || '').trim();
      const planName = String(req.body?.planName || 'Standard').trim().slice(0,60) || 'Standard';
      const amountInr = Number(req.body?.amountInr);
      const durationDays = Number(req.body?.durationDays);
      if (name.length < 2 || name.length > 100) return json(res,400,{error:'Business name must be between 2 and 100 characters.'});
      if (!Number.isFinite(amountInr) || amountInr < 1 || amountInr > 1000000) return json(res,400,{error:'Enter a rental amount between ₹1 and ₹10,00,000.'});
      if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 366) return json(res,400,{error:'Rental duration must be between 1 and 366 days.'});
      if (businesses.length >= 50) return json(res,409,{error:'The account has reached its 50-business limit.'});
      const now = new Date().toISOString();
      const business = {
        id:`biz_${crypto.randomUUID().replace(/-/g,'').slice(0,20)}`,
        name,active:true,createdAt:now,
        rental:{
          model:'rental',planName,amountInr,durationDays,currency:'INR',
          status:'pending_payment',paymentStatus:'pending',
          createdAt:now,startsAt:null,expiresAt:null,payments:[]
        }
      };
      await saveBusinesses([...businesses,business],sha);
      return json(res,201,{business});
    }

    if (action === 'update-plan') {
      const businessId = String(req.body?.businessId || '');
      const planName = String(req.body?.planName || '').trim().slice(0,60);
      const amountInr = Number(req.body?.amountInr);
      const durationDays = Number(req.body?.durationDays);
      if (!businessId || businessId === 'default') return json(res,400,{error:'Select a customer business.'});
      if (planName.length < 2) return json(res,400,{error:'Plan name must be at least 2 characters.'});
      if (!Number.isFinite(amountInr) || amountInr < 1 || amountInr > 1000000) return json(res,400,{error:'Enter a rental amount between ₹1 and ₹10,00,000.'});
      if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 366) return json(res,400,{error:'Rental duration must be between 1 and 366 days.'});
      const target = businesses.find(item => item.id === businessId && item.active !== false);
      if (!target) return json(res,404,{error:'Business workspace not found.'});
      const now = new Date().toISOString();
      const rental = target.rental
        ? {...target.rental,planName,amountInr,durationDays,planUpdatedAt:now}
        : {model:'rental',planName,amountInr,durationDays,currency:'INR',status:'pending_payment',paymentStatus:'pending',createdAt:now,startsAt:null,expiresAt:null,payments:[]};
      const updated = {...target,rental};
      await saveBusinesses(businesses.map(item=>item.id===businessId?updated:item),sha);
      return json(res,200,{success:true,business:updated});
    }

    if (action === 'verify-payment') {
      const businessId = String(req.body?.businessId || '');
      const paymentReference = String(req.body?.paymentReference || '').trim();
      if (!businessId || businessId === 'default') return json(res,400,{error:'Select a customer business.'});
      if (paymentReference.length < 3 || paymentReference.length > 120) return json(res,400,{error:'Enter a valid UPI or bank payment reference.'});
      const target = businesses.find(item => item.id === businessId && item.active !== false);
      if (!target?.rental) return json(res,404,{error:'A rental-enabled business was not found.'});
      const now = new Date();
      const currentExpiry = Date.parse(target.rental.expiresAt || '');
      const base = Number.isFinite(currentExpiry) && currentExpiry > now.getTime() ? currentExpiry : now.getTime();
      const durationDays = Number(target.rental.durationDays);
      if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 366) return json(res,409,{error:'The rental duration is invalid. Edit the rental plan before activation.'});
      const expiresAt = new Date(base + durationDays * 86400000).toISOString();
      const payment = {
        id:crypto.randomUUID(),reference:paymentReference,
        amountInr:Number(target.rental.amountInr),currency:'INR',
        verifiedAt:now.toISOString(),verifiedBy:session.email,
        periodDays:durationDays
      };
      const updated = {
        ...target,
        rental:{
          ...target.rental,status:'active',paymentStatus:'verified',
          startsAt:target.rental.startsAt || now.toISOString(),
          expiresAt,lastPaymentAt:now.toISOString(),
          payments:[...(Array.isArray(target.rental.payments)?target.rental.payments:[]),payment].slice(-100)
        }
      };
      await saveBusinesses(businesses.map(item=>item.id===businessId?updated:item),sha);
      return json(res,200,{success:true,business:updated,payment});
    }

    if (action === 'suspend') {
      const businessId = String(req.body?.businessId || '');
      const target = businesses.find(item => item.id === businessId && item.active !== false);
      if (!target?.rental) return json(res,404,{error:'Rental-enabled business not found.'});
      const updated = {...target,rental:{...target.rental,status:'suspended',suspendedAt:new Date().toISOString(),paymentStatus:'verified'}};
      await saveBusinesses(businesses.map(item=>item.id===businessId?updated:item),sha);
      return json(res,200,{success:true,business:updated});
    }

    if (action === 'restore') {
      const businessId = String(req.body?.businessId || '');
      if (!businessId || businessId === 'default') return json(res,400,{error:'The platform workspace cannot be restored.'});
      const target = businesses.find(item => item.id === businessId);
      if (!target || target.active !== false) return json(res,404,{error:'Archived business workspace not found.'});
      const {archivedAt: _archivedAt,...retained} = target;
      const restored = {...retained,active:true,restoredAt:new Date().toISOString()};
      await saveBusinesses(businesses.map(item => item.id === businessId ? restored : item),sha);
      return json(res,200,{success:true,business:restored,preserved:true});
    }

    if (action === 'remove') {
      const businessId = String(req.body?.businessId || '');
      if (!businessId || businessId === 'default') return json(res,400,{error:'The default workspace cannot be removed.'});
      if (businessId === session.tenantId) return json(res,409,{error:'Switch to another business before archiving this workspace.'});
      const target = businesses.find(item => item.id === businessId);
      if (!target || target.active === false) return json(res,404,{error:'Active business workspace not found.'});
      const activeCount = businesses.filter(item => item.active !== false).length;
      if (activeCount <= 1) return json(res,409,{error:'At least one active business workspace must remain.'});
      const archivedAt = new Date().toISOString();
      await saveBusinesses(businesses.map(item => item.id === businessId ? {...item,active:false,archivedAt} : item),sha);
      return json(res,200,{success:true,businessId,archivedAt,preserved:true});
    }

    return json(res,400,{error:'Unknown business action.'});
  } catch(error) {
    return json(res,error.status || 502,{error:error.message || 'Could not update the business workspace.'});
  }
}
