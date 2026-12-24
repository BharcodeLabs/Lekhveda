import { json, requireSession } from '../../_lib/core.js';

export default async function handler(req,res) {
  const session=requireSession(req,res); if(!session) return;
  if(req.method!=='POST') return json(res,405,{error:'Method not allowed'});
  return json(res,409,{error:'Bulk price-update import is not yet migrated to cloud storage.'});
}
