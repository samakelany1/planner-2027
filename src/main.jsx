import React, { useEffect, useState } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard, CalendarDays, Target, Heart, Wallet, BookHeart, ListChecks,
  Sparkles, Plus, Check, Trash2, Menu, X, ChevronLeft, ChevronRight,
  Flower2, Crown, LogOut, LockKeyhole, Cloud, Star, Sun, Moon, ArrowUpRight
} from "lucide-react";
import { firebaseReady, db, watchAuth, registerEmail, loginEmail, loginGoogle, logout } from "./firebase";
import "./style.css";

const initialHabits = [
  { id: 1, name: "شرب الماء", emoji: "💧", done: false },
  { id: 2, name: "قراءة 10 صفحات", emoji: "📚", done: false },
  { id: 3, name: "حركة ونشاط", emoji: "🌷", done: false },
  { id: 4, name: "وقت لنفسي", emoji: "🧘🏻‍♀️", done: false },
];
const nav = [
  ["الرئيسية", LayoutDashboard, "home"], ["المهام", ListChecks, "tasks"],
  ["التقويم", CalendarDays, "calendar"], ["أهدافي", Target, "goals"],
  ["عاداتي", Heart, "habits"], ["ميزانيتي", Wallet, "budget"],
  ["يومياتي", BookHeart, "journal"], ["إنجازاتي", Star, "achievements"], ["مشترياتي", Wallet, "purchases"], ["التزاماتي", ListChecks, "obligations"], ["ديوني", Cloud, "debts"]
];
const today = new Intl.DateTimeFormat("ar-SA", { weekday:"long", day:"numeric", month:"long" }).format(new Date());

function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [dataReady, setDataReady] = useState(false);
  const [dataError, setDataError] = useState("");
  const [page, setPage] = useState("home");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tasks, setTasks] = useState([{id:1,text:"حددي أهم 3 أولويات لهذا الأسبوع",done:false},{id:2,text:"رتبي مساحة العمل",done:false}]);
  const [habits, setHabits] = useState(initialHabits);
  const [goals, setGoals] = useState([{id:1,name:"أهتم بصحتي",category:"الصحة",progress:20},{id:2,name:"أتعلم مهارة جديدة",category:"التطوير",progress:10}]);
  const [newText, setNewText] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [journal, setJournal] = useState("");
  const [month, setMonth] = useState(0);
  const [income, setIncome] = useState("5000");
  const [expenses, setExpenses] = useState("1800");
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("planner-dark") === "1");
  const [plannerData, setPlannerData] = useState({ events: [], journalEntries: [], achievements: [], purchases: [], obligations: [], debts: [] });
  const [journalTitle, setJournalTitle] = useState("");
  const [journalDraft, setJournalDraft] = useState("");

  useEffect(() => watchAuth(u => { setUser(u); setAuthChecked(true); setDataReady(false); setDataError(""); }), []);

  // Load this user's planner from their private Firestore document.
  useEffect(() => {
    if (!user?.uid || !db) return;
    let active = true;
    setTasks([{id:1,text:"حددي أهم 3 أولويات لهذا الأسبوع",done:false},{id:2,text:"رتبي مساحة العمل",done:false}]);
    setHabits(initialHabits);
    setGoals([{id:1,name:"أهتم بصحتي",category:"الصحة",progress:20},{id:2,name:"أتعلم مهارة جديدة",category:"التطوير",progress:10}]);
    setJournal(""); setIncome("5000"); setExpenses("1800");
    setPlannerData({ events: [], journalEntries: [], achievements: [], purchases: [], obligations: [], debts: [] });
    const load = async () => {
      try {
        const ref = doc(db, "users", user.uid, "planner", "current");
        const snap = await getDoc(ref);
        if (!active) return;
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.tasks)) setTasks(data.tasks);
          if (Array.isArray(data.habits)) setHabits(data.habits);
          if (Array.isArray(data.goals)) setGoals(data.goals);
          if (typeof data.journal === "string") setJournal(data.journal);
          if (data.income !== undefined) setIncome(String(data.income));
          if (data.expenses !== undefined) setExpenses(String(data.expenses));
          setPlannerData({ events: Array.isArray(data.events) ? data.events : [], journalEntries: Array.isArray(data.journalEntries) ? data.journalEntries : (data.journal ? [{id:1,title:"تدوينتي السابقة",content:data.journal,date:"2026-12-20"}] : []), achievements: Array.isArray(data.achievements) ? data.achievements : [], purchases: Array.isArray(data.purchases) ? data.purchases : [], obligations: Array.isArray(data.obligations) ? data.obligations : [], debts: Array.isArray(data.debts) ? data.debts : [] });
        }
        setDataReady(true);
      } catch (err) {
        if (active) { setDataError("تعذر تحميل بياناتك. تحققي من اتصالك وقواعد Firestore ثم أعيدي المحاولة."); setDataReady(false); }
      }
    };
    load();
    return () => { active = false; };
  }, [user?.uid]);

  // Persist changes only after the signed-in user's document has loaded.
  useEffect(() => {
    if (!user?.uid || !db || !dataReady) return;
    const ref = doc(db, "users", user.uid, "planner", "current");
    const timer = window.setTimeout(async () => {
      try {
        await setDoc(ref, { tasks, habits, goals, journal, income, expenses, ...plannerData, updatedAt: serverTimestamp() }, { merge: true });
        setDataError("");
      } catch (err) {
        setDataError("لم نتمكن من حفظ التغييرات. تحققي من اتصالك بالإنترنت.");
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [user?.uid, dataReady, tasks, habits, goals, journal, income, expenses, plannerData]);

  const doneTasks = tasks.filter(t => t.done).length;
  const progress = tasks.length ? Math.round(doneTasks / tasks.length * 100) : 0;
  const pageTitle = nav.find(n => n[2] === page)?.[0] || "الرئيسية";
  useEffect(() => { localStorage.setItem("planner-dark", darkMode ? "1" : "0"); }, [darkMode]);
  const updateList = (key, value) => setPlannerData(prev => ({ ...prev, [key]: value }));

  async function submitAuth(e) {
    e.preventDefault(); setAuthError("");
    try {
      if (!firebaseReady) throw new Error("يلزم إعداد Firebase أولًا. راجعي ملف README.");
      if (authMode === "signup") await registerEmail(email, password);
      else await loginEmail(email, password);
    } catch (err) { setAuthError(err.code === "auth/invalid-credential" ? "البريد أو كلمة المرور غير صحيحة." : err.message); }
  }
  async function social(provider) {
    try {
      if (!firebaseReady) throw new Error("يلزم إعداد Firebase أولًا. راجعي ملف README.");
      if (provider !== "google") return;
      await loginGoogle();
    } catch (err) { setAuthError(err.message); }
  }
  function addTask(e) { e.preventDefault(); if (!newText.trim()) return; setTasks([...tasks, {id:Date.now(),text:newText.trim(),done:false}]); setNewText(""); }
  function addGoal(e) { e.preventDefault(); if (!newGoal.trim()) return; setGoals([...goals,{id:Date.now(),name:newGoal.trim(),category:"شخصي",progress:0}]); setNewGoal(""); }

  if (!authChecked) return <div className="loading">لحظة ونجهز مساحتك ✨</div>;
  if (!user) return <AuthScreen mode={authMode} setMode={setAuthMode} email={email} setEmail={setEmail} password={password} setPassword={setPassword} submit={submitAuth} social={social} error={authError} />;
  if (!dataReady) return <div className="loading">{dataError || "جارٍ تحميل بلانرك الخاص من السحابة… ✨"}</div>;

  return <div className={`app-shell ${darkMode ? "dark-mode" : ""}`}>
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Flower2 size={25}/></div><div><b>بلانر <span>2027</span></b><small>سنة تشبهك ♡</small></div><button className="close-menu" onClick={()=>setMobileOpen(false)}><X/></button></div>
      <div className="profile"><div className="avatar">🌼</div><div><b>{user.displayName || user.email?.split("@")[0] || "صديقتنا"}</b><small>مساحتك الخاصة</small></div><span className="online-dot"/></div>
      <p className="nav-label">مساحتي</p>
      <nav>{nav.map(([label,Icon,id])=><button key={id} className={page===id?"nav-item active":"nav-item"} onClick={()=>{setPage(id);setMobileOpen(false)}}><Icon size={18}/><span>{label}</span>{id==="goals"&&<span className="nav-count">{goals.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="upgrade-mini"><Crown size={20}/><b>مساحة أكبر لأحلامك</b><small>اكتشفي مزايا بلانر بلس</small><button onClick={()=>setPage("plus")}>اكتشفي Plus <ArrowUpRight size={14}/></button></div><button className="logout" onClick={()=>logout()}><LogOut size={17}/> تسجيل الخروج</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="crumb">مساحتي <ChevronLeft size={14}/> <b>{pageTitle}</b></div><div className="top-actions"><button className="theme-toggle" onClick={()=>setDarkMode(v=>!v)} title="تبديل الوضع الليلي">{darkMode?<Sun size={17}/>:<Moon size={17}/>}</button><span className="date-pill"><Sun size={15}/> 2027</span><div className="user-mini">🌷</div></div></header>
      <div className="content">
        {dataError && <div className="error data-error">{dataError}</div>}
        {page==="home" && <Home today={today} tasks={tasks} habits={habits} goals={goals} progress={progress} setPage={setPage}/>}
        {page==="tasks" && <Tasks tasks={tasks} setTasks={setTasks} newText={newText} setNewText={setNewText} addTask={addTask}/>}
        {page==="calendar" && <CalendarEvents events={plannerData.events} onChange={v=>updateList("events",v)}/> }
        {page==="goals" && <Goals goals={goals} setGoals={setGoals} newGoal={newGoal} setNewGoal={setNewGoal} addGoal={addGoal}/>}
        {page==="habits" && <Habits habits={habits} setHabits={setHabits}/>}
        {page==="budget" && <Budget income={income} setIncome={setIncome} expenses={expenses} setExpenses={setExpenses}/>}
        {page==="journal" && <Journal journal={journal} setJournal={setJournal} entries={plannerData.journalEntries} updateEntries={v=>updateList("journalEntries",v)} title={journalTitle} setTitle={setJournalTitle} draft={journalDraft} setDraft={setJournalDraft}/>}
        {page==="achievements" && <CollectionPage title="إنجازاتي" subtitle="احتفلي بكل خطوة تستحق التوثيق." items={plannerData.achievements} onChange={v=>updateList("achievements",v)} fields={[{key:"title",label:"الإنجاز"},{key:"category",label:"التصنيف"},{key:"date",label:"التاريخ",type:"date"},{key:"notes",label:"ملخص",type:"textarea"}]}/>}
        {page==="purchases" && <CollectionPage title="احتياجات ومشتريات الشهر" subtitle="تابعي المشتريات والميزانية المتوقعة والفعلية." items={plannerData.purchases} onChange={v=>updateList("purchases",v)} fields={[{key:"title",label:"المنتج"},{key:"quantity",label:"الكمية",type:"number"},{key:"expected",label:"السعر المتوقع",type:"number"},{key:"actual",label:"السعر الفعلي",type:"number"},{key:"category",label:"التصنيف"}]}/>}
        {page==="obligations" && <CollectionPage title="التزاماتي" subtitle="سجلي المبالغ ومواعيد الاستحقاق وحالة السداد." items={plannerData.obligations} onChange={v=>updateList("obligations",v)} fields={[{key:"title",label:"الالتزام"},{key:"amount",label:"المبلغ",type:"number"},{key:"due",label:"تاريخ الاستحقاق",type:"date"},{key:"frequency",label:"الدورية"},{key:"status",label:"الحالة"}]}/>}
        {page==="debts" && <CollectionPage title="الديون" subtitle="سجلي الديون المستحقة لكِ وعليكِ والدفعات." items={plannerData.debts} onChange={v=>updateList("debts",v)} fields={[{key:"title",label:"الطرف / الوصف"},{key:"direction",label:"نوع الدين (لي / عليّ)"},{key:"total",label:"المبلغ الإجمالي",type:"number"},{key:"paid",label:"المبلغ المدفوع أو المستلم",type:"number"},{key:"date",label:"التاريخ المتوقع",type:"date"}]}/>}

        {page==="plus" && <PlusPage/>}
      </div>
      <footer>صُممت بحب لتكون 2027 سنة مليانة إنجازات <span>✿</span></footer>
    </main>
  </div>;
}

function AuthScreen({mode,setMode,email,setEmail,password,setPassword,submit,social,error}) {
 return <div className="auth-wrap"><div className="auth-art"><div className="art-orbit orbit1"/><div className="art-orbit orbit2"/><div className="art-copy"><div className="art-icon">✿</div><p>مساحتك.. أحلامك.. حكايتك</p><h1>خلي 2027<br/><em>سنتك أنتِ.</em></h1><span>خططي بهدوء، تقدمي بثقة، واحتفلي بكل خطوة.</span><div className="floating f1">🌷</div><div className="floating f2">⭐</div><div className="floating f3">🦋</div></div></div><div className="auth-panel"><div className="auth-brand"><div className="brand-mark"><Flower2/></div><b>بلانر 2027</b></div><div className="auth-box"><span className="eyebrow">أهلًا بكِ في مساحتك ♡</span><h2>{mode==="login"?"سعيدة بعودتك!":"ابدئي حكايتك الجديدة"}</h2><p>كل بداية جميلة تبدأ بخطوة صغيرة.</p><form onSubmit={submit}><label>البريد الإلكتروني</label><input type="email" required placeholder="name@example.com" value={email} onChange={e=>setEmail(e.target.value)}/><label>كلمة المرور</label><input type="password" required minLength="6" placeholder="6 أحرف على الأقل" value={password} onChange={e=>setPassword(e.target.value)}/><button className="primary wide">{mode==="login"?"تسجيل الدخول":"إنشاء حساب"}</button></form><div className="or"><span/>أو تابعي باستخدام<span/></div><button className="social" onClick={()=>social("google")}><b>G</b> المتابعة باستخدام Google</button>{error&&<div className="error">{error}</div>}<div className="switch-auth">{mode==="login"?"ما عندك حساب؟":"عندك حساب بالفعل؟"} <button onClick={()=>setMode(mode==="login"?"signup":"login")}>{mode==="login"?"أنشئي حسابك":"سجّلي الدخول"}</button></div><small className="terms"><LockKeyhole size={12}/> بياناتك خاصة وآمنة.</small></div></div></div>
}
function PageHead({eyebrow,title,sub,icon:Icon=Sparkles}){return <div className="page-head"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{sub}</p></div><div className="head-icon"><Icon size={27}/></div></div>}
function Home({today,tasks,habits,goals,progress,setPage}) {
 const done=habits.filter(h=>h.done).length;
 return <><div className="welcome-row"><div><span className="eyebrow">الثلاثاء؟ لا، يوم جديد وفرصة جديدة ✨</span><h1>أهلًا بكِ في مساحتك <span>♡</span></h1><p>{today} · خذي يومك خطوة بخطوة.</p></div><div className="welcome-sticker">🌈</div></div>
 <section className="hero-banner"><div className="hero-deco">✿</div><div><span>YOUR YEAR, YOUR WAY</span><h2>2027.. اكتبيها<br/>بطريقتك الجميلة.</h2><p>ما تحتاجين تكونين مثالية، بس استمري.</p></div><div className="hero-sun">☀️</div></section>
 <div className="stats-grid"><Stat color="pink" icon={ListChecks} label="المهام المكتملة" value={`${tasks.filter(t=>t.done).length}/${tasks.length}`} note="خطوة وراء خطوة"/><Stat color="purple" icon={Target} label="أهدافك" value={goals.length} note="أحلام قابلة للتحقيق"/><Stat color="mint" icon={Heart} label="عادات اليوم" value={`${done}/${habits.length}`} note="اهتمي بنفسك"/><Stat color="yellow" icon={Star} label="إنجاز اليوم" value={`${progress}%`} note="أنتِ تتقدمين!"/> </div>
 <div className="home-grid"><section className="panel"><div className="panel-title"><div><h3>قائمة اليوم</h3><small>ابدئي بالأهم، والباقي يجي ✨</small></div><button className="text-link" onClick={()=>setPage("tasks")}>كل المهام <ChevronLeft size={15}/></button></div><div className="task-list">{tasks.slice(0,4).map(t=><div className="task-line" key={t.id}><span className={t.done?"task-check checked":"task-check"}>{t.done&&<Check size={13}/>}</span><span className={t.done?"done-text":""}>{t.text}</span></div>)}</div><div className="progress-foot"><div className="progress-track"><i style={{width:`${progress}%`}}/></div><b>{progress}%</b></div></section>
 <section className="panel habit-panel"><div className="panel-title"><div><h3>عادات صغيرة، فرق كبير</h3><small>تشيكي على عاداتك اليوم</small></div><button className="round-link" onClick={()=>setPage("habits")}><ChevronLeft size={17}/></button></div>{habits.slice(0,4).map(h=><div className="habit-line" key={h.id}><span>{h.emoji}</span><b>{h.name}</b><i className={h.done?"habit-tick on":"habit-tick"}>{h.done&&<Check size={13}/>}</i></div>)}</section></div>
 <div className="quote-card"><span>“</span><p>لا تستهيني بالخطوات الصغيرة، فهي تصنع المسافات الكبيرة.</p><small>تذكير لطيف لكِ اليوم ♡</small><Flower2/></div></>
}
function Stat({color,icon:Icon,label,value,note}){return <div className={`stat-card ${color}`}><div className="stat-top"><span>{label}</span><Icon size={19}/></div><strong>{value}</strong><small>{note}</small></div>}
function Tasks({tasks,setTasks,newText,setNewText,addTask}){return <><PageHead eyebrow="خطوة بخطوة" title="مهامك ✨" sub="رتبي أفكارك وخلي تركيزك على اللي يهمك." icon={ListChecks}/><section className="panel"><form className="add-form" onSubmit={addTask}><input placeholder="وش حابة تنجزين؟" value={newText} onChange={e=>setNewText(e.target.value)}/><button className="primary"><Plus size={17}/> إضافة مهمة</button></form><div className="task-full">{tasks.map(t=><div className="task-row" key={t.id}><button className={t.done?"check-btn checked":"check-btn"} onClick={()=>setTasks(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}>{t.done&&<Check size={15}/>}</button><span className={t.done?"done-text":""}>{t.text}</span><button className="delete-btn" onClick={()=>setTasks(tasks.filter(x=>x.id!==t.id))}><Trash2 size={16}/></button></div>)}</div>{!tasks.length&&<div className="empty">قائمتك فاضية.. أضيفي أول مهمة 🌷</div>}</section></>}
function Calendar({month,setMonth}){const months=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];const start=new Date(2027,month,1).getDay();const days=new Date(2027,month+1,0).getDate();return <><PageHead eyebrow="كل يوم فرصة" title="تقويم 2027" sub="نظرة على سنتك، شهرًا بيوم." icon={CalendarDays}/><section className="panel calendar-panel"><div className="calendar-head"><button onClick={()=>setMonth((month+11)%12)}><ChevronRight/></button><h2>{months[month]} <span>2027</span></h2><button onClick={()=>setMonth((month+1)%12)}><ChevronLeft/></button></div><div className="calendar-grid">{["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"].map(d=><b key={d}>{d}</b>)}{Array.from({length:start},(_,i)=><i key={"e"+i}/>)}{Array.from({length:days},(_,i)=><span className="calendar-day" key={i}>{i+1}</span>)}</div><div className="calendar-note">🌼 اتركي مساحة للأشياء الجميلة غير المخطط لها.</div></section></>}
function Goals({goals,setGoals,newGoal,setNewGoal,addGoal}){return <><PageHead eyebrow="أحلامك تستاهل" title="أهداف 2027" sub="حوّلي أمنياتك إلى خطوات واضحة." icon={Target}/><form className="add-form goal-add" onSubmit={addGoal}><input placeholder="اكتبي هدفًا جديدًا..." value={newGoal} onChange={e=>setNewGoal(e.target.value)}/><button className="primary"><Plus size={17}/> إضافة هدف</button></form><div className="goal-grid">{goals.map((g,i)=><div className={`goal-card gc${i%4}`} key={g.id}><div className="goal-emoji">{["🌱","🦋","🌈","🌸"][i%4]}</div><span>{g.category}</span><h3>{g.name}</h3><div className="goal-progress"><input aria-label="نسبة التقدم" type="range" min="0" max="100" value={g.progress} onChange={e=>setGoals(goals.map(x=>x.id===g.id?{...x,progress:+e.target.value}:x))}/><b>{g.progress}%</b></div><button className="delete-goal" onClick={()=>setGoals(goals.filter(x=>x.id!==g.id))}><Trash2 size={15}/> حذف الهدف</button></div>)}</div>{!goals.length&&<div className="empty">كل إنجاز كبير يبدأ بهدف صغير ✨</div>}</>}
function Habits({habits,setHabits}){return <><PageHead eyebrow="اعتني بنفسك" title="متابعة العادات" sub="الاستمرارية أهم من المثالية. كل يوم فرصة جديدة." icon={Heart}/><div className="habit-grid">{habits.map(h=><button className={`habit-card ${h.done?"habit-done":""}`} key={h.id} onClick={()=>setHabits(habits.map(x=>x.id===h.id?{...x,done:!x.done}:x))}><span>{h.emoji}</span><b>{h.name}</b><small>{h.done?"أنجزتِها اليوم، أحسنتِ!":"اضغطي عند الإنجاز"}</small><i>{h.done?<Check/>:<Plus/>}</i></button>)}</div></>}
function Budget({income,setIncome,expenses,setExpenses}){const balance=Number(income||0)-Number(expenses||0);return <><PageHead eyebrow="فلوسك بوعي" title="ميزانيتي" sub="تابعي دخلك ومصروفاتك وخلي أهدافك المالية واضحة." icon={Wallet}/><div className="budget-summary"><div><span>المتبقي</span><strong>{balance.toLocaleString("ar-SA")} ر.س</strong><small>هذا ملخص تجريبي قابل للتعديل</small></div><div className="budget-spark">💸</div></div><div className="budget-grid"><label className="panel budget-input"><span>💚 الدخل الشهري (ر.س)</span><input type="number" value={income} onChange={e=>setIncome(e.target.value)}/></label><label className="panel budget-input"><span>🧡 المصروفات (ر.س)</span><input type="number" value={expenses} onChange={e=>setExpenses(e.target.value)}/></label></div></>}


function CollectionPage({title,subtitle,items,onChange,fields}) {
 const [values,setValues]=useState({});
 const submit=e=>{e.preventDefault();if(!String(values[fields[0].key]||"").trim())return;onChange([...items,{...values,id:Date.now(),createdAt:new Date().toISOString()}]);setValues({});};
 return <><PageHead eyebrow="مساحتك المنظمة" title={title} sub={subtitle}/><section className="panel"><form className="collection-form" onSubmit={submit}>{fields.map(f=><label key={f.key}>{f.label}{f.type==="textarea"?<textarea value={values[f.key]||""} onChange={e=>setValues({...values,[f.key]:e.target.value})}/>:<input type={f.type||"text"} value={values[f.key]||""} onChange={e=>setValues({...values,[f.key]:e.target.value})}/>}</label>)}<button className="primary"><Plus size={16}/> إضافة</button></form><div className="collection-list">{items.map(item=><article className="collection-item" key={item.id}><div><b>{item[fields[0].key]}</b><small>{fields.slice(1).map(f=>item[f.key]?`${f.label}: ${item[f.key]}`:null).filter(Boolean).join(" · ")}</small></div><button className="delete-btn" onClick={()=>onChange(items.filter(x=>x.id!==item.id))}><Trash2 size={16}/></button></article>)}</div>{!items.length&&<div className="empty">لا توجد سجلات حتى الآن.</div>}</section></>;
}
function CalendarEvents({events,onChange}) { const [title,setTitle]=useState("");const [date,setDate]=useState("2027-01-01");const [time,setTime]=useState("");const submit=e=>{e.preventDefault();if(!title.trim())return;onChange([...events,{id:Date.now(),title,date,time}]);setTitle("");setTime("");};return <><PageHead eyebrow="مواعيدك وخططك" title="التقويم والمواعيد" sub="أضيفي مواعيدك واحتفظي بها في حسابك." icon={CalendarDays}/><section className="panel"><form className="collection-form" onSubmit={submit}><label>عنوان الموعد<input value={title} onChange={e=>setTitle(e.target.value)} required/></label><label>التاريخ<input type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label><label>الوقت<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><button className="primary"><Plus size={16}/> إضافة موعد</button></form><div className="collection-list">{[...events].sort((a,b)=>a.date.localeCompare(b.date)).map(ev=><article className="collection-item" key={ev.id}><div><b>{ev.title}</b><small>{ev.date} {ev.time}</small></div><button className="delete-btn" onClick={()=>onChange(events.filter(x=>x.id!==ev.id))}><Trash2 size={16}/></button></article>)}</div>{!events.length&&<div className="empty">تقويمك ينتظر أول موعد 🌷</div>}</section></> }
function Journal({journal,setJournal,entries,updateEntries,title,setTitle,draft,setDraft}){const save=()=>{if(!draft.trim())return;updateEntries([{id:Date.now(),title:title.trim()||"تدوينة بدون عنوان",content:draft,date:new Date().toISOString().slice(0,10)},...entries]);setTitle("");setDraft("");setJournal("");};return <><PageHead eyebrow="مساحة آمنة لأفكارك" title="يومياتي ♡" sub="كل تدوينة بتاريخها، وذكرياتك تبقى محفوظة." icon={BookHeart}/><section className="journal-paper"><div className="journal-date">✿ {new Date().toLocaleDateString("ar-SA")}</div><h2>كيف كان يومك؟</h2><input className="journal-title-input" placeholder="عنوان التدوينة" value={title} onChange={e=>setTitle(e.target.value)}/><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="عزيزتي أنا..."/><button className="primary" onClick={save}>حفظ التدوينة</button><small>تُحفظ في حسابك الخاص.</small></section><section className="panel journal-archive"><h3>أرشيف اليوميات</h3>{entries.map(entry=><article className="collection-item" key={entry.id}><div><b>{entry.title}</b><small>{entry.date} · {entry.content}</small></div><button className="delete-btn" onClick={()=>updateEntries(entries.filter(x=>x.id!==entry.id))}><Trash2 size={16}/></button></article>)}{!entries.length&&journal&&<p>{journal}</p>}{!entries.length&&!journal&&<div className="empty">ستظهر تدويناتك هنا.</div>}</section></>}

function PlusPage(){return <div className="plus-page"><div className="plus-crown"><Crown/></div><span className="eyebrow">مساحة أوسع لأحلامك</span><h1>بلانر Plus</h1><p>مزايا إضافية تساعدك تخططين بتفاصيل أكثر.</p><div className="plus-features"><span>✦ قوالب تخطيط إضافية</span><span>✦ تقارير تقدم شهرية</span><span>✦ تصدير وتنزيل صفحاتك</span><span>✦ تخصيص الألوان والثيمات</span></div><button className="primary" disabled>قريبًا — الاشتراكات قيد التجهيز</button></div>}
createRoot(document.getElementById("root")).render(<App/>);