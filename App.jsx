import React, { useState } from "react";
import {
  Home, CheckSquare, CalendarDays, Package, Users, Images, Plus, Bell,
  ChevronRight, Check, ShoppingBasket, Camera, Trash2, X, CircleUserRound,
  MoreHorizontal
} from "lucide-react";

const defaults = {
  tasks: [
    { id: 1, title: "Empty the dishwasher", who: "Alex", when: "Today", tag: "Daily", done: false },
    { id: 2, title: "Put a wash on", who: "Jamie", when: "Today", tag: "Laundry", done: false },
    { id: 3, title: "Take the bins out", who: "Alex", when: "Tomorrow", tag: "Weekly", done: true },
  ],
  stock: [
    { id: 1, name: "Washing-up liquid", qty: 1, unit: "bottle", area: "Cleaning", low: 1 },
    { id: 2, name: "Pasta", qty: 2, unit: "packs", area: "Food cupboard", low: 1 },
    { id: 3, name: "Toilet rolls", qty: 4, unit: "rolls", area: "Bathroom", low: 3 },
    { id: 4, name: "Laundry detergent", qty: 0, unit: "bottles", area: "Cleaning", low: 1 },
  ],
  meals: [
    { day: "Monday", meal: "Chicken fajitas", note: "Peppers, wraps and salsa" },
    { day: "Tuesday", meal: "Spaghetti bolognese", note: "Use the mince in the freezer" },
    { day: "Wednesday", meal: "Jacket potatoes", note: "Choose your own toppings" },
    { day: "Thursday", meal: "Homemade burgers", note: "Add buns to shopping list" },
    { day: "Friday", meal: "Family choice night", note: "Vote together" },
  ],
};

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem("hh-" + key)) ?? fallback; }
  catch { return fallback; }
};

const nav = [
  ["home", "Home", Home], ["tasks", "Tasks", CheckSquare],
  ["planner", "Meal planner", CalendarDays], ["stock", "Stock cupboard", Package],
  ["family", "Family", Users], ["memories", "Memories", Images],
];

export default function App() {
  const [page, setPage] = useState("home");
  const [tasks, setTasks] = useState(() => read("tasks", defaults.tasks));
  const [stock, setStock] = useState(() => read("stock", defaults.stock));
  const [meals, setMeals] = useState(() => read("meals", defaults.meals));
  const [shopping, setShopping] = useState(() => read("shopping", ["Milk", "Bread", "Bananas"]));
  const [shoppingDone, setShoppingDone] = useState(() => read("shoppingDone", []));
  const [memories, setMemories] = useState(() => read("memories", []));
  const [profileName, setProfileName] = useState(() => read("profileName", "Alex"));
  const [householdName, setHouseholdName] = useState(() => read("householdName", "Our household"));
  const [person, setPerson] = useState("Alex");
  const [modal, setModal] = useState("");
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState("");

  const save = (key, value, setter) => {
    setter(value);
    try { localStorage.setItem("hh-" + key, JSON.stringify(value)); }
    catch { setNotice("This device is low on storage. Your change may not have been saved."); }
  };
  const pending = tasks.filter(t => !t.done).length;
  const low = stock.filter(s => s.qty <= s.low).length;
  const addTask = () => {
    if (!draft.trim()) return;
    save("tasks", [{ id: Date.now(), title: draft.trim(), who: person, when: "This week", tag: "Extra job", done: false }, ...tasks], setTasks);
    setDraft(""); setModal("");
  };
  const addStock = () => {
    if (!draft.trim()) return;
    save("stock", [...stock, { id: Date.now(), name: draft.trim(), qty: 1, unit: "items", area: "Other", low: 1 }], setStock);
    setDraft(""); setModal("");
  };
  const addShopping = () => {
    if (!draft.trim()) return;
    save("shopping", [...shopping, draft.trim()], setShopping);
    setDraft(""); setModal("");
  };
  const toggleTask = id => save("tasks", tasks.map(t => t.id === id ? { ...t, done: !t.done } : t), setTasks);
  const toggleShopping = item => save("shoppingDone",
    shoppingDone.includes(item) ? shoppingDone.filter(x => x !== item) : [...shoppingDone, item], setShoppingDone);
  const removeShopping = item => {
    save("shopping", shopping.filter(x => x !== item), setShopping);
    save("shoppingDone", shoppingDone.filter(x => x !== item), setShoppingDone);
  };
  const addMemory = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        const next = [{ id: Date.now(), name: file.name, url: canvas.toDataURL("image/jpeg", 0.75), by: person }, ...memories];
        save("memories", next, setMemories);
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };
  const title = nav.find(n => n[0] === page)?.[1] || "Home";
  const filtered = tasks.filter(t => t.title.toLowerCase().includes(query.toLowerCase()));
  const addMeal = day => {
    if (!draft.trim()) return;
    save("meals", meals.map(m => m.day === day ? { ...m, meal: draft.trim() } : m), setMeals);
    setDraft(""); setModal("");
  };
  const PageHead = ({ heading, sub, action, actionText }) => (
    <div className="page-head"><div><h1>{heading}</h1><p>{sub}</p></div>
      {action && <button className="primary" onClick={action}><Plus size={17}/>{actionText}</button>}
    </div>
  );
  const TaskList = ({ items }) => <div className="task-list">
    {items.map(t => <div className={"task-row " + (t.done ? "completed" : "")} key={t.id}>
      <button className={"task-check " + (t.done ? "checked" : "")} onClick={() => toggleTask(t.id)}>{t.done && <Check size={14}/>}</button>
      <div className="task-title"><b>{t.title}</b><small>{t.tag} · {t.when}</small></div>
      <span className="assignee">{t.who}</span><span className={"task-status " + (t.done ? "done" : "")}>{t.done ? "Done" : "To do"}</span>
      <button className="icon-button" title="Delete task" onClick={() => save("tasks", tasks.filter(x => x.id !== t.id), setTasks)}><Trash2 size={15}/></button>
    </div>)}
    {!items.length && <div className="empty">Nothing here yet. Add a task to get started.</div>}
  </div>;

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brandmark"><Home size={21}/></div><div><b>HomeHub</b><small>Our home, together</small></div></div>
      <div className="house-pill"><div className="house-avatar">⌂</div><div><b>{householdName}</b><small>Family space</small></div><ChevronRight size={16}/></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([id, label, Icon]) => <button key={id} onClick={() => setPage(id)} className={"nav-item " + (page === id ? "active" : "")}><Icon size={18}/>{label}{id === "tasks" && <em>{pending}</em>}</button>)}
      <div className="sidebar-bottom"><div className="tip"><b>A little reminder</b><p>Small things done together make a happy home.</p></div>
        <div className="profile"><div className="avatar">{profileName.charAt(0).toUpperCase()}</div><div><b>{profileName}</b><small>Profile on this device</small></div></div>
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="mobile-brand"><Home size={19}/> HomeHub</div><div className="crumb">{householdName} <span>/</span> {title}</div>
        <div className="top-actions"><select value={person} onChange={e => setPerson(e.target.value)} aria-label="Current user"><option>Alex</option><option>Jamie</option><option>Child 1</option><option>Child 2</option></select>
          <button className="icon-button" onClick={() => setNotice("You are all caught up.")}><Bell size={18}/></button>
          <div className="profile-wrap"><button className="avatar small avatar-trigger" style={{display:"grid"}} onClick={() => setMenu(v => !v)} aria-label="Profile settings">{profileName.charAt(0).toUpperCase()}</button>
            {menu && <div className="account-menu top-account-menu">
              <button onClick={() => { setDraft(profileName); setModal("profile"); setMenu(false); }}><CircleUserRound size={16}/> Profile settings</button>
              <button onClick={() => { setDraft(householdName); setModal("household"); setMenu(false); }}><Users size={16}/> Household settings</button>
            </div>}
          </div>
        </div>
      </header>
      <div className="content">
        {page === "home" && <>
          <div className="welcome"><div><div className="eyebrow">YOUR FAMILY SPACE</div><h1>Welcome, {profileName} <span>☀️</span></h1><p>Here's what's happening around your home today.</p></div><button className="primary" onClick={() => {setDraft("");setModal("task");}}><Plus size={17}/> Add a task</button></div>
          <div className="stat-grid">
            <div className="stat-card"><div className="stat-icon mint"><CheckSquare/></div><div><span>Tasks to do</span><b>{pending}</b><small>Across your household</small></div></div>
            <div className="stat-card"><div className="stat-icon peach"><Package/></div><div><span>Running low</span><b>{low}</b><small>Items to check</small></div></div>
            <div className="stat-card"><div className="stat-icon lav"><ShoppingBasket/></div><div><span>Shopping list</span><b>{shopping.length}</b><small>Things to pick up</small></div></div>
            <div className="stat-card"><div className="stat-icon blue"><CalendarDays/></div><div><span>Meals planned</span><b>{meals.length}</b><small>This week</small></div></div>
          </div>
          <div className="home-grid"><section className="panel"><div className="panel-head"><div><h2>Today's tasks</h2><p>A little progress goes a long way</p></div><button className="text-button" onClick={() => setPage("tasks")}>View all <ChevronRight size={15}/></button></div><TaskList items={tasks.filter(t => !t.done).slice(0,4)}/></section>
            <section className="panel"><div className="panel-head"><div><h2>Coming up for dinner</h2><p>Your family meal plan</p></div><button className="text-button" onClick={() => setPage("planner")}>Open planner <ChevronRight size={15}/></button></div>
              <div className="meal-highlight"><div className="meal-emoji">🍝</div><div><small>TODAY'S DINNER</small><b>{meals[1]?.meal || "Not planned yet"}</b><span>{meals[1]?.note}</span></div></div>
            </section></div>
          <div className="home-grid lower"><section className="panel"><div className="panel-head"><div><h2>Shopping list</h2><p>Tick items off as you shop</p></div><button className="text-button" onClick={() => {setDraft("");setModal("shopping");}}><Plus size={15}/> Add item</button></div>
            {shopping.slice(0,5).map(item => <div className="shopping-row" key={item}><button className={"task-check " + (shoppingDone.includes(item) ? "checked" : "")} onClick={() => toggleShopping(item)}>{shoppingDone.includes(item) && <Check size={13}/>}</button><span style={{textDecoration:shoppingDone.includes(item)?"line-through":"none",flex:1}}>{item}</span><button className="icon-button" onClick={() => removeShopping(item)} aria-label={"Remove "+item}><Trash2 size={14}/></button></div>)}
            {!shopping.length && <div className="empty">Your shopping list is clear.</div>}</section>
            <section className="panel"><div className="panel-head"><div><h2>Stock cupboard</h2><p>Keep an eye on essentials</p></div><button className="text-button" onClick={() => setPage("stock")}>View stock <ChevronRight size={15}/></button></div>
              {stock.filter(s => s.qty <= s.low).slice(0,4).map(s => <div className="stock-alert" key={s.id}><span className="alert-dot"/><div><b>{s.name}</b><small>{s.qty === 0 ? "Out of stock" : "Running low"} · {s.area}</small></div></div>)}
              {!low && <div className="empty">Everything is well stocked.</div>}</section></div>
        </>}
        {page === "tasks" && <><PageHead heading="Tasks & chores" sub="Keep the little jobs moving. Everyone can pitch in." action={() => {setDraft("");setModal("task");}} actionText="Add a task"/><div className="panel"><div className="search"><input placeholder="Search household tasks..." value={query} onChange={e => setQuery(e.target.value)}/></div><TaskList items={filtered}/></div></>}
        {page === "planner" && <><PageHead heading="Meal planner" sub="Make the week a little easier, one meal at a time."/><div className="planner-grid">{meals.map((m,i) => <div className="meal-card" key={m.day}><div className="day">{m.day}</div><div className="meal-art">{["🥘","🍝","🥔","🍔","🍕"][i%5]}</div><b>{m.meal || "Nothing planned"}</b><p>{m.note}</p><button className="outline small-btn" onClick={() => {setDraft(m.meal);setModal("meal:"+m.day);}}>Edit meal</button></div>)}</div></>}
        {page === "stock" && <><PageHead heading="Stock cupboard" sub="Know what you have before you head to the shops." action={() => {setDraft("");setModal("stock");}} actionText="Add item"/><div className="stock-summary"><div><b>{stock.length}</b><span>Items tracked</span></div><div><b>{low}</b><span>Running low</span></div><div><b>{stock.filter(s=>s.qty===0).length}</b><span>Out of stock</span></div></div><div className="panel">{stock.map(s => <div className="inventory-row" key={s.id}><div className="product-icon">📦</div><div className="product-info"><b>{s.name}</b><small>{s.area}</small></div><div className="qty"><button onClick={() => save("stock",stock.map(x=>x.id===s.id?{...x,qty:Math.max(0,x.qty-1)}:x),setStock)}>−</button><b>{s.qty} {s.unit}</b><button onClick={() => save("stock",stock.map(x=>x.id===s.id?{...x,qty:x.qty+1}:x),setStock)}>+</button></div><button className="icon-button" onClick={() => save("stock",stock.filter(x=>x.id!==s.id),setStock)} aria-label={"Delete "+s.name}><Trash2 size={15}/></button>{s.qty<=s.low&&<span className="low-tag">{s.qty===0?"Out of stock":"Low stock"}</span>}</div>)}</div><button className="secondary" onClick={() => save("shopping",[...shopping,...stock.filter(s=>s.qty<=s.low).map(s=>s.name).filter(n=>!shopping.includes(n))],setShopping)}><ShoppingBasket size={17}/> Add low-stock items to shopping list</button></>}
        {page === "family" && <><PageHead heading="Our family" sub="A shared space for the people who make your house a home."/><div className="family-grid">{[["A","Alex","Parent"],["J","Jamie","Parent"],["1","Child 1","Child"],["2","Child 2","Child"]].map((p,i)=><div className="member-card" key={p[1]}><div className={"member-avatar c"+i}>{p[0]}</div><b>{p[1]}</b><span>{p[2]}</span></div>)}</div><div className="panel"><h2>Family activity</h2><p>Family accounts, invitations and shared access are not connected in this prototype yet.</p></div></>}
        {page === "memories" && <><PageHead heading="Family memories" sub="The little moments that make your family yours."/><div className="memory-banner"><div><span>OUR STORY, TOGETHER</span><h2>Everyday moments.<br/>Forever memories.</h2><p>Photos are saved in this browser on this device.</p><label className="primary upload-btn"><Camera size={17}/> Upload a memory<input type="file" accept="image/*" onChange={addMemory}/></label></div><div className="banner-emoji">📸</div></div><div className="panel memory-panel"><div className="panel-head"><div><h2>Recent memories</h2><p>{memories.length} saved photos</p></div></div>{memories.length ? <div className="memory-grid">{memories.map(m=><div className="memory-card" key={m.id}><img src={m.url} alt={m.name}/><div><b>{m.name}</b><small>Uploaded by {m.by}</small></div><button className="icon-button" onClick={() => save("memories",memories.filter(x=>x.id!==m.id),setMemories)}><Trash2 size={14}/></button></div>)}</div> : <div className="empty-memory"><div>🌻</div><b>Your family story starts here</b><p>Upload your first photo to create a memory together.</p></div>}</div></>}
      </div>
    </main>
    {notice && <div className="notice-toast" role="status">{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}
    {modal && <div className="modal-backdrop" onClick={()=>setModal("")}><div className="modal" onClick={e=>e.stopPropagation()}>
      <div className="modal-head"><h2>{modal==="task"?"Add a household task":modal==="stock"?"Add cupboard item":modal==="shopping"?"Add shopping item":modal==="profile"?"Profile settings":modal==="household"?"Household settings":"Plan a meal"}</h2><button className="icon-button" onClick={()=>setModal("")}><X size={18}/></button></div>
      {modal==="profile" ? <div className="settings-content"><label>Display name</label><input value={draft} onChange={e=>setDraft(e.target.value)}/><button className="primary full" onClick={()=>{if(draft.trim()){setProfileName(draft.trim());localStorage.setItem("hh-profileName",JSON.stringify(draft.trim()));}setModal("");setNotice("Profile name saved on this device.");}}>Save profile</button></div>
      : modal==="household" ? <div className="settings-content"><label>Household name</label><input value={draft} onChange={e=>setDraft(e.target.value)}/><p className="settings-help">This name is saved on this device. It does not yet sync to other family members.</p><button className="primary full" onClick={()=>{if(draft.trim()){setHouseholdName(draft.trim());localStorage.setItem("hh-householdName",JSON.stringify(draft.trim()));}setModal("");setNotice("Household name saved on this device.");}}>Save household</button></div>
      : <><input autoFocus value={draft} onChange={e=>setDraft(e.target.value)} placeholder={modal==="task"?"What needs doing?":modal==="stock"?"Item name":modal==="shopping"?"What do you need?":"What are you having?"} onKeyDown={e=>e.key==="Enter"&&(modal==="task"?addTask():modal==="stock"?addStock():modal==="shopping"?addShopping():addMeal(modal.split(":")[1]))}/>
        {modal==="task" && <><label>Assign to</label><select value={person} onChange={e=>setPerson(e.target.value)}><option>Alex</option><option>Jamie</option><option>Child 1</option><option>Child 2</option><option>Everyone</option></select></>}
        <button className="primary full" onClick={()=>modal==="task"?addTask():modal==="stock"?addStock():modal==="shopping"?addShopping():addMeal(modal.split(":")[1])}>Save</button></>}
    </div></div>}
  </div>;
}
