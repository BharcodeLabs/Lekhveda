import assert from 'node:assert/strict';
import { belongsToBusiness, stampBusinessRecord } from '../api/_lib/core.js';

const session = {role:'Admin',tenantId:'biz_alpha'};
const scope = {gstin:'27ABCDE1234F1Z5',name:'acme supplies'};

assert.equal(belongsToBusiness({businessId:'biz_alpha'},session,scope),true);
assert.equal(belongsToBusiness({businessId:'biz_other'},session,scope),false);
assert.equal(belongsToBusiness({ownerGstin:'27ABCDE1234F1Z5'},session,scope),true);
assert.equal(belongsToBusiness({ownerName:'ACME SUPPLIES'},session,scope),true);
assert.equal(belongsToBusiness({ownerGstin:'09AAAAA0000A1Z0',ownerName:'Acme Supplies'},session,scope),false);
assert.equal(belongsToBusiness({id:'unassigned'},session,scope),false);
assert.equal(belongsToBusiness({id:'any'}, {role:'Owner',tenantId:'biz_alpha'},scope),true);

const stamped = stampBusinessRecord({id:'invoice-1'},session,scope);
assert.equal(stamped.businessId,'biz_alpha');
assert.equal(stamped.ownerGstin,scope.gstin);
assert.equal(stamped.ownerName,scope.name);
assert.equal(belongsToBusiness(stamped,session,scope),true);
assert.equal(stampBusinessRecord({id:'legacy-unassigned'},session,scope,{allowUnassigned:false}),null);
assert.throws(
  () => stampBusinessRecord({id:'foreign',ownerGstin:'09AAAAA0000A1Z0'},session,scope),
  error => error.status === 403
);
assert.throws(
  () => stampBusinessRecord({id:'foreign',businessId:'biz_other'},session,scope),
  error => error.status === 403
);

console.log('business-scope-test: 14 passed, 0 failed');
