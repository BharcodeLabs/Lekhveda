import assert from 'node:assert/strict';
import { collectionPath, hasActiveRental, safeUser } from '../api/_lib/core.js';

const future = new Date(Date.now() + 86400000).toISOString();
const past = new Date(Date.now() - 86400000).toISOString();

assert.equal(hasActiveRental({id:'default'}), true, 'the platform workspace is not a customer rental');
assert.equal(hasActiveRental({id:'legacy-tenant'}), true, 'legacy tenants remain available until assigned a rental');
assert.equal(hasActiveRental({id:'new-tenant',rental:{status:'pending_payment'}}), false, 'pending payment blocks tenant access');
assert.equal(hasActiveRental({id:'suspended-tenant',rental:{status:'suspended',expiresAt:future}}), false, 'suspension blocks tenant access');
assert.equal(hasActiveRental({id:'active-tenant',rental:{status:'active',expiresAt:future}}), true, 'paid current rental grants tenant access');
assert.equal(hasActiveRental({id:'expired-tenant',rental:{status:'active',expiresAt:past}}), false, 'expired rental blocks tenant access');
assert.equal(hasActiveRental({id:'invalid-expiry',rental:{status:'active',expiresAt:'not-a-date'}}), false, 'invalid expiry fails closed');

assert.equal(collectionPath({tenantId:'tenant-a'},'bills'),'tenants/tenant-a/records/bills.json');
assert.equal(collectionPath({tenantId:'tenant-b'},'bills'),'tenants/tenant-b/records/bills.json');
assert.notEqual(collectionPath({tenantId:'tenant-a'},'bills'),collectionPath({tenantId:'tenant-b'},'bills'));
assert.equal(collectionPath({tenantId:'tenant-a'},'unknown'),null);

const safe = safeUser({id:'u1',email:'test@example.com',passwordHash:'secret',role:'Admin'});
assert.equal(safe.passwordHash,undefined,'password hashes must not be returned to the browser');
assert.equal(safe.role,'Admin');

console.log('business-rental-test: 13 assertions passed');
