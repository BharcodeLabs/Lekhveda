import { json, requireSession } from '../../_lib/core.js';

export default async function handler(req,res) {
  const session=requireSession(req,res); if(!session) return;
  if(req.method!=='POST') return json(res,405,{error:'Method not allowed'});
  return json(res,409,{error:'Recurring invoice generation has not yet been migrated to the cloud engine. The recurring templates remain stored safely.'});
}
