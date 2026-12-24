import { json, requireActiveSession, readStore, writeStore, canWrite, appendHistory, loadBusinessScope, belongsToBusiness, stampBusinessRecord } from './_lib/core.js';
import crypto from 'node:crypto';

const MAP = new Set([
  'bills','clients','products','expenses','receipts','purchases','suppliers',
  'purchase-orders','debit-notes','cash-book','transfers','stock-adjustments',
  'bank-statements','templates','recurring','productions','staff','attendance','job-work','client-material','profiles','trash'
]);
const DEFAULT_PROFILE = {
  businessName:'', address:'', state:'', gstin:'', pan:'', email:'', phone:'',
  bankName:'', accountNumber:'', ifsc:'', logo:'', signature:'', upiId:''
};

export default async function handler(req,res) {
  // Vercel supplies a single dynamic segment as a string and deeper paths as an array.
  // Treating the single-segment form as [] made /api/profile return 404 on production.
  // This function is the one-segment API route. Deeper paths are handled by
  // api/[collection]/[id].js and explicit action routes.
  const rawCollection = req.query?.collection;
  let collection = rawCollection ? String(rawCollection) : '';
  if (!collection) {
    const pathname = String(req.url || req.originalUrl || req.path || '').split('?')[0];
    const apiAt = pathname.indexOf('/api/');
    collection = apiAt >= 0 ? pathname.slice(apiAt + 5).split('/').filter(Boolean)[0] || '' : '';
    try { collection = decodeURIComponent(collection); } catch { /* keep original */ }
  }
  const parts = [collection];
  const id = '';
  if (!collection) return json(res,404,{error:'API route not found.'});
  const session = await requireActiveSession(req,res);
  if (!session) return;
  const businessScope = session.role === 'Admin' ? await loadBusinessScope(session) : null;
  const visibleRows = rows => session.role === 'Admin' ? rows.filter(row => belongsToBusiness(row,session,businessScope)) : rows;

  const datedCollections = new Set(['bills','expenses','receipts','purchases','debit-notes','cash-book','stock-adjustments','transfers','job-work','client-material']);
  const recordDate = (kind,record) => {
    if (!record || typeof record !== 'object') return '';
    const raw = kind === 'bills' ? record.invoiceDate : (record.date || record.workDate || record.materialDate || '');
    return /^\d{4}-\d{2}-\d{2}$/.test(String(raw)) ? String(raw) : '';
  };
  const audit = async (kind, action, record) => {
    if (!record || typeof record !== 'object') return;
    const number = String(record.invoiceNumber || record.dnNumber || record.receiptNo || record.challanNo || record.name || record.id || '').slice(0,80);
    const date = String(kind === 'bills' ? record.invoiceDate : (record.date || record.workDate || record.materialDate || '')).slice(0,10);
    const total = Number(record.totalAmount ?? record.total ?? record.amount);
    try {
      await appendHistory(session.tenantId, {
        at:new Date().toISOString(), kind, action,
        id:String(record.id || '').slice(0,100), number, date,
        ...(Number.isFinite(total) ? {total} : {}),
        actorRole:session.role
      });
    } catch(error) {
      // The business write is already committed. Keep it successful, but
      // surface audit-store trouble in server logs without recording payloads.
      console.warn('[lekhveda-history] append failed:',error.message);
    }
  };
  const isPeriodLocked = async (kind,record) => {
    const date = recordDate(kind,record);
    if (!date || !datedCollections.has(kind)) return false;
    const {value:meta} = await readStore(`tenants/${session.tenantId}/records/meta.json`,{});
    const upTo = String(meta?.periodLock?.upTo || '');
    return /^\d{4}-\d{2}-\d{2}$/.test(upTo) && date <= upTo;
  };

  // Cloud backup export/import replaces the desktop server's local-folder
  // backup routes. Imports are owner/admin-only and merge by stable record id.
  const importMap = {
    bills:'bills', clients:'clients', termsTemplates:'templates', products:'products',
    expenses:'expenses', recurring:'recurring', receipts:'receipts', profiles:'profiles',
    purchases:'purchases', productions:'productions', purchaseOrders:'purchase-orders',
    debitNotes:'debit-notes', suppliers:'suppliers', stockAdjustments:'stock-adjustments',
    cashBook:'cash-book', bankStatements:'bank-statements', transfers:'transfers',
    staff:'staff', attendance:'attendance', jobWork:'job-work', clientMaterial:'client-material'
  };
  if (collection === 'export' && req.method === 'GET') {
    if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can export workspace data.'});
    try {
      const keys = Object.entries(importMap);
      const values = await Promise.all(keys.map(([,dir]) =>
        readStore(`tenants/${session.tenantId}/records/${dir}.json`,[])));
      const data = Object.fromEntries(keys.map(([key],i)=>{
        const rows=Array.isArray(values[i].value)?values[i].value:[];
        // PIN hashes are never returned in API responses or exported backups.
        const scopedRows = session.role === 'Admin' && key === 'profiles' ? [] : visibleRows(rows);
        return [key,key==='profiles'?scopedRows.map(item=>{if(!item||typeof item!=='object'||Array.isArray(item))return item;const {hideLock: _hideLock,_hideTries,...profile}=item;return profile;}):scopedRows];
      }));
      const profile = await readStore(`tenants/${session.tenantId}/records/profile.json`,DEFAULT_PROFILE);
      const meta = await readStore(`tenants/${session.tenantId}/records/meta.json`,{});
      const safeMeta = Object.fromEntries(Object.entries(meta.value || {}).filter(([key])=>!['applock','stafflogins'].includes(String(key).toLowerCase())));
      return json(res,200,{...data,profile:profile.value,meta:safeMeta,pictures:{},exportedAt:new Date().toISOString()});
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Cloud export failed.'}); }
  }
  if (collection === 'import' && req.method === 'POST') {
    if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can import workspace data.'});
    const data = req.body;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json(res,400,{error:'A backup object is required.'});
    if (JSON.stringify(data).length > 700000) return json(res,413,{error:'This backup exceeds the cloud import limit of 700 KB.'});
    const overwrite = req.query.overwrite === '1' || req.query.overwrite === 'true';
    const counts = {};
    try {
      for (const [key,dir] of Object.entries(importMap)) {
        if (!Array.isArray(data[key])) continue;
        if (session.role === 'Admin' && key === 'profiles') { counts[key] = {imported:0,skipped:data[key].length}; continue; }
        const path = `tenants/${session.tenantId}/records/${dir}.json`;
        const {value,sha} = await readStore(path,[]);
        const current = Array.isArray(value) ? value : [];
        let incoming = key==='profiles'
          ? data[key].map(item=>{if(!item||typeof item!=='object'||Array.isArray(item))return item;const {hideLock: _hideLock,_hideTries,...profile}=item;return profile;})
          : data[key];
        if (session.role === 'Admin') {
          incoming = incoming.map(item => stampBusinessRecord(item,session,businessScope,{allowUnassigned:false})).filter(Boolean);
        }
        const next = [...current];
        let added = 0, skipped = 0;
        for (const item of incoming) {
          if (!item || typeof item !== 'object' || Array.isArray(item) || !item.id) { skipped++; continue; }
          const index = next.findIndex(row=>String(row.id)===String(item.id));
          if (index >= 0) {
            if (session.role === 'Admin' && !belongsToBusiness(next[index],session,businessScope)) { skipped++; continue; }
            if (overwrite) { next[index] = item; added++; } else skipped++;
          } else { next.push(item); added++; }
        }
        if (added) {
          if (JSON.stringify(next).length > 700000) return json(res,413,{error:`Imported ${key} collection exceeds the 700 KB cloud storage limit.`});
          await writeStore(path,next,sha);
        }
        counts[key] = {imported:added,skipped};
      }
      if (data.profile && typeof data.profile === 'object' && !Array.isArray(data.profile)) {
        const path = `tenants/${session.tenantId}/records/profile.json`;
        const {sha} = await readStore(path,DEFAULT_PROFILE);
        if (overwrite || !sha) await writeStore(path,data.profile,sha);
      }
      if (data.meta && typeof data.meta === 'object' && !Array.isArray(data.meta)) {
        const path = `tenants/${session.tenantId}/records/meta.json`;
        const {sha} = await readStore(path,{});
        const safeMeta = Object.fromEntries(Object.entries(data.meta).filter(([key])=>!['applock','stafflogins'].includes(String(key).toLowerCase())));
        if (overwrite || !sha) await writeStore(path,safeMeta,sha);
      }
      return json(res,200,{success:true,counts,picturesImported:0,note:'Image attachments are not included in cloud backups yet.'});
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Cloud import failed.',counts}); }
  }

  // The desktop app's local PIN and paired-device mechanisms are intentionally
  // superseded by the authenticated cloud session and Team roles in production.
  // Profile images are stored inline in the cloud profile for this first
  // migration; there is no local picture directory to compact on Vercel.
  if ((collection === 'save-pdf' || collection === 'trash-pdf') && req.method === 'POST') {
    return json(res,409,{error:'Local saved-invoice folders are desktop-only. Use the browser PDF download instead.'});
  }
  if (collection === 'pictures-to-slim' && req.method === 'GET') return json(res,200,{names:[]});
  if (collection === 'pictures' && req.method === 'POST') return json(res,409,{error:'Picture compaction is not required for cloud-stored profile images.'});

  if (collection === 'lock') {
    if (req.method === 'GET' && parts[1] === 'staff') return json(res,200,{pinSet:false,staff:[]});
    if (req.method === 'GET' && parts.length === 1) return json(res,200,{enabled:false,length:0,lengths:[],staffOn:false});
    return json(res,409,{error:'Local app PINs are not used in the cloud workspace. Manage access from Team.'});
  }
  if (collection === 'phone-access') {
    return json(res,403,{error:'Device pairing is not enabled for cloud workspaces. Sign in with a team account.'});
  }
  if (collection === 'backup-folder' && req.method === 'GET') return json(res,200,{path:'',cloud:true});
  if (collection === 'backups' && req.method === 'GET') return json(res,200,[]);
  if (collection === 'control-panel' || collection === 'folder-safety') {
    return json(res,409,{error:'This desktop-only operation is not available in the cloud workspace.'});
  }

  if (collection === 'period-lock') {
    const metaPath = `tenants/${session.tenantId}/records/meta.json`;
    try {
      const {value:meta,sha} = await readStore(metaPath,{});
      const current = meta.periodLock && typeof meta.periodLock.upTo === 'string' ? meta.periodLock.upTo : '';
      if (req.method === 'GET') return json(res,200,{upTo:/^\d{4}-\d{2}-\d{2}$/.test(current)?current:''});
      if (req.method === 'POST') {
        if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can close or reopen the books.'});
        const upTo = String(req.body?.upTo ?? '');
        if (upTo && !/^\d{4}-\d{2}-\d{2}$/.test(upTo)) return json(res,400,{error:'Enter a valid date in YYYY-MM-DD format.'});
        const next = {...meta};
        if (upTo) next.periodLock = {upTo,at:new Date().toISOString()};
        else delete next.periodLock;
        await writeStore(metaPath,next,sha);
        await audit('books',upTo?'closed':'opened',{id:'period-lock',date:upTo});
        return json(res,200,{ok:true,upTo});
      }
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Could not update the book closing date.'}); }
  }
  if (collection === 'edit-history' && req.method === 'GET') {
    try {
      const {value} = await readStore(`tenants/${session.tenantId}/records/edit-history.json`,[]);
      const limit = Math.min(1000,Math.max(1,Number(req.query.limit)||200));
      return json(res,200,(Array.isArray(value)?value:[]).slice(-limit).reverse());
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Could not read edit history.'}); }
  }
  if (collection === 'number-series' && parts[1] === 'rename' && req.method === 'POST') {
    if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can rename invoice series.'});
    const {from,to} = req.body || {};
    if (!from || !to || typeof from !== 'string' || typeof to !== 'string' || from === to) return json(res,400,{error:'A valid source and destination business key are required.'});
    const metaPath = `tenants/${session.tenantId}/records/meta.json`;
    try {
      const {value:meta,sha} = await readStore(metaPath,{});
      const series = {...(meta.invoiceNumberSeries || {})};
      if (!series[from] || series[to]) return json(res,200,{moved:false});
      series[to] = series[from]; delete series[from];
      const next = {...meta,invoiceNumberSeries:series};
      for (const key of Object.keys(next)) {
        if (key.startsWith('counter_') && key.endsWith(`@${from}`)) {
          const target = key.slice(0,-from.length)+to;
          next[target] = Math.max(Number(next[target])||0,Number(next[key])||0);
          delete next[key];
        }
      }
      await writeStore(metaPath,next,sha);
      return json(res,200,{moved:true});
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Could not rename invoice series.'}); }
  }

  if (collection === 'meta' && parts[1]) {
    const key = String(parts[1]);
    if (['applock','stafflogins'].includes(key.toLowerCase())) return json(res,403,{error:'This key is reserved for authentication.'});
    const path = `tenants/${session.tenantId}/records/meta.json`;
    try {
      if (req.method === 'GET' && parts.length === 2) {
        const {value} = await readStore(path,{});
        return json(res,200,{value:value[key] ?? null});
      }
      if (req.method === 'POST' && parts.length === 2) {
        if (!['Owner','Admin'].includes(session.role)) return json(res,403,{error:'Only Owner or Admin can change shared settings.'});
        if (!req.body || !Object.prototype.hasOwnProperty.call(req.body,'value')) return json(res,400,{error:'A value is required.'});
        const {value,sha} = await readStore(path,{});
        const next = {...value,[key]:req.body.value};
        if (JSON.stringify(next).length > 700000) return json(res,413,{error:'Metadata exceeds the cloud storage limit.'});
        await writeStore(path,next,sha);
        return json(res,200,{success:true});
      }
      if (req.method === 'POST' && parts[2] === 'raise' && /^counter_/.test(key)) {
        if (!canWrite(session,'bills')) return json(res,403,{error:'Write access denied.'});
        const requested = Math.floor(Number(req.body?.value));
        if (!Number.isFinite(requested) || requested < 1 || requested > 999999999) return json(res,400,{error:'Invalid counter value.'});
        const {value,sha} = await readStore(path,{});
        const next = Math.max(requested,Math.floor(Number(value[key])||0));
        if (next > (Number(value[key])||0)) await writeStore(path,{...value,[key]:next},sha);
        return json(res,200,{value:next});
      }
      if (req.method === 'POST' && parts[2] === 'increment' && /^counter_/.test(key)) {
        if (!canWrite(session,'bills')) return json(res,403,{error:'Write access denied.'});
        for (let attempt=0; attempt<4; attempt++) {
          const {value,sha} = await readStore(path,{});
          const last = Math.max(0,Math.floor(Number(value[key])||0));
          const start = Math.min(999999999,Math.max(1,Math.floor(Number(req.body?.start)||1)));
          const next = Math.max(last+1,start);
          try {
            await writeStore(path,{...value,[key]:next},sha);
            return json(res,200,{value:next});
          } catch(error) {
            if (error.status !== 409 || attempt === 3) throw error;
          }
        }
      }
    } catch(e) { return json(res,e.status || 502,{error:e.message || 'Cloud metadata operation failed.'}); }
  }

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
        if (JSON.stringify(req.body || {}).length > 700000) return json(res,413,{error:'Business profile exceeds the cloud storage limit.'});
        await writeStore(path,req.body || {},sha);
        return json(res,200,{success:true});
      }
    } catch(e) { return json(res,e.status || 502,{error:e.message}); }
  }

  if (!MAP.has(collection)) return json(res,501,{error:`The ${collection} endpoint is not yet migrated to cloud storage.`});
  const path = `tenants/${session.tenantId}/records/${collection}.json`;
  try {
    if (req.method === 'GET' && !id) {
      const {value} = await readStore(path,[]);
      const rows=Array.isArray(value)?value:[];
      // A Business Admin operates one assigned business workspace. The legacy
      // in-workspace profile switcher represents additional businesses, so it
      // must not expose those profiles to an Admin account.
      if (collection === 'profiles' && session.role === 'Admin') return json(res,200,[]);
      return json(res,200,collection==='profiles'
        ? rows.map(item=>{if(!item||typeof item!=='object'||Array.isArray(item))return item;const {hideLock: _hideLock,_hideTries,...profile}=item;return profile;})
        : visibleRows(rows));
    }
    if (collection === 'trash' && req.method === 'POST' && id && parts[2] === 'restore') {
      if (!canWrite(session,'bills')) return json(res,403,{error:'Your role cannot restore invoices.'});
      for (let attempt=0; attempt<4; attempt++) {
        const {value:trashValue,sha:trashSha} = await readStore(path,[]);
        const trash = Array.isArray(trashValue)?trashValue:[];
        const trashed = trash.find(item=>String(item.id)===id);
        if (!trashed) return json(res,404,{error:'Trashed invoice not found.'});
        if (await isPeriodLocked('bills',trashed)) return json(res,423,{error:'This invoice is dated within the closed accounting period.',code:'period-locked'});
        const billsPath = `tenants/${session.tenantId}/records/bills.json`;
        const {value:billsValue,sha:billsSha} = await readStore(billsPath,[]);
        const bills = Array.isArray(billsValue)?billsValue:[];
        if (bills.some(item=>String(item.id)===id)) return json(res,409,{error:'This invoice is already in the active list.'});
        try {
          await writeStore(billsPath,[...bills,trashed],billsSha);
          await writeStore(path,trash.filter(item=>String(item.id)!==id),trashSha);
          return json(res,200,{success:true});
        } catch(error) {
          if (error.status!==409 || attempt===3) throw error;
        }
      }
    }
    if (req.method === 'POST' && !id) {
      if (collection === 'profiles' && session.role === 'Admin') return json(res,403,{error:'Business Admins can manage their assigned business but cannot create additional businesses.'});
      if (!canWrite(session,collection)) return json(res,403,{error:'Your role cannot create or edit this record type.'});
      let record = req.body;
      if (!record || typeof record !== 'object' || Array.isArray(record)) return json(res,400,{error:'A record object is required.'});
      if (session.role === 'Admin') { try { record = stampBusinessRecord(record,session,businessScope); } catch(error) { return json(res,error.status || 403,{error:error.message}); } }
      if (collection === 'bills' && !record.id) return json(res,400,{error:'Bill must have an id.'});
      if (!record.id) record.id = `${collection.slice(0,3)}_${crypto.randomUUID()}`;
      const overwrite = req.query.overwrite === '1' || req.query.overwrite === 'true';
      if (JSON.stringify(record).length > 700000) return json(res,413,{error:'Record exceeds the cloud storage limit.'});
      for (let attempt=0; attempt<4; attempt++) {
        const {value,sha} = await readStore(path,[]);
        const records = Array.isArray(value)?value:[];
        const previous = records.find(item=>String(item.id)===String(record.id));
        if (session.role === 'Admin' && previous && !belongsToBusiness(previous,session,businessScope)) return json(res,403,{error:'This record belongs to another business and cannot be changed.'});
        if (await isPeriodLocked(collection,previous) || await isPeriodLocked(collection,record)) {
          return json(res,423,{error:'This record is dated within the closed accounting period.',code:'period-locked'});
        }
        const index = records.findIndex(item=>String(item.id)===String(record.id));
        if (index>=0 && collection==='bills' && !overwrite) return json(res,409,{error:'A bill with this invoice number already exists',invoiceNumber:record.id});
        const next=[...records];
        if(index>=0) next[index]=record; else next.push(record);
        if(JSON.stringify(next).length>700000) return json(res,413,{error:'Collection exceeds the 700 KB cloud storage limit.'});
        try {
          await writeStore(path,next,sha);
          await audit(collection,previous?'updated':'created',record);
          return json(res,200,collection==='bills'?{success:true}:{success:true,id:record.id,record,entry:record});
        } catch(error) {
          if(error.status!==409 || attempt===3) throw error;
        }
      }
    }
    if (req.method === 'DELETE' && id) {
      if (!canWrite(session,collection)) return json(res,403,{error:'Your role cannot delete this record type.'});
      for (let attempt=0; attempt<4; attempt++) {
        const {value,sha} = await readStore(path,[]);
        const records = Array.isArray(value)?value:[];
        const existing = records.find(item=>String(item.id)===id);
        if (!existing) return json(res,200,{success:true});
        if (session.role === 'Admin' && !belongsToBusiness(existing,session,businessScope)) return json(res,403,{error:'This record is outside your assigned business.'});
        if (await isPeriodLocked(collection,existing)) return json(res,423,{error:'This record is dated within the closed accounting period.',code:'period-locked'});
        if (collection==='bills') {
          const trashPath=`tenants/${session.tenantId}/records/trash.json`;
          const {value:trashValue,sha:trashSha}=await readStore(trashPath,[]);
          const trash=Array.isArray(trashValue)?trashValue:[];
          if(!trash.some(item=>String(item.id)===id)) await writeStore(trashPath,[...trash,{...existing,_trashedAt:new Date().toISOString()}],trashSha);
        }
        try {
          await writeStore(path,records.filter(item=>String(item.id)!==id),sha);
          await audit(collection,'deleted',existing);
          return json(res,200,{success:true});
        } catch(error) {
          if(error.status!==409 || attempt===3) throw error;
        }
      }
    }
    res.setHeader('Allow','GET, POST, DELETE');
    return json(res,405,{error:'Method not allowed'});
  } catch(e) { return json(res,e.status || 502,{error:e.message || 'Cloud storage request failed.'}); }
}
