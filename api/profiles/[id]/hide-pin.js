import { json, requireSession } from '../../_lib/core.js';

export default async function handler(req,res) {
  const session=requireSession(req,res); if(!session) return;
  if(req.method!=='POST') return json(res,405,{error:'Method not allowed'});
  return json(res,409,{error:'Per-business hidden PINs are not available in the cloud workspace. Use Team roles to control access.'});
}
