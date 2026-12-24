import { useEffect, useState } from 'react';

const shell = { minHeight:'100vh', display:'grid', placeItems:'center', padding:24, background:'radial-gradient(circle at 10% 10%, #f3e6d9 0, #fffaf4 42%, #f8f5f1 100%)', color:'#29151a', fontFamily:'Inter, system-ui, sans-serif' };
const card = { width:'min(100%, 420px)', background:'rgba(255,255,255,.88)', border:'1px solid rgba(91,31,42,.13)', borderRadius:24, padding:32, boxShadow:'0 24px 80px rgba(57,24,30,.12)' };
const field = { width:'100%', boxSizing:'border-box', border:'1px solid #e4d9d4', borderRadius:12, padding:'13px 14px', fontSize:15, outlineColor:'#7b3442', background:'#fff' };

export default function CloudAuthGate({ children }) {
  const enabled = import.meta.env.PROD;
  const [status,setStatus] = useState(enabled ? 'checking' : 'local');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [user,setUser] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'})
      .then(async r => {
        if (!alive) return;
        if (r.ok) { const data=await r.json(); setUser(data.user); setStatus('authenticated'); }
        else setStatus('login');
      })
      .catch(() => { if (alive) { setStatus('unavailable'); setError('Cannot reach Lekhveda cloud services. Check your connection and try again.'); } });
    return () => { alive=false; };
  },[enabled]);

  if (!enabled || status === 'local') return children;
  if (status === 'checking') return <div style={shell}><div style={card}><div style={{fontSize:12,letterSpacing:2,color:'#8b5960',fontWeight:700}}>BHARCODE LABS</div><h1 style={{margin:'10px 0 4px',fontSize:30}}>Lekhveda</h1><p style={{color:'#806f70'}}>Securing your workspace…</p></div></div>;
  if (status === 'authenticated') return <><div style={{position:'fixed',zIndex:10000,right:16,top:16,display:'flex',gap:10,alignItems:'center',background:'rgba(255,250,244,.94)',border:'1px solid #eadfda',borderRadius:999,padding:'7px 10px 7px 14px',boxShadow:'0 4px 20px #32131b18',fontSize:12,color:'#58313a'}}><span>{user?.name || user?.email} · {user?.role}</span><button onClick={async()=>{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});setUser(null);setStatus('login');}} style={{border:0,borderRadius:999,padding:'7px 11px',background:'#5b1f2a',color:'#fff',cursor:'pointer'}}>Sign out</button></div>{children}</>;
  return <main style={shell}><section style={card}><div style={{fontSize:12,letterSpacing:2,color:'#8b5960',fontWeight:700}}>BHARCODE LABS</div><h1 style={{fontSize:32,margin:'10px 0 4px',letterSpacing:-1}}>Lekhveda</h1><p style={{margin:'0 0 26px',color:'#806f70'}}>Sign in to your business workspace.</p><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({email,password})});const data=await r.json();if(!r.ok)throw new Error(data.error || 'Sign in failed.');setUser(data.user);setStatus('authenticated');}catch(err){setError(err.message || 'Unable to sign in.');}finally{setBusy(false);}}}><label style={{display:'block',fontSize:13,fontWeight:600,marginBottom:7}}>Email address</label><input style={{...field,marginBottom:16}} type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/><label style={{display:'block',fontSize:13,fontWeight:600,marginBottom:7}}>Password</label><input style={{...field,marginBottom:18}} type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/><button disabled={busy} style={{width:'100%',border:0,borderRadius:12,padding:14,background:'#5b1f2a',color:'#fff',fontSize:15,fontWeight:700,cursor:busy?'wait':'pointer',opacity:busy ? .7 : 1}}>{busy?'Signing in…':'Sign in securely'}</button></form>{error && <p role="alert" style={{color:'#a52d38',fontSize:13,marginTop:14}}>{error}</p>}{status==='unavailable' && <p style={{fontSize:12,color:'#806f70'}}>Cloud service unavailable. Refresh the page when your connection is restored.</p>}<div style={{borderTop:'1px solid #eee3df',marginTop:24,paddingTop:16,fontSize:11,color:'#927f80',lineHeight:1.6}}>Your session is protected by a secure, HTTP-only cookie. Contact Bharcode Labs if your workspace administrator has not configured cloud access.</div></section></main>;
}
