import "./online.css";
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import {
  Home, CheckSquare, CalendarDays, Package, Users, ShoppingBasket,
  Plus, Check, Trash2, LogOut, ShieldCheck, UserRound, RefreshCw
} from "lucide-react";

const nav = [
  ["home","Home",Home],["tasks","Tasks",CheckSquare],
  ["meals","Meals",CalendarDays],["shopping","Shopping",ShoppingBasket],
  ["stock","Stock",Package],["family","Family",Users]
];

export default function App() {
  const [session,setSession] = useState(null);
  const [loading,setLoading] = useState(true);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [name,setName] = useState("");
  const [authMode,setAuthMode] = useState("login");
  const [message,setMessage] = useState("");
  const [household,setHousehold] = useState(null);
  const [membership,setMembership] = useState(null);
  const [members,setMembers] = useState([]);
  const [page,setPage] = useState("home");
  const [rows,setRows] = useState({tasks:[],shopping_items:[],stock_items:[],meals:[]});
  const [draft,setDraft] = useState("");
  const [householdDraft,setHouseholdDraft] = useState("");
  const [busy,setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({data}) => {
      setSession(data.session);
      setLoading(false);
    });
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,next) => {
      setSession(next);
    });
    return () => subscription.unsubscribe();
  },[]);

  useEffect(() => {
    if (!session) {
      setHousehold(null); setMembership(null); setMembers([]);
      setRows({tasks:[],shopping_items:[],stock_items:[],meals:[]});
      return;
    }
    loadHousehold();
  },[session]);

  async function loadHousehold() {
    setBusy(true); setMessage("");
    const {data: memberships,error} = await supabase
      .from("household_members")
      .select("id, household_id, role, display_name, households(id,name,owner_id)")
      .eq("user_id",session.user.id);
    if (error) { setMessage(error.message); setBusy(false); return; }
    if (!memberships?.length) { setMembership(null); setHousehold(null); setBusy(false); return; }
    const m = memberships[0];
    setMembership(m); setHousehold(m.households);
    await loadMembers(m.household_id);
    await loadData(m.household_id);
    setBusy(false);
  }

  async function loadMembers(householdId) {
    const {data,error} = await supabase.from("household_members")
      .select("id,user_id,role,display_name,joined_at")
      .eq("household_id",householdId);
    if (error) setMessage(error.message); else setMembers(data || []);
  }

  async function loadData(householdId) {
    const names = ["tasks","shopping_items","stock_items","meals"];
    const results = await Promise.all(names.map(table =>
      supabase.from(table).select("*").eq("household_id",householdId)
    ));
    const next = {};
    results.forEach((r,i) => { next[names[i]] = r.data || []; if (r.error) setMessage(r.error.message); });
    setRows(next);
  }

  useEffect(() => {
    if (!household?.id) return;
    const channel = supabase.channel("homehub-"+household.id)
      .on("postgres_changes",{event:"*",schema:"public",table:"tasks",filter:`household_id=eq.${household.id}`},()=>loadData(household.id))
      .on("postgres_changes",{event:"*",schema:"public",table:"shopping_items",filter:`household_id=eq.${household.id}`},()=>loadData(household.id))
      .on("postgres_changes",{event:"*",schema:"public",table:"stock_items",filter:`household_id=eq.${household.id}`},()=>loadData(household.id))
      .on("postgres_changes",{event:"*",schema:"public",table:"meals",filter:`household_id=eq.${household.id}`},()=>loadData(household.id))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  },[household?.id]);

  async function signInOrUp(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    const result = authMode === "login"
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password,options:{data:{display_name:name || email.split("@")[0]}}});
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (authMode === "signup" && !result.data.session) setMessage("Account created. Check your email to confirm, then sign in.");
    else setMessage("");
  }

  async function createHousehold() {
    if (!householdDraft.trim()) return;
    setBusy(true); setMessage("");
    const {data: h,error} = await supabase.from("households")
      .insert({name:householdDraft.trim(),owner_id:session.user.id})
      .select().single();
    if (error) { setMessage(error.message); setBusy(false); return; }
    const display = session.user.user_metadata?.display_name || session.user.email.split("@")[0];
    const {error:memberError} = await supabase.from("household_members")
      .insert({household_id:h.id,user_id:session.user.id,role:"admin",display_name:display});
    if (memberError) setMessage(memberError.message);
    else await loadHousehold();
    setBusy(false);
  }

  async function addItem() {
    if (!draft.trim() || !household) return;
    const table = page === "tasks" ? "tasks" : page === "shopping" ? "shopping_items" : page === "stock" ? "stock_items" : null;
    if (!table) return;
    const payload = {household_id:household.id};
    if (table === "tasks") Object.assign(payload,{title:draft.trim(),created_by:session.user.id});
    if (table === "shopping_items") Object.assign(payload,{name:draft.trim(),created_by:session.user.id});
    if (table === "stock_items") Object.assign(payload,{name:draft.trim(),quantity:1,unit:"items",area:"Other"});
    const {error} = await supabase.from(table).insert(payload);
    if (error) setMessage(error.message);
    else { setDraft(""); await loadData(household.id); }
  }

  async function updateRow(table,id,patch) {
    const {error} = await supabase.from(table).update(patch).eq("id",id);
    if (error) setMessage(error.message);
    else await loadData(household.id);
  }

  async function deleteRow(table,id) {
    const {error} = await supabase.from(table).delete().eq("id",id);
    if (error) setMessage(error.message);
    else await loadData(household.id);
  }

  async function changeRole(member,role) {
    if (membership?.role !== "admin" || member.user_id === session.user.id) return;
    const {error} = await supabase.from("household_members").update({role}).eq("id",member.id);
    if (error) setMessage(error.message); else loadMembers(household.id);
  }

  async function removeMember(member) {
    if (membership?.role !== "admin" || member.user_id === session.user.id) return;
    if (!confirm("Remove this member from the household?")) return;
    const {error} = await supabase.from("household_members").delete().eq("id",member.id);
    if (error) setMessage(error.message); else loadMembers(household.id);
  }

  if (loading) return <div className="auth-screen"><div className="auth-card">Loading HomeHub…</div></div>;

  if (!session) return <div className="auth-screen"><form className="auth-card" onSubmit={signInOrUp}>
    <div className="auth-logo"><Home size={25}/></div><h1>HomeHub</h1><p>Your household, connected.</p>
    <div className="auth-tabs"><button type="button" className={authMode==="login"?"selected":""} onClick={()=>setAuthMode("login")}>Sign in</button><button type="button" className={authMode==="signup"?"selected":""} onClick={()=>setAuthMode("signup")}>Create account</button></div>
    {authMode==="signup"&&<label>Your name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>}
    <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
    <label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>
    <button className="primary full" disabled={busy}>{busy?"Please wait…":authMode==="login"?"Sign in":"Create account"}</button>
    {message&&<p className="feedback">{message}</p>}
    <small className="fine-print">Your account is secured by Supabase authentication.</small>
  </form></div>;

  if (!household || !membership) return <div className="auth-screen"><div className="auth-card"><div className="auth-logo"><Home size={25}/></div><h1>Welcome to HomeHub</h1><p>Create your household to start sharing.</p><label>Household name<input value={householdDraft} onChange={e=>setHouseholdDraft(e.target.value)} placeholder="e.g. The Smith Family"/></label><button className="primary full" disabled={busy||!householdDraft.trim()} onClick={createHousehold}>{busy?"Creating…":"Create household"}</button><button className="link-button" onClick={()=>supabase.auth.signOut()}><LogOut size={15}/> Sign out</button>{message&&<p className="feedback">{message}</p>}</div></div>;

  const items = page==="tasks" ? rows.tasks : page==="shopping" ? rows.shopping_items : page==="stock" ? rows.stock_items : [];
  const pageTitle = nav.find(n=>n[0]===page)?.[1] || "Home";
  const display = session.user.user_metadata?.display_name || session.user.email;
  return <div className="shell">
    <aside className="sidebar"><div className="brand"><div className="brandmark"><Home size={21}/></div><div><b>HomeHub</b><small>Connected household</small></div></div>
      <div className="house-pill"><div className="house-avatar">⌂</div><div><b>{household.name}</b><small>{members.length} members</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([id,label,Icon])=><button key={id} onClick={()=>setPage(id)} className={"nav-item "+(page===id?"active":"")}><Icon size={18}/>{label}</button>)}
      <div className="sidebar-bottom"><div className="role-card">{membership.role==="admin"?<ShieldCheck size={17}/>:<UserRound size={17}/>}<div><b>{membership.role==="admin"?"Household admin":"Household member"}</b><small>{display}</small></div></div><button className="signout" onClick={()=>supabase.auth.signOut()}><LogOut size={16}/> Sign out</button></div>
    </aside>
    <main className="main"><header className="topbar"><div className="mobile-brand"><Home size={19}/> HomeHub</div><div className="crumb">{household.name} <span>/</span> {pageTitle}</div><button className="icon-button" onClick={()=>loadHousehold()} title="Refresh"><RefreshCw size={17}/></button></header>
      <div className="content">
        <div className="page-head"><div><h1>{page==="home"?"Welcome home":pageTitle}</h1><p>Shared live with your household.</p></div></div>
        {message&&<div className="feedback-banner">{message}<button onClick={()=>setMessage("")}>Dismiss</button></div>}
        {page==="home"&&<div className="stat-grid">
          <div className="stat-card"><div className="stat-icon mint"><CheckSquare/></div><div><span>Tasks to do</span><b>{rows.tasks.filter(x=>!x.is_done).length}</b></div></div>
          <div className="stat-card"><div className="stat-icon peach"><Package/></div><div><span>Running low</span><b>{rows.stock_items.filter(x=>Number(x.quantity)<=Number(x.low_stock_at)).length}</b></div></div>
          <div className="stat-card"><div className="stat-icon lav"><ShoppingBasket/></div><div><span>Shopping items</span><b>{rows.shopping_items.length}</b></div></div>
          <div className="stat-card"><div className="stat-icon blue"><CalendarDays/></div><div><span>Meals planned</span><b>{rows.meals.length}</b></div></div>
        </div>}
        {["tasks","shopping","stock"].includes(page)&&<section className="panel"><div className="panel-head"><div><h2>{pageTitle}</h2><p>Changes sync to your household.</p></div></div><div className="add-row"><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={page==="tasks"?"Add a task…":page==="shopping"?"Add shopping item…":"Add stock item…"}/><button className="primary" onClick={addItem}><Plus size={16}/> Add</button></div>
          {items.map(item=><div className="shared-row" key={item.id}>
            {page==="tasks"&&<button className={"task-check "+(item.is_done?"checked":"")} onClick={()=>updateRow("tasks",item.id,{is_done:!item.is_done})}>{item.is_done&&<Check size={14}/>}</button>}
            {page==="shopping"&&<button className={"task-check "+(item.is_done?"checked":"")} onClick={()=>updateRow("shopping_items",item.id,{is_done:!item.is_done})}>{item.is_done&&<Check size={14}/>}</button>}
            <span className={(item.is_done?"struck":"")}>{item.title||item.name}</span>
            {page==="stock"&&<div className="qty"><button onClick={()=>updateRow("stock_items",item.id,{quantity:Math.max(0,Number(item.quantity)-1)})}>−</button><b>{item.quantity} {item.unit}</b><button onClick={()=>updateRow("stock_items",item.id,{quantity:Number(item.quantity)+1})}>+</button></div>}
            {membership.role==="admin"&&<button className="icon-button" onClick={()=>deleteRow(page==="tasks"?"tasks":page==="shopping"?"shopping_items":"stock_items",item.id)} title="Delete"><Trash2 size={15}/></button>}
          </div>)}
          {!items.length&&<div className="empty">Nothing here yet. Add your first item.</div>}
        </section>}
        {page==="meals"&&<section className="panel"><h2>Meal planner</h2><p>Meal planning sync will be added to this view next.</p></section>}
        {page==="family"&&<section className="panel"><div className="panel-head"><div><h2>Household members</h2><p>Only admins can change member roles or remove members.</p></div></div>
          {members.map(m=><div className="shared-row member-row" key={m.id}><div className="member-avatar">{(m.display_name||"F").charAt(0).toUpperCase()}</div><div className="member-detail"><b>{m.display_name}</b><small>{m.user_id===session.user.id?"You":"Household account"}</small></div>{membership.role==="admin"&&m.user_id!==session.user.id?<><select value={m.role} onChange={e=>changeRole(m,e.target.value)}><option value="member">Normal user</option><option value="admin">Admin</option></select><button className="icon-button" onClick={()=>removeMember(m)}><Trash2 size={15}/></button></>:<span className="role-pill">{m.role}</span>}</div>)}
          {membership.role==="admin"&&<div className="invite-note"><ShieldCheck size={17}/> Admin controls are active. Email invitations are the next setup step; we will add them using a secure server function.</div>}
        </section>}
      </div>
    </main>
  </div>;
}
