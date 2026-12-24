import crypto from 'node:crypto';

const DATA_REPO = process.env.LEKHVEDA_DATA_REPO || 'BharcodeLabs/lekhveda-data';
const COOKIE = 'lekhveda_session';
const SESSION_TTL = 60 * 60 * 12;
const COLLECTIONS = new Set([
  'bills','clients','products','expenses','receipts','purchases','suppliers',
  'purchase-orders','debit-notes','cash-book','transfers','stock-adjustments',
  'bank-statements','templates','recurring','productions','staff','attendance','job-work','client-material','trash','meta','profile'
]);

export function json(res, status, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(payload);
}
export function method(req, allowed) {
  if (!allowed.includes(req.method)) {
    return { error: true, response: json(req.res, 405, { error: 'Method not allowed' }) };
  }
  return { error: false };
}
function secret() {
  const value = process.env.LEKHVEDA_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('LEKHVEDA_SESSION_SECRET must be at least 32 characters.');
  return value;
}
function b64(value) { return Buffer.from(value).toString('base64url'); }
function sign(value) { return crypto.createHmac('sha256', secret()).update(value).digest('base64url'); }
export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const iterations = 210000;
  const derived = crypto.pbkdf2Sync(String(password), salt, iterations, 32, 'sha256').toString('hex');
  return `pbkdf2$${iterations}$${salt}$${derived}`;
}
export function verifyPassword(password, encoded) {
  try {
    const [kind, rounds, salt, expected] = String(encoded).split('$');
    if (kind !== 'pbkdf2' || !/^\d+$/.test(rounds) || !salt || !expected) return false;
    const actual = crypto.pbkdf2Sync(String(password), salt, Number(rounds), 32, 'sha256');
    const target = Buffer.from(expected, 'hex');
    return actual.length === target.length && crypto.timingSafeEqual(actual, target);
  } catch { return false; }
}
export function issueSession(user) {
  const payload = b64(JSON.stringify({ ...user, exp: Math.floor(Date.now()/1000) + SESSION_TTL }));
  const token = `${payload}.${sign(payload)}`;
  return token;
}
export function setSession(res, token) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL}`);
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`);
}
export function getSession(req) {
  try {
    const raw = String(req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='));
    if (!raw) return null;
    const token = raw.slice(COOKIE.length+1);
    const [payload, signature] = token.split('.');
    if (!payload || !signature || !crypto.timingSafeEqual(Buffer.from(sign(payload)), Buffer.from(signature))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Math.floor(Date.now()/1000)) return null;
    return data;
  } catch { return null; }
}
export function requireSession(req, res) {
  const session = getSession(req);
  if (!session) { json(res, 401, { error: 'Authentication required' }); return null; }
  return session;
}

// Re-check cloud account and workspace status on every protected API request.
// Removing a member or archiving a business therefore revokes existing cookies,
// not just the ability to sign in again.
export async function requireActiveSession(req, res) {
  const session = requireSession(req, res);
  if (!session) return null;
  const configuredOwnerEmail = String(process.env.LEKHVEDA_OWNER_EMAIL || '').trim().toLowerCase();
  const isPlatformOwner = session.role === 'Owner' && session.id === 'owner'
    && Boolean(configuredOwnerEmail) && session.email === configuredOwnerEmail;
  if (session.role === 'Owner' && !isPlatformOwner) {
    clearSession(res);
    json(res,401,{error:'Platform Owner access is restricted to the configured global Owner account.'});
    return null;
  }
  try {
    const {value:businesses} = await loadBusinesses();
    const business = businesses.find(item => item.id === session.tenantId && item.active !== false);
    if (!business) {
      clearSession(res);
      json(res, 401, {error:'This business workspace is no longer active. Sign in to another workspace.'});
      return null;
    }
    if (!isPlatformOwner && !hasActiveRental(business)) {
      clearSession(res);
      json(res, 402, {error:'This Lekhveda rental is pending payment, suspended, or expired. Contact your business administrator.'});
      return null;
    }
    if (!isPlatformOwner) {
      const {value:users} = await loadUsers(session.tenantId);
      const account = users.find(item => item.id === session.id && item.active !== false
        && item.email === session.email && item.role === session.role);
      if (!account) {
        clearSession(res);
        json(res, 401, {error:'This team account has been removed or deactivated. Sign in with an active account.'});
        return null;
      }
    }
    return session;
  } catch {
    json(res, 503, {error:'Could not verify workspace access. Please retry.'});
    return null;
  }
}
export function canRead(session) { return ['Owner','Admin','Staff','Viewer'].includes(session.role); }
export function canWrite(session, collection) {
  if (session.role === 'Owner' || session.role === 'Admin') return true;
  if (session.role !== 'Staff') return false;
  return ['bills','clients','products','expenses','receipts','purchases','cash-book'].includes(collection);
}
function token() {
  const value = process.env.LEKHVEDA_DATA_TOKEN;
  if (!value) throw new Error('LEKHVEDA_DATA_TOKEN is not configured in Vercel.');
  return value;
}
async function github(path, options = {}) {
  const response = await fetch(`https://api.github.com/repos/${DATA_REPO}/contents/${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token()}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers || {})
    }
  });
  if (response.status === 404) return { missing: true };
  const data = await response.json().catch(()=>({}));
  if (!response.ok) {
    const error = new Error(data.message || `GitHub storage error: ${response.status}`);
    error.status = response.status === 409 || response.status === 422 ? 409 : 502;
    throw error;
  }
  return data;
}
export async function readStore(path, fallback) {
  const result = await github(path);
  if (result.missing) return { value: fallback, sha: null };
  return { value: JSON.parse(Buffer.from(result.content, 'base64').toString('utf8')), sha: result.sha };
}
export async function writeStore(path, value, sha = null) {
  const body = {
    message: 'Lekhveda cloud data update',
    content: Buffer.from(JSON.stringify(value, null, 2)).toString('base64'),
    ...(sha ? { sha } : {})
  };
  const result = await github(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return result.content?.sha || null;
}

export async function appendHistory(tenantId, entry) {
  const path = `tenants/${tenantId}/records/edit-history.json`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const {value,sha} = await readStore(path, []);
    const rows = Array.isArray(value) ? value : [];
    const next = [...rows, entry].slice(-1000);
    if (JSON.stringify(next).length > 700000) return false;
    try {
      await writeStore(path, next, sha);
      return true;
    } catch (error) {
      if (error.status !== 409 || attempt === 3) throw error;
    }
  }
  return false;
}

export function collectionPath(session, collection) {
  if (!COLLECTIONS.has(collection)) return null;
  return `tenants/${session.tenantId}/records/${collection}.json`;
}
export async function loadBusinesses() {
  const {value,sha} = await readStore('businesses.json', [{id:'default',name:'My Business',createdAt:null}]);
  const rows = Array.isArray(value) ? value : [];
  if (!rows.some(item => item?.id === 'default')) rows.unshift({id:'default',name:'My Business',createdAt:null});
  return {value:rows,sha};
}
export async function saveBusinesses(businesses, sha) {
  return writeStore('businesses.json', businesses, sha);
}

// Existing tenants without a rental object are treated as legacy workspaces
// until the Owner explicitly assigns them a rental. New tenants are pending
// until a manual payment is verified by the platform Owner.
export function hasActiveRental(business) {
  if (!business || business.id === 'default' || !business.rental) return true;
  const rental = business.rental;
  if (rental.status !== 'active') return false;
  const expiry = Date.parse(rental.expiresAt || '');
  return Number.isFinite(expiry) && expiry > Date.now();
}
export async function loadBusinessScope(session) {
  const [{value:profile},{value:businesses}] = await Promise.all([
    readStore(`tenants/${session.tenantId}/records/profile.json`, {}),
    loadBusinesses()
  ]);
  const business = businesses.find(item => item.id === session.tenantId);
  return {
    gstin: String(profile?.gstin || '').trim().toUpperCase(),
    name: String(profile?.businessName || business?.name || 'My Business').trim().toLowerCase()
  };
}

function recordBusinessIdentity(record) {
  const profile = record?.data?.profile || {};
  return {
    gstin: String(profile.gstin || record?.ownerGstin || '').trim().toUpperCase(),
    name: String(profile.businessName || record?.ownerName || '').trim().toLowerCase()
  };
}

export function belongsToBusiness(record, session, scope) {
  if (session.role !== 'Admin') return true;
  if (!record || typeof record !== 'object') return false;
  if (record.businessId) return record.businessId === session.tenantId;
  const identity = recordBusinessIdentity(record);
  if (identity.gstin && scope.gstin) return identity.gstin === scope.gstin;
  if (identity.name && scope.name) return identity.name === scope.name;
  return false;
}

export function stampBusinessRecord(record, session, scope, {allowUnassigned = true} = {}) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    const error = new Error('A business record must be an object.');
    error.status = 400;
    throw error;
  }
  if (session.role !== 'Admin') return record;
  if (record.businessId && record.businessId !== session.tenantId) {
    const error = new Error('This record belongs to a different business workspace.');
    error.status = 403;
    throw error;
  }
  if (record.businessId === session.tenantId) return record;
  const identity = recordBusinessIdentity(record);
  if (identity.gstin && scope.gstin && identity.gstin !== scope.gstin) {
    const error = new Error('This record belongs to a different business GSTIN.');
    error.status = 403;
    throw error;
  }
  if (identity.name && scope.name && identity.name !== scope.name
      && !(identity.gstin && scope.gstin && identity.gstin === scope.gstin)) {
    const error = new Error('This record belongs to a different business.');
    error.status = 403;
    throw error;
  }
  if (!record.businessId && !identity.gstin && !identity.name && !allowUnassigned) return null;
  return {
    ...record,
    businessId: session.tenantId,
    ...(record.ownerGstin || scope.gstin ? {ownerGstin:record.ownerGstin || scope.gstin} : {}),
    ...(record.ownerName || scope.name ? {ownerName:record.ownerName || scope.name} : {})
  };
}

export async function loadUsers(tenantId) {
  return readStore(`tenants/${tenantId}/users.json`, []);
}
export async function saveUsers(tenantId, users, sha) {
  return writeStore(`tenants/${tenantId}/users.json`, users, sha);
}
export function safeUser(user) {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}
