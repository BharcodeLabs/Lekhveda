import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Users, LogOut } from 'lucide-react';

const shell = { minHeight:'100vh', display:'grid', placeItems:'center', padding:24, background:'radial-gradient(ellipse at 12% 0%,rgba(190,211,255,.52),transparent 36%),radial-gradient(ellipse at 92% 18%,rgba(224,207,255,.45),transparent 32%),linear-gradient(145deg,#f8faff,#f3f6ff 52%,#f9f7ff)', color:'#17223b', fontFamily:'Poppins,Inter,system-ui,sans-serif' };
const card = { width:'min(100%, 420px)', background:'rgba(255,255,255,.76)', border:'1px solid rgba(255,255,255,.86)', borderRadius:26, padding:34, boxShadow:'0 18px 55px rgba(70,88,140,.1),inset 0 1px 0 rgba(255,255,255,.9)', backdropFilter:'blur(22px)' };
const field = { width:'100%', boxSizing:'border-box', border:'1px solid rgba(148,163,184,.28)', borderRadius:12, padding:'13px 14px', fontSize:14, outlineColor:'#6558e8', background:'rgba(255,255,255,.88)', color:'#17223b', fontFamily:'Poppins,Inter,system-ui,sans-serif' };
const primary = { border:0, borderRadius:12, padding:'11px 15px', background:'linear-gradient(135deg,#766cf0,#5d52d8)', color:'#fff', fontWeight:700, cursor:'pointer', boxShadow:'0 7px 18px rgba(101,88,232,.2)' };
const subtle = { border:'1px solid rgba(148,163,184,.25)', borderRadius:11, padding:'10px 13px', background:'rgba(255,255,255,.76)', color:'#5d52d8', fontWeight:600, cursor:'pointer' };

export default function CloudAuthGate({ children }) {
  const enabled = import.meta.env.PROD;
  const [status,setStatus] = useState(enabled ? 'checking' : 'local');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [user,setUser] = useState(null);
  const [teamOpen,setTeamOpen] = useState(false);
  const [teamUsers,setTeamUsers] = useState([]);
  const [teamLoading,setTeamLoading] = useState(false);
  const [teamError,setTeamError] = useState('');
  const [newMember,setNewMember] = useState({name:'',email:'',password:'',role:'Staff'});
  const [businesses,setBusinesses] = useState([]);
  const [ownerConsole,setOwnerConsole] = useState(()=>new URLSearchParams(window.location.search).get('workspace') !== '1');
  const [ownerSearch,setOwnerSearch] = useState('');
  const [ownerFilter,setOwnerFilter] = useState('all');
  const [businessOpen,setBusinessOpen] = useState(false);
  const [businessManageOpen,setBusinessManageOpen] = useState(false);
  const [removingBusiness,setRemovingBusiness] = useState('');
  const [removingUser,setRemovingUser] = useState('');
  const [newBusinessName,setNewBusinessName] = useState('');
  const [newBusinessPlan,setNewBusinessPlan] = useState('Standard');
  const [newBusinessAmount,setNewBusinessAmount] = useState('499');
  const [newBusinessDays,setNewBusinessDays] = useState('30');
  const [businessError,setBusinessError] = useState('');
  const [businessBusy,setBusinessBusy] = useState(false);
  const [sidebarHost,setSidebarHost] = useState(null);

  useEffect(() => {
    if (status !== 'authenticated') { setSidebarHost(null); return; }
    const host = document.querySelector('.sidebar');
    if (host) setSidebarHost(host);
    return () => setSidebarHost(null);
  }, [status, ownerConsole]);

  const loadBusinesses = useCallback(async () => {
    const response = await fetch('/api/businesses',{credentials:'same-origin',cache:'no-store'});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load business workspaces.');
    setBusinesses(data.businesses || []);
  }, []);

  async function selectBusiness(businessId, enterWorkspace = false) {
    if (!businessId) return;
    if (businessId === user?.tenantId) { if (enterWorkspace) { window.history.replaceState({},'',`${window.location.pathname}?workspace=1`); setOwnerConsole(false); } return; }
    setBusinessBusy(true);
    setBusinessError('');
    try {
      const response = await fetch('/api/businesses',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action:'select',businessId})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not switch business.');
      if (enterWorkspace) window.location.assign(`${window.location.pathname}?workspace=1`);
      else window.location.assign(window.location.pathname);
    } catch(error) {
      setBusinessError(error.message || 'Could not switch business.');
      setBusinessBusy(false);
    }
  }

  async function createBusiness(event) {
    event.preventDefault();
    setBusinessBusy(true);
    setBusinessError('');
    try {
      const response = await fetch('/api/businesses',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action:'create',name:newBusinessName,planName:newBusinessPlan,amountInr:Number(newBusinessAmount),durationDays:Number(newBusinessDays)})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not create business.');
      const next = [...businesses,data.business];
      setBusinesses(next);
      setNewBusinessName('');
      setNewBusinessPlan('Standard');
      setNewBusinessAmount('499');
      setNewBusinessDays('30');
      setBusinessOpen(false);
      setBusinessError('Tenant created. Assign a Business Admin from its workspace after payment activation.');
    } catch(error) {
      setBusinessError(error.message || 'Could not create business.');
      setBusinessBusy(false);
    }
  }

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'})
      .then(async r => {
        if (!alive) return;
        if (r.ok) { const data=await r.json(); setUser(data.user); setOwnerConsole(data.user?.role === 'Owner' && new URLSearchParams(window.location.search).get('workspace') !== '1'); document.documentElement.dataset.cloudRole = data.user?.role || ''; setStatus('authenticated'); try { await loadBusinesses(); } catch { /* workspace list can be retried from the selector */ } }
        else setStatus('login');
      })
      .catch(() => { if (alive) { setStatus('unavailable'); setError('Cannot reach Lekhveda cloud services. Check your connection and try again.'); } });
    return () => { alive=false; };
  },[enabled,loadBusinesses]);

  async function openTeam() {
    setTeamOpen(true);
    setTeamLoading(true);
    setTeamError('');
    try {
      const response = await fetch('/api/users',{credentials:'same-origin',cache:'no-store'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load team members.');
      setTeamUsers(data.users || []);
    } catch(e) { setTeamError(e.message || 'Could not load team members.'); }
    finally { setTeamLoading(false); }
  }

  async function removeMember(member) {
    const canRemove = user?.role === 'Owner' || (user?.role === 'Admin' && ['Staff','Viewer'].includes(member.role));
    if (!canRemove || removingUser) return;
    const confirmed = window.confirm(`Remove ${member.name} (${member.email}) from this business? They will no longer be able to sign in. Their business records will remain unchanged.`);
    if (!confirmed) return;
    setRemovingUser(member.id);
    setTeamError('');
    try {
      const response = await fetch(`/api/users?id=${encodeURIComponent(member.id)}`,{method:'DELETE',credentials:'same-origin'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not remove this member.');
      setTeamUsers(current => current.filter(item => item.id !== member.id));
    } catch(error) {
      setTeamError(error.message || 'Could not remove this member.');
    } finally {
      setRemovingUser('');
    }
  }

  async function editRentalPlan(business) {
    if (user?.role !== 'Owner' || !business || businessBusy) return;
    const planName = window.prompt('Rental plan name:',business.rental?.planName || 'Standard');
    if (planName === null) return;
    const amount = window.prompt('Rental amount in INR:',String(business.rental?.amountInr ?? 499));
    if (amount === null) return;
    const days = window.prompt('Rental duration in days:',String(business.rental?.durationDays ?? 30));
    if (days === null) return;
    setBusinessBusy(true);
    setBusinessError('');
    try {
      const response = await fetch('/api/businesses',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action:'update-plan',businessId:business.id,planName,amountInr:Number(amount),durationDays:Number(days)})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update this rental plan.');
      setBusinesses(current=>current.map(item=>item.id===business.id?data.business:item));
    } catch(error) {
      setBusinessError(error.message || 'Could not update this rental plan.');
    } finally {
      setBusinessBusy(false);
    }
  }

  async function verifyRentalPayment(business) {
    if (user?.role !== 'Owner' || !business?.rental || businessBusy) return;
    const reference = window.prompt(`Confirm you have independently verified payment of ₹${business.rental.amountInr} for ${business.name}. Enter the UPI UTR / bank reference:`);
    if (!reference || reference.trim().length < 3) return;
    setBusinessBusy(true);
    setBusinessError('');
    try {
      const response = await fetch('/api/businesses',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action:'verify-payment',businessId:business.id,paymentReference:reference.trim()})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not activate the rental.');
      setBusinesses(current=>current.map(item=>item.id===business.id?data.business:item));
    } catch(error) {
      setBusinessError(error.message || 'Could not verify this payment.');
    } finally {
      setBusinessBusy(false);
    }
  }

  async function suspendRental(business) {
    if (user?.role !== 'Owner' || !business?.rental || businessBusy) return;
    if (!window.confirm(`Suspend ${business.name}? Its customer accounts will lose access immediately.`)) return;
    setBusinessBusy(true);
    setBusinessError('');
    try {
      const response = await fetch('/api/businesses',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action:'suspend',businessId:business.id})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not suspend this rental.');
      setBusinesses(current=>current.map(item=>item.id===business.id?data.business:item));
    } catch(error) {
      setBusinessError(error.message || 'Could not suspend this rental.');
    } finally {
      setBusinessBusy(false);
    }
  }

  async function removeBusiness(business) {
    if (user?.role !== 'Owner' || !business || business.id === 'default' || business.id === user?.tenantId || removingBusiness) return;
    const confirmed = window.confirm(`Remove the “${business.name}” workspace? It will be archived and hidden from sign-in and switching. Its stored records will be retained, not erased.`);
    if (!confirmed) return;
    setRemovingBusiness(business.id);
    setBusinessError('');
    try {
      const response = await fetch('/api/businesses',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action:'remove',businessId:business.id})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not remove this business.');
      setBusinesses(current => current.map(item => item.id === business.id ? {...item,active:false,archivedAt:data.archivedAt} : item));
    } catch(error) {
      setBusinessError(error.message || 'Could not remove this business.');
    } finally {
      setRemovingBusiness('');
    }
  }

  async function restoreBusiness(business) {
    if (user?.role !== 'Owner' || !business || business.id === 'default' || business.active !== false || businessBusy) return;
    setBusinessBusy(true);
    setBusinessError('');
    try {
      const response = await fetch('/api/businesses',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action:'restore',businessId:business.id})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not restore this tenant.');
      setBusinesses(current=>current.map(item=>item.id===business.id?data.business:item));
    } catch(error) {
      setBusinessError(error.message || 'Could not restore this tenant.');
    } finally {
      setBusinessBusy(false);
    }
  }

  async function addMember(event) {
    event.preventDefault();
    setTeamLoading(true);
    setTeamError('');
    try {
      const response = await fetch('/api/users',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(newMember)});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not add this user.');
      setTeamUsers(current => [...current,data.user]);
      setNewMember({name:'',email:'',password:'',role:'Staff'});
    } catch(e) { setTeamError(e.message || 'Could not add this user.'); }
    finally { setTeamLoading(false); }
  }

  if (!enabled || status === 'local') return children;
  if (status === 'checking') return <div style={shell}><div style={card}><div style={{display:'flex',alignItems:'center',gap:12}}><img src="/favicon.svg" alt="" width="46" height="46" style={{borderRadius:14,boxShadow:"0 8px 22px #46588c22"}}/><div><div style={{fontSize:10,letterSpacing:2,color:"#6558e8",fontWeight:800}}>BUSINESS WORKSPACE</div><h1 style={{margin:'2px 0 0',font:'700 27px Poppins,Inter,sans-serif',color:'#17223b'}}>Lekhveda</h1></div></div><p style={{color:'#78839b'}}>Securing your workspace…</p></div></div>;

  if (status === 'authenticated') {
    const canManage = ['Owner','Admin'].includes(user?.role);
    if (user?.role === 'Owner' && ownerConsole) {
      const customerTenants = businesses.filter(item=>item.id !== 'default');
      const activeTenants = customerTenants.filter(item=>item.active !== false);
      const archivedTenants = customerTenants.filter(item=>item.active === false);
      const pendingTenants = activeTenants.filter(item=>!item.rental || item.rental.status !== 'active' || item.rentalExpired);
      const paidTenants = activeTenants.filter(item=>item.rental?.status === 'active' && !item.rentalExpired);
      const revenueRecorded = customerTenants.reduce((sum,item)=>sum+(Array.isArray(item.rental?.payments)?item.rental.payments.reduce((n,p)=>n+(Number(p.amountInr)||0),0):0),0);
      const visibleTenants = customerTenants.filter(item=>(ownerFilter==='all' || (ownerFilter==='active' ? item.active !== false : item.active === false)) && [item.name,item.id,item.rental?.planName,item.rental?.status].join(' ').toLowerCase().includes(ownerSearch.trim().toLowerCase()));
      const panelCard = {background:'rgba(255,255,255,.76)',border:'1px solid rgba(255,255,255,.86)',borderRadius:18,padding:18,boxShadow:'0 14px 42px rgba(70,88,140,.065),inset 0 1px 0 rgba(255,255,255,.85)',backdropFilter:'blur(20px)'};
      const statCard = {background:'rgba(255,255,255,.76)',border:'1px solid rgba(255,255,255,.86)',borderRadius:16,padding:'17px 18px',boxShadow:'0 10px 30px rgba(70,88,140,.055),inset 0 1px 0 rgba(255,255,255,.85)'};
      const ownerAction = {...subtle,padding:'8px 10px',fontSize:12};
      return <main className="lekhveda-control-centre lekhveda-owner-centre" style={{minHeight:'100vh',background:'radial-gradient(ellipse at 12% 0%,rgba(190,211,255,.48),transparent 36%),radial-gradient(ellipse at 92% 18%,rgba(224,207,255,.4),transparent 32%),linear-gradient(145deg,#f8faff,#f3f6ff 52%,#f9f7ff)',color:'#17223b',fontFamily:'Poppins,Inter,system-ui,sans-serif',padding:'24px clamp(14px,3vw,42px) 50px'}}>
        <header style={{maxWidth:1440,margin:'0 auto 26px',display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
          <div style={{display:'flex',alignItems:'center',gap:13}}><img src="/favicon.svg" alt="Lekhveda" width="48" height="48" style={{borderRadius:15,boxShadow:'0 8px 22px #46588c22'}}/><div><div style={{fontSize:10,letterSpacing:2.5,color:'#6558e8',fontWeight:800}}>LEKHVEDA · PLATFORM</div><h1 style={{margin:'3px 0 0',font:'700 25px Poppins,Inter,sans-serif',letterSpacing:-.5}}>Owner Control Centre</h1></div></div>
          <div style={{display:'flex',alignItems:'center',gap:9,flexWrap:'wrap'}}><span style={{fontSize:12,color:'#78839b',padding:'8px 11px',background:'rgba(255,255,255,.72)',border:'1px solid rgba(148,163,184,.22)',borderRadius:999}}>{user.email} · Global Owner</span><button onClick={()=>{setBusinessError('');setBusinessOpen(true);}} style={primary}>＋ Create tenant</button><button onClick={async()=>{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});setUser(null);delete document.documentElement.dataset.cloudRole;setStatus('login');}} style={subtle}>Sign out</button></div>
        </header>
        <section style={{maxWidth:1440,margin:'0 auto'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'end',gap:12,flexWrap:'wrap',marginBottom:18}}><div><div style={{fontSize:11,fontWeight:800,letterSpacing:2,color:'#6558e8'}}>PLATFORM OVERVIEW</div><h2 style={{fontSize:23,margin:'5px 0 0',fontWeight:700}}>Your SaaS operations</h2><p style={{margin:'5px 0 0',fontSize:13,color:'#78839b'}}>Manage customer tenants, rental access, payment verification and account recovery from one place.</p></div><button style={ownerAction} onClick={()=>loadBusinesses().catch(e=>setBusinessError(e.message))}>↻ Refresh data</button></div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(165px,1fr))',gap:12,marginBottom:22}}>
            <div style={statCard}><div style={{fontSize:11,color:'#78839b'}}>Total customer tenants</div><div style={{fontSize:30,fontWeight:750,marginTop:5}}>{customerTenants.length}</div><div style={{fontSize:11,color:'#78839b'}}>All records, including archived</div></div>
            <div style={statCard}><div style={{fontSize:11,color:'#78839b'}}>Active tenants</div><div style={{fontSize:30,fontWeight:750,marginTop:5}}>{activeTenants.length}</div><div style={{fontSize:11,color:'#78839b'}}>Not archived</div></div>
            <div style={statCard}><div style={{fontSize:11,color:'#78839b'}}>Rentals in good standing</div><div style={{fontSize:30,fontWeight:750,marginTop:5,color:'#287451'}}>{paidTenants.length}</div><div style={{fontSize:11,color:'#78839b'}}>Active and not expired</div></div>
            <div style={statCard}><div style={{fontSize:11,color:'#78839b'}}>Pending / restricted</div><div style={{fontSize:30,fontWeight:750,marginTop:5,color:'#a66b27'}}>{pendingTenants.length}</div><div style={{fontSize:11,color:'#78839b'}}>Payment, suspension or expiry</div></div>
            <div style={statCard}><div style={{fontSize:11,color:'#78839b'}}>Archived tenants</div><div style={{fontSize:30,fontWeight:750,marginTop:5}}>{archivedTenants.length}</div><div style={{fontSize:11,color:'#78839b'}}>Recoverable, data retained</div></div>
            <div style={statCard}><div style={{fontSize:11,color:'#78839b'}}>Verified payments recorded</div><div style={{fontSize:25,fontWeight:750,marginTop:7}}>₹{revenueRecorded.toLocaleString('en-IN')}</div><div style={{fontSize:11,color:'#78839b'}}>Based on saved manual verifications</div></div>
          </div>
          <div style={{...panelCard,marginBottom:18,background:'linear-gradient(120deg,#27345c,#3f3a91)',color:'#f8faff',border:0,display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
            <div><div style={{fontSize:10,letterSpacing:2,color:'#d5d2ff',fontWeight:800}}>GLOBAL OWNER ACCESS</div><div style={{font:'600 18px Poppins,Inter,sans-serif',marginTop:5}}>You control the platform. Customers control only their own workspace.</div><div style={{fontSize:12,color:'#e3e7ff',marginTop:5}}>Tenant data remains separated by unique tenant ID. Business names are labels and may repeat.</div></div>
            <button onClick={()=>selectBusiness('default',true)} style={{...primary,background:'#f5f8ff',color:'#5d52d8'}}>Open platform workspace</button>
          </div>
          <section style={panelCard}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:14}}><div><h3 style={{fontSize:18,margin:0}}>Customer tenants</h3><p style={{fontSize:12,color:'#78839b',margin:'4px 0 0'}}>A tenant is identified by its internal ID, not its business name.</p></div><input aria-label="Search tenants" placeholder="Search name, ID or plan…" value={ownerSearch} onChange={e=>setOwnerSearch(e.target.value)} style={{...field,width:'min(100%,300px)',background:'#fff'}}/></div>
            <div style={{display:'flex',gap:7,flexWrap:'wrap',marginBottom:15}}>{[['all','All tenants'],['active','Active'],['archived','Archived / recovery']].map(([key,label])=><button key={key} onClick={()=>setOwnerFilter(key)} style={{...ownerAction,background:ownerFilter===key?'#5d52d8':'#fff',color:ownerFilter===key?'#fff':'#5d52d8',borderColor:ownerFilter===key?'#5d52d8':'rgba(148,163,184,.22)'}}>{label}</button>)}</div>
            {businessError && <p role="alert" style={{background:'#fff1f0',border:'1px solid #f3c5c1',color:'#8b2630',padding:11,borderRadius:11,fontSize:13}}>{businessError}</p>}
            <div style={{display:'grid',gap:10}}>
              {visibleTenants.map(item=><article key={item.id} style={{border:'1px solid rgba(148,163,184,.22)',borderRadius:15,padding:15,background:item.active===false?'#f5f7ff':'#fff',display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:14,alignItems:'center'}}>
                <div style={{minWidth:0}}><div style={{fontSize:15,fontWeight:750,overflowWrap:'anywhere'}}>{item.name}</div><div style={{fontSize:10,color:'#78839b',fontFamily:'monospace',marginTop:4}}>{item.id}</div><div style={{fontSize:11,color:'#78839b',marginTop:4}}>{item.active===false?'Archived tenant':item.rental?.status==='active'&&!item.rentalExpired?'Active tenant':'Tenant access restricted'}</div></div>
                <div style={{fontSize:12,color:'#44506b'}}>{item.rental ? <><div style={{fontWeight:700}}>{item.rental.planName} · ₹{Number(item.rental.amountInr||0).toLocaleString('en-IN')}</div><div style={{color:'#78839b',marginTop:4}}>{item.rental.durationDays} days · {item.rental.status}{item.rentalExpired?' · expired':''}</div>{item.rental.expiresAt&&<div style={{color:'#78839b',marginTop:3}}>Expires {new Date(item.rental.expiresAt).toLocaleDateString('en-IN')}</div>}{Array.isArray(item.rental.payments)&&item.rental.payments.length>0&&<details style={{marginTop:7}}><summary style={{cursor:'pointer',color:'#5d52d8',fontSize:11,fontWeight:700}}>Payment history ({item.rental.payments.length})</summary><div style={{display:'grid',gap:5,marginTop:7}}>{item.rental.payments.slice().reverse().map(payment=><div key={payment.id} style={{fontSize:10,color:'#78839b',borderTop:'1px solid rgba(148,163,184,.22)',paddingTop:5}}><b>₹{Number(payment.amountInr||0).toLocaleString('en-IN')}</b> · {payment.reference} · {payment.verifiedAt?new Date(payment.verifiedAt).toLocaleDateString('en-IN'):''}<div>Verified by {payment.verifiedBy||'Platform Owner'}</div></div>)}</div></details>}</> : <span style={{color:'#a66b27'}}>No rental assigned</span>}</div>
                <div style={{display:'flex',gap:7,alignItems:'center',justifyContent:'flex-end',flexWrap:'wrap'}}>
                  {item.active===false ? <button style={ownerAction} disabled={businessBusy} onClick={()=>restoreBusiness(item)}>↶ Restore tenant</button> : <>
                    <button style={ownerAction} onClick={()=>editRentalPlan(item)} disabled={businessBusy}>{item.rental?'Edit plan':'Assign plan'}</button>
                    {item.rental && (item.rental.status!=='active'||item.rentalExpired) && <button style={{...ownerAction,background:'#edf7f1',color:'#236744'}} disabled={businessBusy} onClick={()=>verifyRentalPayment(item)}>Verify payment</button>}
                    {item.rental?.status==='active'&&!item.rentalExpired && <button style={{...ownerAction,color:'#9b2635'}} disabled={businessBusy} onClick={()=>suspendRental(item)}>Suspend</button>}
                    <button style={ownerAction} onClick={()=>selectBusiness(item.id,true)} disabled={businessBusy}>Open workspace</button>
                    <button style={{...ownerAction,color:'#9b2635'}} disabled={businessBusy||item.id===user?.tenantId} onClick={()=>removeBusiness(item)}>Archive</button>
                  </>}
                </div>
              </article>)}
              {visibleTenants.length===0 && <div style={{padding:30,textAlign:'center',color:'#78839b',fontSize:13}}>No tenants match this filter.</div>}
            </div>
          </section>
          <div style={{fontSize:11,color:'#78839b',textAlign:'center',marginTop:18}}>Lekhveda Platform Control · Bharcode Labs · Sole global Owner account</div>
        </section>
        {businessOpen && <div role="dialog" aria-modal="true" aria-label="Create business workspace" style={{position:'fixed',inset:0,zIndex:10002,background:'rgba(23,34,59,.36)',display:'grid',placeItems:'center',padding:16}}>
          <section style={{width:'min(100%,480px)',background:'rgba(255,255,255,.92)',border:'1px solid rgba(255,255,255,.9)',borderRadius:24,padding:26,boxShadow:'0 24px 90px rgba(70,88,140,.18)',backdropFilter:'blur(28px)',color:'#17223b'}}>
            <div style={{fontSize:10,letterSpacing:2,color:'#6558e8',fontWeight:800}}>OWNER CONTROL</div><h2 style={{margin:'6px 0 8px',font:'700 22px Poppins,Inter,sans-serif'}}>Create customer tenant</h2>
            <p style={{fontSize:13,color:'#78839b',marginBottom:18}}>Business names can repeat. Each tenant receives a separate internal ID and isolated data space.</p>
            <form onSubmit={createBusiness} style={{display:'grid',gap:12}}>
              <input aria-label="Business name" placeholder="Business name" style={field} value={newBusinessName} onChange={e=>setNewBusinessName(e.target.value)} minLength={2} maxLength={100} required/>
              <input aria-label="Rental plan name" placeholder="Plan name" style={field} value={newBusinessPlan} onChange={e=>setNewBusinessPlan(e.target.value)} maxLength={60} required/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><label style={{fontSize:12,color:'#78839b'}}>Rental amount (₹)<input aria-label="Rental amount" type="number" min="1" max="1000000" style={{...field,marginTop:5}} value={newBusinessAmount} onChange={e=>setNewBusinessAmount(e.target.value)} required/></label><label style={{fontSize:12,color:'#78839b'}}>Duration (days)<input aria-label="Rental duration" type="number" min="1" max="366" style={{...field,marginTop:5}} value={newBusinessDays} onChange={e=>setNewBusinessDays(e.target.value)} required/></label></div>
              {businessError && <p role="alert" style={{color:'#a52d38',fontSize:13}}>{businessError}</p>}
              <div style={{display:'flex',justifyContent:'flex-end',gap:8}}><button type="button" style={subtle} onClick={()=>setBusinessOpen(false)}>Cancel</button><button type="submit" style={primary} disabled={businessBusy}>{businessBusy?'Creating…':'Create tenant'}</button></div>
            </form>
          </section>
        </div>}
      </main>;
    }
    return <>
      {sidebarHost && createPortal(
        <section className="lekhveda-cloud-sidebar" aria-label="Account and workspace">
          <div className="lekhveda-cloud-user">
            <span className="lekhveda-cloud-avatar" aria-hidden="true">{(user?.name || user?.email || "U").trim().charAt(0).toUpperCase()}</span>
            <span className="lekhveda-cloud-user-meta"><strong>{user?.name || user?.email}</strong><small>{user?.role === "Admin" ? "Business Admin" : user?.role}</small></span>
          </div>
          {businesses.length > 0 && <label className="lekhveda-cloud-workspace"><span>WORKSPACE</span><select aria-label="Active business workspace" value={user?.tenantId || "default"} disabled={businessBusy || user?.role !== "Owner"} onChange={e=>selectBusiness(e.target.value,user?.role==="Owner")}>
            {businesses.filter(item=>item.active !== false).map(item=><option key={item.id} value={item.id}>{item.name}{item.id!=="default" ? " · " + item.id.slice(-6) : ""}</option>)}
          </select></label>}
          {user?.role === "Owner" && <button className="lekhveda-cloud-side-action" onClick={()=>{setOwnerConsole(true);window.history.replaceState({}, "", window.location.pathname);}}><Building2 size={16}/> Owner Control Centre</button>}
          {canManage && <button className="lekhveda-cloud-side-action" onClick={openTeam}><Users size={16}/> Team management</button>}
          <button className="lekhveda-cloud-side-action lekhveda-cloud-signout" onClick={async()=>{await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin"});setUser(null);delete document.documentElement.dataset.cloudRole;setStatus("login");}}><LogOut size={16}/> Sign out</button>
        </section>,
        sidebarHost
      )}
      {businessOpen && user?.role === 'Owner' && <div role="dialog" aria-modal="true" aria-label="Create business workspace" style={{position:'fixed',inset:0,zIndex:10002,background:'rgba(23,34,59,.36)',display:'grid',placeItems:'center',padding:16}}>
        <section style={{width:'min(100%,480px)',background:'rgba(255,255,255,.92)',border:'1px solid rgba(255,255,255,.9)',borderRadius:24,padding:26,boxShadow:'0 24px 90px #46588c66',backdropFilter:'blur(28px)',color:'#17223b'}}>
          <div style={{fontSize:10,letterSpacing:2,color:'#6558e8',fontWeight:800}}>OWNER CONTROL</div>
          <h2 style={{margin:'6px 0 8px',font:'700 22px Poppins,Inter,sans-serif'}}>Create a business</h2>
          <p style={{fontSize:13,color:'#78839b',marginBottom:18}}>Create an isolated customer tenant and assign its rental. Access stays locked for customer accounts until you verify the manual payment.</p>
          <form onSubmit={createBusiness} style={{display:'grid',gap:12}}>
            <input aria-label="Business name" placeholder="Business name" style={field} value={newBusinessName} onChange={e=>setNewBusinessName(e.target.value)} minLength={2} maxLength={100} required/>
            <input aria-label="Rental plan name" placeholder="Plan name (e.g. Standard)" style={field} value={newBusinessPlan} onChange={e=>setNewBusinessPlan(e.target.value)} maxLength={60} required/>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              <label style={{fontSize:12,color:'#78839b'}}>Rental amount (₹)<input aria-label="Rental amount in rupees" type="number" min="1" max="1000000" step="1" style={{...field,marginTop:5}} value={newBusinessAmount} onChange={e=>setNewBusinessAmount(e.target.value)} required/></label>
              <label style={{fontSize:12,color:'#78839b'}}>Duration (days)<input aria-label="Rental duration in days" type="number" min="1" max="366" step="1" style={{...field,marginTop:5}} value={newBusinessDays} onChange={e=>setNewBusinessDays(e.target.value)} required/></label>
            </div>
            {businessError && <p role="alert" style={{color:'#a52d38',fontSize:13}}>{businessError}</p>}
            <div style={{display:'flex',justifyContent:'flex-end',gap:8}}>
              <button type="button" style={subtle} onClick={()=>setBusinessOpen(false)}>Cancel</button>
              <button type="submit" style={primary} disabled={businessBusy}>{businessBusy?'Creating…':'Create workspace'}</button>
            </div>
          </form>
        </section>
      </div>}
      {businessManageOpen && user?.role === 'Owner' && <div role="dialog" aria-modal="true" aria-label="Manage businesses" style={{position:'fixed',inset:0,zIndex:10001,background:'rgba(23,34,59,.36)',display:'grid',placeItems:'center',padding:16}}>
        <section style={{width:'min(100%,620px)',maxHeight:'90vh',overflowY:'auto',background:'rgba(255,255,255,.92)',border:'1px solid rgba(255,255,255,.9)',borderRadius:22,padding:24,boxShadow:'0 24px 90px #46588c66',backdropFilter:'blur(24px)',color:'#17223b'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}>
            <div><div style={{fontSize:11,letterSpacing:2,color:'#6558e8',fontWeight:700}}>OWNER CONTROL</div><h2 style={{margin:'5px 0 0',fontSize:24}}>Manage businesses</h2></div>
            <button onClick={()=>setBusinessManageOpen(false)} style={subtle}>Close</button>
          </div>
          <p style={{fontSize:13,color:'#78839b'}}>Remove an unused workspace to archive it. Its stored invoices and records are retained. The active workspace and the default workspace cannot be removed.</p>
          <div style={{display:'grid',gap:9,marginTop:16}}>
            {businesses.map(item=><div key={item.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,padding:'12px 14px',background:'rgba(255,255,255,.82)',border:'1px solid rgba(148,163,184,.22)',borderRadius:13}}>
              <div style={{minWidth:0}}><div style={{fontSize:14,fontWeight:700}}>{item.name} {item.id === user?.tenantId && <span style={{fontSize:10,color:'#5d52d8'}}>· ACTIVE</span>}</div><div style={{fontSize:11,color:'#78839b'}}>{item.id === 'default' ? 'Platform workspace' : item.active === false ? 'Archived tenant' : item.rental ? `${item.rental.planName} · ₹${item.rental.amountInr} / ${item.rental.durationDays} days · ${item.rental.status}` : 'Legacy workspace'}</div>{item.rental?.expiresAt && <div style={{fontSize:10,color:'#78839b',marginTop:3}}>Expires: {new Date(item.rental.expiresAt).toLocaleDateString('en-IN')}</div>}</div>
              <div style={{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap',justifyContent:'flex-end'}}>
                {item.active === false ? <span style={{fontSize:11,color:'#78839b'}}>Archived</span> : item.rental && (item.rental.status !== 'active' || item.rentalExpired) ? <button type="button" onClick={()=>verifyRentalPayment(item)} disabled={businessBusy} style={primary}>{businessBusy?'Saving…':item.rental.paymentStatus==='verified'?'Verify renewal & reactivate':'Verify payment & activate'}</button> : item.rental?.status === 'active' ? <button type="button" onClick={()=>suspendRental(item)} disabled={businessBusy} style={{...subtle,color:'#9b2635'}}>Suspend</button> : null}
                {item.id !== 'default' && item.active !== false && <button type="button" onClick={()=>editRentalPlan(item)} disabled={businessBusy} style={subtle}>{item.rental?'Edit plan':'Assign rental'}</button>}
                {item.active === false || item.id === 'default' || item.id === user?.tenantId ? <span style={{fontSize:11,color:'#78839b'}}>Protected</span> : <button type="button" onClick={()=>removeBusiness(item)} disabled={!!removingBusiness} style={{...subtle,color:'#9b2635',borderColor:'#edcbd0',opacity:removingBusiness===item.id ? 0.7 : 1}}>{removingBusiness===item.id?'Removing…':'Archive'}</button>}
              </div>
            </div>)}
          </div>
          {businessError && <p role="alert" style={{color:'#a52d38',fontSize:13,marginTop:12}}>{businessError}</p>}
        </section>
      </div>}
      {teamOpen && canManage && <div role="dialog" aria-modal="true" aria-label="Manage team" style={{position:'fixed',inset:0,zIndex:10001,background:'rgba(23,34,59,.36)',display:'grid',placeItems:'center',padding:16}}>
        <section style={{width:'min(100%,680px)',maxHeight:'90vh',overflowY:'auto',background:'rgba(255,255,255,.92)',border:'1px solid rgba(255,255,255,.9)',borderRadius:22,padding:24,boxShadow:'0 24px 90px #46588c66',backdropFilter:'blur(24px)',color:'#17223b'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}>
            <div><div style={{fontSize:11,letterSpacing:2,color:'#6558e8',fontWeight:700}}>WORKSPACE ACCESS</div><h2 style={{margin:'5px 0 0',fontSize:24}}>Manage team</h2></div>
            <button onClick={()=>setTeamOpen(false)} style={subtle}>Close</button>
          </div>
          <p style={{fontSize:13,color:'#78839b'}}>Manage members for the currently selected business only. Business Admins cannot create or access other businesses.</p>
          <h3 style={{fontSize:15,margin:'22px 0 10px'}}>Current members</h3>
          {teamLoading && <p style={{fontSize:13,color:'#78839b'}}>Loading…</p>}
          <div style={{display:'grid',gap:8}}>
            <div key="current-user" style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',padding:'11px 13px',background:'rgba(255,255,255,.82)',border:'1px solid rgba(148,163,184,.22)',borderRadius:12}}>
              <div><div style={{fontSize:14,fontWeight:700}}>{user?.name || 'You'}</div><div style={{fontSize:12,color:'#78839b'}}>{user?.email}</div></div>
              <span style={{fontSize:11,fontWeight:700,color:'#5d52d8',background:'#eef2fb',borderRadius:999,padding:'6px 9px'}}>{user?.role} · You</span>
            </div>
            {teamUsers.map(member=><div key={member.id} style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',padding:'11px 13px',background:'#fff',border:'1px solid rgba(148,163,184,.22)',borderRadius:12}}>
              <div><div style={{fontSize:14,fontWeight:700}}>{member.name}</div><div style={{fontSize:12,color:'#78839b'}}>{member.email}</div></div>
              <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}><span style={{fontSize:11,fontWeight:700,color:'#5d52d8',background:'#eef2fb',borderRadius:999,padding:'6px 9px'}}>{member.role === 'Admin' ? 'Business Admin' : member.role}</span>{(user?.role === 'Owner' || (user?.role === 'Admin' && ['Staff','Viewer'].includes(member.role))) && <button type="button" onClick={()=>removeMember(member)} disabled={!!removingUser} style={{...subtle,color:'#9b2635',borderColor:'#edcbd0',padding:'7px 10px',opacity:removingUser===member.id ? 0.7 : 1}}>{removingUser===member.id?'Removing…':'Remove'}</button>}</div>
            </div>)}
            {!teamLoading && teamUsers.length===0 && <p style={{fontSize:13,color:'#78839b'}}>No additional users yet.</p>}
          </div>
          <h3 style={{fontSize:15,margin:'24px 0 10px'}}>Add a team member</h3>
          <form onSubmit={addMember} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:10}}>
            <input aria-label="Full name" placeholder="Full name" style={field} value={newMember.name} onChange={e=>setNewMember(v=>({...v,name:e.target.value}))} required minLength={2}/>
            <input aria-label="Email address" placeholder="Email address" type="email" style={field} value={newMember.email} onChange={e=>setNewMember(v=>({...v,email:e.target.value}))} required/>
            <input aria-label="Temporary password" placeholder="Temporary password (10+ chars)" type="password" style={field} value={newMember.password} onChange={e=>setNewMember(v=>({...v,password:e.target.value}))} required minLength={10}/>
            <select aria-label="Role" style={field} value={newMember.role} onChange={e=>setNewMember(v=>({...v,role:e.target.value}))}>
              {user?.role==='Owner' && <option value="Admin">Business Admin</option>}
              <option value="Staff">Staff</option><option value="Viewer">Viewer</option>
            </select>
            <button type="submit" disabled={teamLoading} style={{...primary,gridColumn:'1 / -1',opacity:teamLoading ? .7 : 1}}>{teamLoading?'Saving…':'Add member'}</button>
          </form>
          {teamError && <p role="alert" style={{color:'#a52d38',fontSize:13,marginTop:12}}>{teamError}</p>}
          <p style={{fontSize:11,color:'#78839b',marginTop:18}}>Owner can add Business Admin, Staff and Viewer. Business Admin can add Staff and Viewer. Share the temporary password through a separate secure channel; never commit it to source control.</p>
        </section>
      </div>}
      {businessError && !businessOpen && <div role="alert" style={{position:'fixed',zIndex:10003,top:76,right:18,maxWidth:320,background:'#fff1f0',border:'1px solid #f3c5c1',color:'#8b2630',padding:'10px 14px',borderRadius:12,fontSize:12,boxShadow:'0 8px 30px #46588c18'}}>{businessError}</div>}
      {children}
    </>;
  }

  return <main className="lekhveda-control-centre lekhveda-auth-screen" style={shell}><section style={card}>
    <div style={{display:'flex',alignItems:'center',gap:13,marginBottom:10}}><img src="/favicon.svg" alt="" width="52" height="52" style={{borderRadius:16,boxShadow:"0 8px 22px #46588c22"}}/><div><div style={{fontSize:10,letterSpacing:2,color:"#6558e8",fontWeight:800}}>BUSINESS WORKSPACE</div><h1 style={{font:'700 30px Poppins,Inter,sans-serif',margin:'2px 0 0',letterSpacing:-1,color:'#17223b'}}>Lekhveda</h1></div></div>
    <p style={{margin:'0 0 26px',color:'#78839b'}}>Sign in to your business workspace.</p>
    <form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({email,password})});const data=await r.json();if(!r.ok)throw new Error(data.error || 'Sign in failed.');setUser(data.user);setOwnerConsole(data.user?.role === 'Owner' && new URLSearchParams(window.location.search).get('workspace') !== '1');document.documentElement.dataset.cloudRole=data.user?.role || '';setStatus('authenticated');try{await loadBusinesses();}catch{ /* login remains valid if the workspace list needs a retry */ }}catch(err){setError(err.message || 'Unable to sign in.');}finally{setBusy(false);}}}>
      <label style={{display:'block',fontSize:13,fontWeight:600,marginBottom:7}}>Email address</label>
      <input style={{...field,marginBottom:16}} type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/>
      <label style={{display:'block',fontSize:13,fontWeight:600,marginBottom:7}}>Password</label>
      <input style={{...field,marginBottom:18}} type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/>
      <button disabled={busy} style={{...primary,width:'100%',padding:14,fontSize:15,cursor:busy?'wait':'pointer',opacity:busy ? .7 : 1}}>{busy?'Signing in…':'Sign in securely'}</button>
    </form>
    {error && <p role="alert" style={{color:'#a52d38',fontSize:13,marginTop:14}}>{error}</p>}
    {status==='unavailable' && <p style={{fontSize:12,color:'#78839b'}}>Cloud service unavailable. Refresh the page when your connection is restored.</p>}
    <div style={{borderTop:'1px solid rgba(148,163,184,.22)',marginTop:24,paddingTop:16,fontSize:11,color:'#78839b',lineHeight:1.6}}>Your session is protected by a secure, HTTP-only cookie. Contact Bharcode Labs if your workspace administrator has not configured cloud access.</div>
  </section></main>;
}
