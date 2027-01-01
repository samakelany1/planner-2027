import LifeTracker, {HabitTracker, habitDone, notifyDue} from "./LifeTracker";
import React, { useEffect, useState } from "react";
import TasksPlanner, {dateKey, taskInPeriod, taskDone, togglePlannerTask} from "./TasksPlanner";
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot, collection, addDoc, deleteDoc, updateDoc } from "firebase/firestore";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard, CalendarDays, Target, Heart, Wallet, BookHeart, ListChecks,
  Sparkles, Plus, Check, Trash2, Menu, X, ChevronLeft, ChevronRight,
  Flower2, Crown, LogOut, LockKeyhole, Cloud, Star, Sun, Moon, ArrowUpRight, Pencil
} from "lucide-react";
import { firebaseReady, db, watchAuth, registerEmail, loginEmail, loginGoogle, logout } from "./firebase";
import "./style.css";
import "./journal-calendar.css";
import "./vision-board.css";
import Journey, {mergeJourney, journeyPoints} from "./Journey";

const initialHabits = [
  { id: 1, name: "شرب الماء", emoji: "💧", done: false },
  { id: 2, name: "قراءة 10 صفحات", emoji: "📚", done: false },
  { id: 3, name: "حركة ونشاط", emoji: "🌷", done: false },
  { id: 4, name: "وقت لنفسي", emoji: "🧘🏻‍♀️", done: false },
];
const nav = [
  ["الرئيسية", LayoutDashboard, "home"], ["المهام", ListChecks, "tasks"],
  ["التقويم", CalendarDays, "calendar"], ["أهدافي", Target, "goals"],
  ["عاداتي", Heart, "habits"], ["العبادات", Sparkles, "worship"], ["الدورة الشهرية", Heart, "cycle"], ["التذكيرات", Cloud, "reminders"], ["ميزانيتي", Wallet, "budget"],
  ["يومياتي", BookHeart, "journal"], ["إنجازاتي", Star, "achievements"], ["مشترياتي", Wallet, "purchases"], ["التزاماتي المالية", Wallet, "finance"]
];
const today = new Intl.DateTimeFormat("ar-SA", { weekday:"long", day:"numeric", month:"long" }).format(new Date());

function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [journey, setJourney] = useState({});
  const [customName, setCustomName] = useState("");
  const [journeyDay, setJourneyDay] = useState(() => dateKey());
  useEffect(() => { const id=setInterval(()=>setJourneyDay(dateKey()),30000); return ()=>clearInterval(id); },[]);
  const [dataReady, setDataReady] = useState(false);
  const [dataError, setDataError] = useState("");
  const [page, setPage] = useState("home");
  const [taskDate, setTaskDate] = useState(null);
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
  const [achievementCategories, setAchievementCategories] = useState([{id:"study",name:"الدراسة",emoji:"🎓",color:"pink"},{id:"work",name:"العمل",emoji:"💼",color:"purple"},{id:"home",name:"البيت",emoji:"🏡",color:"mint"},{id:"hobbies",name:"الهوايات",emoji:"🎨",color:"yellow"},{id:"personal",name:"إنجازات شخصية",emoji:"🌷",color:"blue"},{id:"other",name:"أخرى",emoji:"✨",color:"lavender"}]);

  useEffect(() => watchAuth(u => { setUser(u); setAuthChecked(true); setDataReady(false); setDataError(""); setJourney({}); }), []);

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
          setCustomName(data.customDisplayName || "");
          setJourney(data.journey || {});
          if (Array.isArray(data.tasks)) setTasks(data.tasks);
          if (Array.isArray(data.habits)) setHabits(data.habits.map(h=>({...h, history:h.history||{}})));
          if (Array.isArray(data.goals)) setGoals(data.goals);
          if (typeof data.journal === "string") setJournal(data.journal);
          if (data.income !== undefined) setIncome(String(data.income));
          if (data.expenses !== undefined) setExpenses(String(data.expenses));
          setPlannerData({ religious: data.religious || {}, religiousItems: Array.isArray(data.religiousItems) ? data.religiousItems : [], cycles: Array.isArray(data.cycles) ? data.cycles : [], reminders: Array.isArray(data.reminders) ? data.reminders : [], notificationPrefs: data.notificationPrefs || {}, events: Array.isArray(data.events) ? data.events : [], journalEntries: Array.isArray(data.journalEntries) ? data.journalEntries : (data.journal ? [{id:1,title:"تدوينتي السابقة",content:data.journal,date:"2026-12-20"}] : []), achievements: Array.isArray(data.achievements) ? data.achievements : [], purchases: Array.isArray(data.purchases) ? data.purchases : [], obligations: Array.isArray(data.obligations) ? data.obligations : [], debts: Array.isArray(data.debts) ? data.debts : [] });
          if (Array.isArray(data.achievementCategories) && data.achievementCategories.length) setAchievementCategories(data.achievementCategories);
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
        await setDoc(ref, { tasks, habits, goals, journal, income, expenses, achievementCategories, events: plannerData.events || [], journalEntries: plannerData.journalEntries || [], achievements: plannerData.achievements || [], purchases: plannerData.purchases || [], obligations: plannerData.obligations || [], debts: plannerData.debts || [], cycles: plannerData.cycles || [], reminders: plannerData.reminders || [], notificationPrefs: plannerData.notificationPrefs || {}, updatedAt: serverTimestamp() }, { merge: true });
        setDataError("");
      } catch (err) {
        setDataError("لم نتمكن من حفظ التغييرات. تحققي من اتصالك بالإنترنت.");
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [user?.uid, dataReady, tasks, habits, goals, journal, income, expenses, plannerData, achievementCategories]);

  // Save each worship checkbox immediately, independently of the debounced planner save.
  async function editDisplayName() {
    const next = window.prompt("اكتبي الاسم الذي تريدين ظهوره في بلانرك:", customName || "");
    if (next === null) return;
    const clean = next.trim().slice(0, 32);
    setCustomName(clean);
    if (user?.uid && db) {
      try { await setDoc(doc(db, "users", user.uid, "planner", "current"), { customDisplayName: clean, updatedAt: serverTimestamp() }, { merge: true }); }
      catch (err) { console.error("Name save failed", err); setDataError("تعذر حفظ الاسم. حاولي مرة أخرى."); }
    }
  }

  async function saveReligiousEntry(day, item, value) {
    if (!user?.uid || !db || !dataReady) return;
    setPlannerData(prev => ({ ...prev, religious: { ...(prev.religious || {}), [day]: { ...(prev.religious?.[day] || {}), [item]: value } } }));
    try {
      await setDoc(doc(db, "users", user.uid, "planner", "current"), { religious: { [day]: { [item]: value } }, updatedAt: serverTimestamp() }, { merge: true });
    } catch (err) {
      console.error("Worship save failed", err);
      setDataError("تعذر حفظ تسجيل العبادة. تحققي من اتصالك ثم أعيدي المحاولة.");
    }
  }

  // Listen for progress from other sessions; never replace already earned rewards.
  useEffect(() => {
    if (!user?.uid || !db || !dataReady) return;
    return onSnapshot(doc(db, "users", user.uid, "planner", "current"), snap => {
      if (snap.exists()) setJourney(old => mergeJourney(old, snap.data().journey || {}));
    }, err => console.error("Journey sync failed", err));
  }, [user?.uid, dataReady]);

  // Deterministic reward keys prevent repeated visits, toggles and edits from earning twice.
  useEffect(() => {
    if (!user?.uid || !db || !dataReady) return;
    const day = journeyDay, earned = { login: 5 };
    tasks.forEach(t => {
      const completed = t.repeat ? t.donePeriods?.[day] : t.completedAt;
      if (completed && dateKey(new Date(completed)) === day) earned[`task_${t.id}`] = 10;
    });
    habits.forEach(h => { if (habitDone(h, day)) earned[`habit_${h.id}`] = 10; });
    goals.forEach(g => [25,50,75,100].forEach(m => {
      if (Number(g.progress) >= m) earned[`goal_${g.id}_${m}`] = m === 100 ? 30 : 10;
    }));
    const daily = tasks.filter(t => taskInPeriod(t, "daily", day));
    if (daily.length && daily.every(t => taskDone(t, day))) earned.all_tasks = 20;
    if ((daily.length || habits.length) && daily.every(t => taskDone(t, day)) && habits.every(h => habitDone(h, day))) earned.day_complete = 0;
    (plannerData.achievements || []).forEach(a => {
      if (a.date && String(a.date).slice(0,10) === day) earned[`achievement_${a.id}`] = 30;
    });
    const missing = Object.fromEntries(Object.entries(earned).filter(([key]) => !Object.prototype.hasOwnProperty.call(journey[day] || {}, key)));
    if (!Object.keys(missing).length) return;
    setJourney(old => mergeJourney(old, { [day]: missing }));
    setDoc(doc(db, "users", user.uid, "planner", "current"), { journey: { [day]: missing } }, { merge: true })
      .catch(err => { console.error("Journey save failed", err); setDataError("تعذر حفظ نقاط الرحلة. تحققي من الاتصال."); });
  }, [user?.uid, dataReady, tasks, habits, goals, plannerData.achievements, journey, journeyDay]);

  const todayTasks = tasks.filter(t => taskInPeriod(t,"daily",dateKey()));
  const doneTasks = todayTasks.filter(t => taskDone(t,dateKey())).length;
  const progress = todayTasks.length ? Math.round(doneTasks / todayTasks.length * 100) : 0;
  const pageTitle = nav.find(n => n[2] === page)?.[0] || "الرئيسية";
  useEffect(() => { localStorage.setItem("planner-dark", darkMode ? "1" : "0"); }, [darkMode]);
  useEffect(()=>{if(!user||!dataReady)return;const run=()=>notifyDue(plannerData.reminders||[],setPlannerData);run();const id=window.setInterval(run,30000);return()=>window.clearInterval(id)},[user,dataReady,plannerData.reminders]);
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
      <div className="profile"><div className="avatar">🌼</div><div><b>{customName || user.displayName || user.email?.split("@")[0] || "صديقتنا"}</b><small>مساحتك الخاصة</small><button type="button" className="edit-profile-name" onClick={editDisplayName} aria-label="تعديل الاسم">تعديل الاسم</button></div><span className="online-dot"/></div>
      <p className="nav-label">مساحتي</p>
      <nav>{nav.map(([label,Icon,id])=><button key={id} className={page===id?"nav-item active":"nav-item"} onClick={()=>{setPage(id);setMobileOpen(false)}}><Icon size={18}/><span>{label}</span>{id==="goals"&&<span className="nav-count">{goals.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="upgrade-mini"><Crown size={20}/><b>مساحة أكبر لأحلامك</b><small>اكتشفي مزايا بلانر بلس</small><button onClick={()=>setPage("plus")}>اكتشفي Plus <ArrowUpRight size={14}/></button></div><button className="logout" onClick={()=>logout()}><LogOut size={17}/> تسجيل الخروج</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="crumb">مساحتي <ChevronLeft size={14}/> <b>{pageTitle}</b></div><div className="top-actions"><button className="theme-toggle" onClick={()=>setDarkMode(v=>!v)} title="تبديل الوضع الليلي">{darkMode?<Sun size={17}/>:<Moon size={17}/>}</button><span className="date-pill"><Sun size={15}/> 2027</span><div className="user-mini">🌷</div></div></header>
      <div className="content">
        {dataError && <div className="error data-error">{dataError}</div>}
        {page==="home" && <Home today={today} tasks={todayTasks} habits={habits} goals={goals} progress={progress} setPage={setPage} journey={journey} journeyDay={journeyDay} customName={customName}/>}
        {page==="tasks" && <TasksPlanner tasks={tasks} setTasks={setTasks} selectedDate={taskDate} setSelectedDate={setTaskDate}/>}
        {page==="calendar" && <CalendarEvents events={plannerData.events} tasks={tasks} onChange={v=>updateList("events",v)} onTasksChange={setTasks} onOpenTasks={d=>{setTaskDate(d);setPage("tasks");}}/> }
        {page==="goals" && <Goals user={user} goals={goals} setGoals={setGoals} newGoal={newGoal} setNewGoal={setNewGoal} addGoal={addGoal}/>}
        {page==="habits" && <HabitTracker habits={habits} setHabits={setHabits}/>}
        {(["tracking","worship","cycle","reminders"].includes(page)) && <LifeTracker mode={page} data={plannerData} setData={setPlannerData} onReligiousChange={saveReligiousEntry}/>}
        {page==="budget" && <Budget income={income} setIncome={setIncome} expenses={expenses} setExpenses={setExpenses}/>}
        {page==="journal" && <Journal journal={journal} setJournal={setJournal} entries={plannerData.journalEntries} updateEntries={v=>updateList("journalEntries",v)} title={journalTitle} setTitle={setJournalTitle} draft={journalDraft} setDraft={setJournalDraft}/>}
        {page==="achievements" && <Achievements items={plannerData.achievements} onChange={v=>updateList("achievements",v)} categories={achievementCategories} setCategories={setAchievementCategories}/> }
        {page==="purchases" && <Purchases items={plannerData.purchases} onChange={v=>updateList("purchases",v)}/> }
        {page==="finance" && <Finance obligations={plannerData.obligations} debts={plannerData.debts} onObligations={v=>updateList("obligations",v)} onDebts={v=>updateList("debts",v)}/> }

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
function Home({today,tasks,habits,goals,progress,setPage,journey,journeyDay,customName}) {
 const done=habits.filter(h=>habitDone(h)).length;
 return <>
 <Journey onNavigate={setPage} points={journeyPoints(journey)} day={journeyDay} journey={journey} todayPoints={Object.values(journey[journeyDay] || {}).reduce((a,b)=>a+b,0)} displayName={customName || "سما"} dayComplete={(() => { const daily=tasks.filter(t=>taskInPeriod(t,"daily",journeyDay)); return daily.length>0 && daily.every(t=>taskDone(t,journeyDay)) && habits.every(h=>habitDone(h,journeyDay)); })()}/>
 <section className="hero-banner"><div className="hero-deco">✿</div><div><span>YOUR YEAR, YOUR WAY</span><h2>2027.. اكتبيها<br/>بطريقتك الجميلة.</h2><p>ما تحتاجين تكونين مثالية، بس استمري.</p></div><div className="hero-sun">☀️</div></section>
 <div className="stats-grid"><Stat color="pink" icon={ListChecks} label="المهام المكتملة" value={`${tasks.filter(t=>taskDone(t,dateKey())).length}/${tasks.length}`} note="خطوة وراء خطوة"/><Stat color="purple" icon={Target} label="أهدافك" value={goals.length} note="أحلام قابلة للتحقيق"/><Stat color="mint" icon={Heart} label="عادات اليوم" value={`${done}/${habits.length}`} note="اهتمي بنفسك"/><Stat color="yellow" icon={Star} label="إنجاز اليوم" value={`${progress}%`} note="أنتِ تتقدمين!"/> </div>
 <div className="home-grid"><section className="panel"><div className="panel-title"><div><h3>قائمة اليوم</h3><small>ابدئي بالأهم، والباقي يجي ✨</small></div><button className="text-link" onClick={()=>setPage("tasks")}>كل المهام <ChevronLeft size={15}/></button></div><div className="task-list">{tasks.slice(0,4).map(t=><div className="task-line" key={t.id}><span className={taskDone(t,dateKey())?"task-check checked":"task-check"}>{taskDone(t,dateKey())&&<Check size={13}/>}</span><span className={taskDone(t,dateKey())?"done-text":""}>{t.text}</span></div>)}</div><div className="progress-foot"><div className="progress-track"><i style={{width:`${progress}%`}}/></div><b>{progress}%</b></div></section>
 <section className="panel habit-panel"><div className="panel-title"><div><h3>عادات صغيرة، فرق كبير</h3><small>تشيكي على عاداتك اليوم</small></div><button className="round-link" onClick={()=>setPage("habits")}><ChevronLeft size={17}/></button></div>{habits.slice(0,4).map(h=><div className="habit-line" key={h.id}><span>{h.emoji}</span><b>{h.name}</b><i className={habitDone(h)?"habit-tick on":"habit-tick"}>{habitDone(h)&&<Check size={13}/>}</i></div>)}</section></div>
 <div className="quote-card"><span>“</span><p>لا تستهيني بالخطوات الصغيرة، فهي تصنع المسافات الكبيرة.</p><small>تذكير لطيف لكِ اليوم ♡</small><Flower2/></div></>
}
function Stat({color,icon:Icon,label,value,note}){return <div className={`stat-card ${color}`}><div className="stat-top"><span>{label}</span><Icon size={19}/></div><strong>{value}</strong><small>{note}</small></div>}
function Tasks({tasks,setTasks,newText,setNewText,addTask}){return <><PageHead eyebrow="خطوة بخطوة" title="مهامك ✨" sub="رتبي أفكارك وخلي تركيزك على اللي يهمك." icon={ListChecks}/><section className="panel"><form className="add-form" onSubmit={addTask}><input placeholder="وش حابة تنجزين؟" value={newText} onChange={e=>setNewText(e.target.value)}/><button className="primary"><Plus size={17}/> إضافة مهمة</button></form><div className="task-full">{tasks.map(t=><div className="task-row" key={t.id}><button className={t.done?"check-btn checked":"check-btn"} onClick={()=>setTasks(tasks.map(x=>x.id===t.id?togglePlannerTask(x,selected):x))}>{t.done&&<Check size={15}/>}</button><span className={taskDone(t,dateKey())?"done-text":""}>{t.text}</span><button className="delete-btn" onClick={()=>setTasks(tasks.filter(x=>x.id!==t.id))}><Trash2 size={16}/></button></div>)}</div>{!tasks.length&&<div className="empty">قائمتك فاضية.. أضيفي أول مهمة 🌷</div>}</section></>}
function Calendar({month,setMonth}){const months=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];const start=new Date(2027,month,1).getDay();const days=new Date(2027,month+1,0).getDate();return <><PageHead eyebrow="كل يوم فرصة" title="تقويم 2027" sub="نظرة على سنتك، شهرًا بيوم." icon={CalendarDays}/><section className="panel calendar-panel"><div className="calendar-head"><button onClick={()=>setMonth((month+11)%12)}><ChevronRight/></button><h2>{months[month]} <span>2027</span></h2><button onClick={()=>setMonth((month+1)%12)}><ChevronLeft/></button></div><div className="calendar-grid">{["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"].map(d=><b key={d}>{d}</b>)}{Array.from({length:start},(_,i)=><i key={"e"+i}/>)}{Array.from({length:days},(_,i)=><span className="calendar-day" key={i}>{i+1}</span>)}</div><div className="calendar-note">🌼 اتركي مساحة للأشياء الجميلة غير المخطط لها.</div></section></>}
function Goals({user,goals,setGoals,newGoal,setNewGoal,addGoal}){return <><PageHead eyebrow="أحلامك تستاهل" title="أهداف 2027" sub="حوّلي أمنياتك إلى خطوات واضحة." icon={Target}/><VisionBoard user={user}/><form className="add-form goal-add" onSubmit={addGoal}><input placeholder="اكتبي هدفًا جديدًا..." value={newGoal} onChange={e=>setNewGoal(e.target.value)}/><button className="primary"><Plus size={17}/> إضافة هدف</button></form><div className="goal-grid">{goals.map((g,i)=><div className={`goal-card gc${i%4}`} key={g.id}><div className="goal-emoji">{["🌱","🦋","🌈","🌸"][i%4]}</div><span>{g.category}</span><h3>{g.name}</h3><div className="goal-progress"><input aria-label="نسبة التقدم" type="range" min="0" max="100" value={g.progress} onChange={e=>setGoals(goals.map(x=>x.id===g.id?{...x,progress:+e.target.value}:x))}/><b>{g.progress}%</b></div><button className="delete-goal" onClick={()=>setGoals(goals.filter(x=>x.id!==g.id))}><Trash2 size={15}/> حذف الهدف</button></div>)}</div>{!goals.length&&<div className="empty">كل إنجاز كبير يبدأ بهدف صغير ✨</div>}</>}
function Habits({habits,setHabits}) {
 const [name,setName]=useState(""),[emoji,setEmoji]=useState("🌱"),[days,setDays]=useState(["كل الأيام"]);
 const week=["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
 const add=e=>{e.preventDefault();if(!name.trim())return;setHabits([...habits,{id:Date.now(),name:name.trim(),emoji,days,done:false,createdAt:new Date().toISOString()}]);setName("");setEmoji("🌱");setDays(["كل الأيام"]);};
 return <><PageHead eyebrow="اعتني بنفسك" title="عاداتك الجميلة" sub="ابني روتينك بطريقتك، وأضيفي العادات التي تناسب حياتك." icon={Heart}/>
 <section className="panel habit-create"><h3>🌷 أضيفي عادة جديدة</h3><form className="habit-add-form" onSubmit={add}><input className="emoji-input" value={emoji} onChange={e=>setEmoji(e.target.value)} maxLength="4" aria-label="رمز العادة"/><input placeholder="مثلاً: المشي 20 دقيقة" value={name} onChange={e=>setName(e.target.value)} required/><button className="primary"><Plus size={16}/> إضافة عادة</button></form><div className="days-picker"><span>أيام التكرار:</span>{["كل الأيام",...week].map(d=><button type="button" key={d} className={days.includes(d)?"chosen":""} onClick={()=>setDays(d==="كل الأيام"?["كل الأيام"]:days.includes(d)?days.filter(x=>x!==d):[...days.filter(x=>x!=="كل الأيام"),d])}>{d}</button>)}</div></section>
 <div className="habit-grid">{habits.map(h=><article className={`habit-card ${habitDone(h)?"habit-done":""}`} key={h.id}><button className="habit-main" onClick={()=>setHabits(habits.map(x=>x.id===h.id?{...x,history:{...(x.history||{}),[dateKey()]:!habitDone(x)}}:x))}><span>{h.emoji}</span><b>{h.name}</b><small>{habitDone(h)?"أنجزتِها اليوم، أحسنتِ!":"اضغطي عند الإنجاز"}</small><i>{habitDone(h)?<Check/>:<Plus/>}</i></button><div className="habit-card-foot"><small>{(h.days||["كل الأيام"]).join(" · ")}</small><button className="delete-btn" aria-label="حذف العادة" onClick={()=>{if(window.confirm("حذف العادة؟"))setHabits(habits.filter(x=>x.id!==h.id));}}><Trash2 size={15}/></button></div></article>)}</div></>;
}
function Budget({income,setIncome,expenses,setExpenses}){const balance=Number(income||0)-Number(expenses||0);return <><PageHead eyebrow="فلوسك بوعي" title="ميزانيتي" sub="تابعي دخلك ومصروفاتك وخلي أهدافك المالية واضحة." icon={Wallet}/><div className="budget-summary"><div><span>المتبقي</span><strong>{balance.toLocaleString("ar-SA")} ر.س</strong><small>هذا ملخص تجريبي قابل للتعديل</small></div><div className="budget-spark">💸</div></div><div className="budget-grid"><label className="panel budget-input"><span>💚 الدخل الشهري (ر.س)</span><input type="number" value={income} onChange={e=>setIncome(e.target.value)}/></label><label className="panel budget-input"><span>🧡 المصروفات (ر.س)</span><input type="number" value={expenses} onChange={e=>setExpenses(e.target.value)}/></label></div></>}


function CollectionPage({title,subtitle,items,onChange,fields}) {
 const [values,setValues]=useState({});
 const submit=e=>{e.preventDefault();if(!String(values[fields[0].key]||"").trim())return;onChange([...items,{...values,id:Date.now(),createdAt:new Date().toISOString()}]);setValues({});};
 return <><PageHead eyebrow="مساحتك المنظمة" title={title} sub={subtitle}/><section className="panel"><form className="collection-form" onSubmit={submit}>{fields.map(f=><label key={f.key}>{f.label}{f.type==="textarea"?<textarea value={values[f.key]||""} onChange={e=>setValues({...values,[f.key]:e.target.value})}/>:<input type={f.type||"text"} value={values[f.key]||""} onChange={e=>setValues({...values,[f.key]:e.target.value})}/>}</label>)}<button className="primary"><Plus size={16}/> إضافة</button></form><div className="collection-list">{items.map(item=><article className="collection-item" key={item.id}><div><b>{item[fields[0].key]}</b><small>{fields.slice(1).map(f=>item[f.key]?`${f.label}: ${item[f.key]}`:null).filter(Boolean).join(" · ")}</small></div><button className="delete-btn" onClick={()=>onChange(items.filter(x=>x.id!==item.id))}><Trash2 size={16}/></button></article>)}</div>{!items.length&&<div className="empty">لا توجد سجلات حتى الآن.</div>}</section></>;
}
const OBSERVANCES_2027 = [
 {date:"2027-01-04",title:"اليوم العالمي للغة برايل",status:"أممي رسمي",source:"https://www.un.org/en/observances/braille-day",description:"يُسلّط الضوء على أهمية برايل في إتاحة المعلومات والاستقلالية للأشخاص المكفوفين وضعاف البصر."},
 {date:"2027-01-24",title:"اليوم الدولي للتعليم",status:"أممي رسمي",source:"https://www.un.org/en/observances/education-day",description:"مناسبة تؤكد دور التعليم في السلام والتنمية."},
 {date:"2027-02-11",title:"اليوم الدولي للمرأة والفتاة في ميدان العلوم",status:"أممي رسمي",source:"https://www.un.org/en/observances/women-and-girls-in-science-day",description:"تعزيز مشاركة النساء والفتيات في مجالات العلوم والتقنية."},
 {date:"2027-03-08",title:"اليوم الدولي للمرأة",status:"أممي رسمي",source:"https://www.un.org/en/observances/womens-day",description:"مناسبة عالمية للاحتفاء بإنجازات النساء وتعزيز المساواة."},
 {date:"2027-03-21",title:"اليوم الدولي للقضاء على التمييز العنصري",status:"أممي رسمي",source:"https://www.un.org/en/observances/end-racism-day",description:"الدعوة إلى مكافحة العنصرية والتمييز."},
 {date:"2027-03-22",title:"اليوم العالمي للمياه",status:"أممي رسمي",source:"https://www.un.org/en/observances/water-day",description:"التوعية بأهمية المياه العذبة والإدارة المستدامة لمواردها."},
 {date:"2027-04-07",title:"يوم الصحة العالمي",status:"منظمة الصحة العالمية",source:"https://www.who.int/campaigns/world-health-day",description:"حملة سنوية تسلط الضوء على قضية صحية ذات أولوية عالمية."},
 {date:"2027-04-22",title:"يوم الأرض",status:"مناسبة عالمية غير أممية",source:"https://www.earthday.org/",description:"مناسبة للتوعية بحماية البيئة والعمل المناخي."},
 {date:"2027-05-01",title:"يوم العمال العالمي",status:"مناسبة دولية شائعة",source:"https://www.ilo.org/",description:"مناسبة للاعتراف بحقوق العاملين ومساهماتهم."},
 {date:"2027-05-15",title:"اليوم الدولي للأسر",status:"أممي رسمي",source:"https://www.un.org/en/observances/international-day-of-families",description:"إبراز دور الأسرة في المجتمعات والتنمية."},
 {date:"2027-06-05",title:"اليوم العالمي للبيئة",status:"أممي رسمي",source:"https://www.un.org/en/observances/environment-day",description:"مناسبة عالمية للعمل من أجل حماية البيئة."},
 {date:"2027-06-21",title:"اليوم العالمي لليوغا",status:"أممي رسمي",source:"https://www.un.org/en/observances/yoga-day",description:"التوعية بفوائد اليوغا للصحة والرفاه."},
 {date:"2027-07-30",title:"اليوم الدولي للصداقة",status:"أممي رسمي",source:"https://www.un.org/en/observances/friendship-day",description:"تعزيز الصداقة والتفاهم بين الأفراد والشعوب."},
 {date:"2027-08-12",title:"اليوم الدولي للشباب",status:"أممي رسمي",source:"https://www.un.org/en/observances/youth-day",description:"إبراز قضايا الشباب ودورهم في التنمية."},
 {date:"2027-09-08",title:"اليوم الدولي لمحو الأمية",status:"يونسكو",source:"https://www.unesco.org/en/days/literacy",description:"التأكيد على أهمية القراءة والكتابة والتعلم مدى الحياة."},
 {date:"2027-09-21",title:"اليوم الدولي للسلام",status:"أممي رسمي",source:"https://www.un.org/en/observances/international-day-peace",description:"تعزيز قيم السلام واللاعنف بين المجتمعات."},
 {date:"2027-10-05",title:"اليوم العالمي للمعلمين",status:"يونسكو",source:"https://www.unesco.org/en/days/teachers",description:"الاحتفاء بالمعلمين ودورهم في بناء الأجيال."},
 {date:"2027-10-10",title:"اليوم العالمي للصحة النفسية",status:"منظمة الصحة العالمية",source:"https://www.who.int/campaigns/world-mental-health-day",description:"رفع الوعي بقضايا الصحة النفسية وتعزيز الدعم."},
 {date:"2027-10-16",title:"يوم الأغذية العالمي",status:"منظمة الأغذية والزراعة",source:"https://www.fao.org/world-food-day",description:"التوعية بالأمن الغذائي ومكافحة الجوع."},
 {date:"2027-11-20",title:"اليوم العالمي للطفل",status:"أممي رسمي",source:"https://www.un.org/en/observances/world-childrens-day",description:"تعزيز حقوق الأطفال ورفاههم."},
 {date:"2027-12-03",title:"اليوم الدولي للأشخاص ذوي الإعاقة",status:"أممي رسمي",source:"https://www.un.org/en/observances/day-of-persons-with-disabilities",description:"تعزيز الحقوق والدمج وإتاحة الفرص للأشخاص ذوي الإعاقة."},
 {date:"2027-12-10",title:"يوم حقوق الإنسان",status:"أممي رسمي",source:"https://www.un.org/en/observances/human-rights-day",description:"إحياء اعتماد الإعلان العالمي لحقوق الإنسان."}
];
function CalendarEvents({events,onChange,tasks,onTasksChange,onOpenTasks}) {
 const [month,setMonth]=useState(0), [selected,setSelected]=useState("2027-01-01"), [view,setView]=useState("month");
 const [kind,setKind]=useState("event"), [title,setTitle]=useState(""), [time,setTime]=useState(""), [description,setDescription]=useState(""), [repeat,setRepeat]=useState("none"), [editing,setEditing]=useState(null), [showObservances,setShowObservances]=useState(true);
 const months=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
 const dateObj=new Date(selected+"T12:00:00"), start=new Date(2027,month,1).getDay(), days=new Date(2027,month+1,0).getDate();
 const key=n=>`2027-${String(month+1).padStart(2,"0")}-${String(n).padStart(2,"0")}`;
 const hijri=dateObj.toLocaleDateString("ar-SA-u-ca-islamic-umalqura",{day:"numeric",month:"long",year:"numeric"});
 const dayObservances=OBSERVANCES_2027.filter(x=>x.date===selected);
 const obs=showObservances?dayObservances:[];
 const isEventOn=(ev,k)=>ev.date===k||(ev.repeat==="yearly"&&ev.date?.slice(5)===k.slice(5))||(ev.repeat==="monthly"&&ev.date?.slice(8)===k.slice(8))||(ev.repeat==="weekly"&&ev.date&&ev.date<=k&&new Date(ev.date+"T12:00:00").getDay()===new Date(k+"T12:00:00").getDay());
 const selectedEvents=events.filter(x=>isEventOn(x,selected));
 const selectedTasks=tasks.filter(x=>x.date===selected||(x.repeat&&taskInPeriod(x,"daily",selected)));
 const submit=e=>{e.preventDefault();if(!title.trim())return;const data={title:title.trim(),date:selected,time,description,repeat};if(editing)onChange(events.map(x=>x.id===editing?{...x,...data}:x));else if(kind==="task")onTasksChange([...tasks,{id:Date.now(),text:title.trim(),done:false,period:"daily",date:selected,time,createdAt:new Date().toISOString()}]);else onChange([...events,{id:Date.now(),...data}]);setTitle("");setTime("");setDescription("");setRepeat("none");setEditing(null);};
 const editEvent=ev=>{setEditing(ev.id);setKind("event");setTitle(ev.title||"");setTime(ev.time||"");setDescription(ev.description||"");setRepeat(ev.repeat||"none");};
 const moveMonth=delta=>{const next=(month+delta+12)%12;setMonth(next);setSelected(`2027-${String(next+1).padStart(2,"0")}-01`);};
 const dayButtons=Array.from({length:days},(_,i)=>{const d=i+1,k=key(d),dayEvents=events.filter(x=>isEventOn(x,k)),dayTasks=tasks.filter(x=>x.date===k||(x.repeat&&taskInPeriod(x,"daily",k))),dayObs=OBSERVANCES_2027.filter(x=>x.date===k),has=dayEvents.length>0||dayTasks.length>0||dayObs.length>0;const sticker=dayObs.length?"🌍":dayEvents.length?"📌":dayTasks.length?"✓":"";const hijriDay=new Date(k+"T12:00:00").toLocaleDateString("ar-SA-u-ca-islamic-umalqura",{day:"numeric"});return <button key={d} className={`calendar-day scrapbook-day ${selected===k?"selected":""} ${has?"has-items":""}`} onClick={()=>setSelected(k)}><strong>{d}</strong>{sticker&&<span className="calendar-sticker">{sticker}</span>}<small>{hijriDay}</small>{has&&<i/>}</button>});
 const formatLocalDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
 const weekDates=Array.from({length:7},(_,i)=>{const d=new Date(dateObj);d.setDate(d.getDate()-d.getDay()+i);return formatLocalDate(d)}).filter(k=>k.startsWith("2027-"));
 const shownDates=view==="day"?[selected]:view==="week"?weekDates:[];
 return <><div className="calendar-intro"><div><span className="eyebrow">مساحة لأيامك وذكرياتك</span><h1>تقويمك <em>2027</em> ✿</h1><p>كل يوم حكاية صغيرة تستحق أن تُكتب.</p></div><div className="calendar-intro-art">🌞<span>🌿</span></div></div>
 <section className="panel calendar-interactive scrapbook-calendar">
  <div className="calendar-topline"><div className="calendar-view-switch">{[["month","شهري"],["week","أسبوعي"],["day","يومي"]].map(([v,l])=><button key={v} className={view===v?"active":""} onClick={()=>setView(v)}>{l}</button>)}</div><div className="calendar-head"><button onClick={()=>moveMonth(-1)}><ChevronRight/></button><h2>{months[month]} <span>2027</span></h2><button onClick={()=>moveMonth(1)}><ChevronLeft/></button></div></div>
  <div className="calendar-legend"><span><i className="legend-event">●</i> موعد</span><span><i className="legend-task">✓</i> مهمة</span><span><i className="legend-observance">✦</i> مناسبة</span><span className="hijri-legend">التاريخ الهجري داخل كل يوم</span></div>
  {view==="month"?<div className="calendar-grid scrapbook-grid">{["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"].map(d=><b key={d}>{d}</b>)}{Array.from({length:start},(_,i)=><i key={"e"+i}/>)}{dayButtons}</div>:<div className="calendar-period-grid">{shownDates.map(k=>{const d=new Date(k+"T12:00:00");return <button key={k} className={`calendar-period-day ${selected===k?"selected":""}`} onClick={()=>{setSelected(k);setMonth(Number(k.slice(5,7))-1);}}><b>{d.toLocaleDateString("ar-SA",{weekday:"long"})}</b><strong>{d.getDate()}</strong><small>{events.filter(x=>isEventOn(x,k)).length} مواعيد · {tasks.filter(x=>x.date===k).length} مهام</small></button>})}</div>}
  <div className="calendar-note">🌷 اضغطي على أي يوم لعرض تفاصيله وإضافة خططك.</div>
 </section>
 <section className="panel selected-day-panel"><div className="panel-title"><div><span className="eyebrow">تفاصيل اليوم · {hijri}</span><h3>{dateObj.toLocaleDateString("ar-SA",{weekday:"long",day:"numeric",month:"long"})}</h3></div><span className="date-pill">{selected}</span></div>
  {dayObservances.length>0&&<div className="observance-list"><div className="observance-heading"><b>🌍 مناسبات هذا اليوم</b><button type="button" onClick={()=>setShowObservances(v=>!v)}>{showObservances?"إخفاء":"إظهار"}</button></div>{obs.map(o=><article className="observance-card" key={o.date+o.title}><b>{o.title}</b><span className="observance-status">{o.status}</span><p>{o.description}</p><a href={o.source} target="_blank" rel="noreferrer">{o.status.includes("غير")||o.status.includes("شائعة")?"تفاصيل المناسبة ↗":"المصدر ↗"}</a></article>)}</div>}
  <form className="calendar-add-form" onSubmit={submit}><div className="calendar-kind"><button type="button" className={kind==="event"?"active":""} onClick={()=>{setKind("event");setEditing(null);}}>📅 موعد</button><button type="button" className={kind==="task"?"active":""} onClick={()=>{setKind("task");setEditing(null);}}>☑️ مهمة</button></div><input placeholder={kind==="task"?"وش المهمة؟":"عنوان الموعد"} value={title} onChange={e=>setTitle(e.target.value)} required/><input type="time" value={time} onChange={e=>setTime(e.target.value)}/>{kind==="event"&&<><textarea placeholder="وصف أو ملاحظات (اختياري)" value={description} onChange={e=>setDescription(e.target.value)}/><label className="calendar-repeat-label">تكرار الموعد<select value={repeat} onChange={e=>setRepeat(e.target.value)}><option value="none">بدون تكرار</option><option value="weekly">أسبوعيًا</option><option value="monthly">شهريًا</option><option value="yearly">سنويًا</option></select></label></>}<button className="primary"><Plus size={16}/> {editing?"حفظ التعديلات":`إضافة ${kind==="task"?"مهمة":"موعد"} لهذا اليوم`}</button>{editing&&<button type="button" className="text-link" onClick={()=>{setEditing(null);setTitle("");setTime("");setDescription("");setRepeat("none");}}>إلغاء التعديل</button>}</form>
  <button type="button" className="text-link" onClick={()=>onOpenTasks(selected)}>عرض مهام هذا اليوم في صفحة المهام</button>
  <div className="calendar-plan-cards">{selectedEvents.map(ev=><article className="calendar-plan-card event-card" key={ev.id}><span className="plan-icon">📅</span><div className="plan-content"><b>{ev.title}</b><small>{ev.time||"بدون وقت"}{ev.repeat&&ev.repeat!=="none"?` · ${ev.repeat==="yearly"?"سنوي":ev.repeat==="monthly"?"شهري":"أسبوعي"}`:""}</small>{ev.description&&<p>{ev.description}</p>}</div><button className="calendar-edit-btn" aria-label="تعديل الموعد" onClick={()=>editEvent(ev)}><Pencil size={16}/></button><button className="delete-btn" aria-label="حذف الموعد" onClick={()=>onChange(events.filter(x=>x.id!==ev.id))}><Trash2 size={16}/></button></article>)}{selectedTasks.map(t=><article className={`calendar-plan-card task-card ${taskDone(t,selected)?"is-done":""}`} key={t.id}><button type="button" className="plan-check" aria-label={taskDone(t,selected)?"إلغاء إكمال المهمة":"إكمال المهمة"} onClick={()=>onTasksChange(tasks.map(x=>x.id===t.id?togglePlannerTask(x,selected):x))}>{taskDone(t,selected)?<Check size={19}/> :""}</button><div className="plan-content"><b>{t.text}</b><small>{t.time||"بدون وقت"} · {taskDone(t,selected)?"مكتملة":"قيد التنفيذ"}</small></div><button className="delete-btn" aria-label="حذف المهمة" onClick={()=>onTasksChange(tasks.filter(x=>x.id!==t.id))}><Trash2 size={16}/></button></article>)}</div>{!selectedEvents.length&&!selectedTasks.length&&!obs.length&&<div className="empty">هذا اليوم ما فيه خطط أو مناسبات مسجلة بعد. أضيفي أول موعد أو مهمة ✨</div>}
 </section></>;
}
function Journal({journal,setJournal,entries,updateEntries,title,setTitle,draft,setDraft}){const [opened,setOpened]=useState(null);useEffect(()=>{if(!opened)return;const close=e=>{if(e.key==="Escape")setOpened(null)};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close)},[opened]);const save=()=>{if(!draft.trim())return;updateEntries([{id:Date.now(),title:title.trim()||"تدوينة بدون عنوان",content:draft,date:new Date().toISOString().slice(0,10)},...entries]);setTitle("");setDraft("");setJournal("");};return <><PageHead eyebrow="مساحة آمنة لأفكارك" title="يومياتي ♡" sub="كل تدوينة بتاريخها، وذكرياتك تبقى محفوظة." icon={BookHeart}/><section className="journal-paper"><div className="journal-date">✿ {new Date().toLocaleDateString("ar-SA")}</div><h2>كيف كان يومك؟</h2><input className="journal-title-input" placeholder="عنوان التدوينة" value={title} onChange={e=>setTitle(e.target.value)}/><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="عزيزتي أنا..."/><button className="primary" onClick={save}>حفظ التدوينة</button><small>تُحفظ في حسابك الخاص.</small></section><section className="panel journal-archive"><h3>أرشيف اليوميات</h3><div className="journal-envelope-grid">{entries.map(entry=><article className="journal-envelope" key={entry.id}><button type="button" className="envelope-open" onClick={()=>setOpened(entry)} aria-label={`قراءة ${entry.title}`}><span className="envelope-flap"/><span className="envelope-stamp">✿</span><span className="envelope-label"><b>{entry.title}</b><small>{entry.date}</small></span><span className="envelope-read">افتحي الرسالة ←</span></button><button type="button" className="delete-btn envelope-delete" aria-label="حذف التدوينة" onClick={()=>{if(window.confirm("حذف هذه التدوينة؟"))updateEntries(entries.filter(x=>x.id!==entry.id));}}><Trash2 size={16}/></button></article>)}</div>{opened&&<div className="journal-overlay" onClick={()=>setOpened(null)}><section className="journal-letter" role="dialog" aria-modal="true" aria-label={opened.title} onClick={e=>e.stopPropagation()}><button type="button" className="letter-close" aria-label="إغلاق" onClick={()=>setOpened(null)} autoFocus><X size={22}/></button><span className="journal-date">✿ {opened.date}</span><h2>{opened.title}</h2><div className="letter-content">{opened.content}</div><span className="letter-sign">بكل حب ♡</span></section></div>}{!entries.length&&journal&&<p>{journal}</p>}{!entries.length&&!journal&&<div className="empty">ستظهر تدويناتك هنا.</div>}</section></>}

function Achievements({items,onChange,categories,setCategories}) {
 const [category,setCategory]=useState("all"),[showForm,setShowForm]=useState(false),[manage,setManage]=useState(false);
 const [title,setTitle]=useState(""),[date,setDate]=useState(new Date().toISOString().slice(0,10)),[notes,setNotes]=useState(""),[newCat,setNewCat]=useState(""),[emoji,setEmoji]=useState("🌟"),[color,setColor]=useState("blue");
 const colors=["pink","purple","mint","yellow","blue","lavender"];
 const visible=category==="all"?items:items.filter(x=>x.category===category);
 const thisMonth=items.filter(x=>(x.date||"").slice(0,7)===new Date().toISOString().slice(0,7)).length;
 const add=e=>{e.preventDefault();if(!title.trim())return;onChange([{id:Date.now(),title:title.trim(),category:category==="all"?(categories[0]?.id||"other"):category,date,notes},...items]);setTitle("");setNotes("");setShowForm(false);};
 const addCategory=e=>{e.preventDefault();if(!newCat.trim())return;const id=`cat-${Date.now()}`;setCategories([...categories,{id,name:newCat.trim(),emoji,color}]);setCategory(id);setNewCat("");setEmoji("🌟");setManage(false);};
 const renameCategory=(id,name)=>setCategories(categories.map(c=>c.id===id?{...c,name}:c));
 const deleteCategory=id=>{if(id==="other")return;const fallback=categories.find(c=>c.id==="other")?.id||"other";onChange(items.map(x=>x.category===id?{...x,category:fallback}:x));setCategories(categories.filter(c=>c.id!==id));if(category===id)setCategory("all");};
 return <div className="ach-page">
  <div className="ach-banner"><div className="ach-banner-copy"><span className="ach-kicker">YOUR PROGRESS, YOUR STORY</span><h1>إنجازاتك تستحق الاحتفال ✨</h1><p>كل خطوة صغيرة تصنع فرقًا كبيرًا. اجمعي لحظات فخرك في مكان واحد.</p><button className="ach-cta" onClick={()=>setShowForm(v=>!v)}><Plus size={17}/> وثّقي إنجازًا</button></div><div className="ach-art"><span>🏆</span><i>✦</i><b>🌷</b><em>✧</em></div></div>
  <div className="ach-stats"><article><span>🌟</span><div><small>إجمالي إنجازاتك</small><b>{items.length}</b></div></article><article><span>🌸</span><div><small>إنجازات هذا الشهر</small><b>{thisMonth}</b></div></article><article><span>🗂️</span><div><small>أقسامك</small><b>{categories.length}</b></div></article></div>
  {showForm&&<section className="designed-panel ach-form-panel"><div className="designed-panel-head"><div><small>لحظة تستحق التوثيق</small><h2>إنجاز جديد</h2></div><button className="round-close" onClick={()=>setShowForm(false)}>×</button></div><form className="designed-form" onSubmit={add}><label>وش أنجزتِ؟<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً: أنهيت دورة جديدة" required/></label><div className="form-pair"><label>القسم<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">اختاري القسم</option>{categories.map(c=><option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}</select></label><label>التاريخ<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></div><label>تفاصيل أو ذكرى<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="اكتبي عن اللحظة..."/></label><button className="primary"><Plus size={16}/> حفظ الإنجاز</button></form></section>}
  <div className="ach-section-head"><div><small>مساحتك الخاصة</small><h2>استعرضي إنجازاتك</h2></div><button className="manage-cats-btn" onClick={()=>setManage(v=>!v)}>⚙ إدارة الأقسام</button></div>
  {manage&&<section className="designed-panel category-manager"><div className="designed-panel-head"><div><small>خصصي مساحتك</small><h2>أقسام الإنجازات</h2></div><button className="round-close" onClick={()=>setManage(false)}>×</button></div><div className="category-edit-grid">{categories.map(c=><div className="category-edit-row" key={c.id}><span>{c.emoji}</span><input value={c.name} onChange={e=>renameCategory(c.id,e.target.value)}/><button disabled={c.id==="other"} title="حذف القسم" onClick={()=>deleteCategory(c.id)}>حذف</button></div>)}</div><form className="new-category-inline" onSubmit={addCategory}><input value={newCat} onChange={e=>setNewCat(e.target.value)} placeholder="اسم القسم الجديد" required/><input className="emoji-field" value={emoji} onChange={e=>setEmoji(e.target.value)} maxLength="4"/><select value={color} onChange={e=>setColor(e.target.value)}>{colors.map(c=><option key={c} value={c}>{c}</option>)}</select><button className="primary"><Plus size={15}/> إضافة قسم</button><small>عند حذف قسم، تنتقل إنجازاته إلى «أخرى» ولا تُحذف.</small></form></section>}
  <div className="ach-filter-row"><button className={category==="all"?"selected":""} onClick={()=>setCategory("all")}>الكل <b>{items.length}</b></button>{categories.map(c=><button key={c.id} className={category===c.id?"selected":""} onClick={()=>setCategory(c.id)}>{c.emoji} {c.name} <b>{items.filter(x=>x.category===c.id).length}</b></button>)}</div>
  {visible.length?<div className="ach-record-grid">{visible.map((item,i)=>{const cat=categories.find(c=>c.id===item.category)||categories.find(c=>c.id==="other");return <article className={`ach-record ${cat?.color||"lavender"}`} key={item.id}><div className="ach-record-top"><span>{cat?.emoji||"✨"}</span><small>{item.date||"بدون تاريخ"}</small></div><h3>{item.title}</h3>{item.notes&&<p>{item.notes}</p>}<div className="ach-record-foot"><span>{cat?.name||"أخرى"}</span><button onClick={()=>onChange(items.filter(x=>x.id!==item.id))} aria-label="حذف الإنجاز">حذف</button></div></article>})}</div>:<div className="ach-empty"><span>🌱</span><h3>مساحة إنجازاتك تبدأ من هنا</h3><p>أضيفي أول إنجاز، حتى لو كان خطوة صغيرة.</p><button className="ach-cta" onClick={()=>setShowForm(true)}><Plus size={16}/> أضيفي أول إنجاز</button></div>}
 </div>;
}
function Purchases({items,onChange}) {
 const [showForm,setShowForm]=useState(false),[title,setTitle]=useState(""),[quantity,setQuantity]=useState("1"),[expected,setExpected]=useState(""),[actual,setActual]=useState(""),[category,setCategory]=useState("المنزل"),[bought,setBought]=useState(false),[filter,setFilter]=useState("all");
 const month=new Date().toISOString().slice(0,7),current=items.filter(x=>(x.month||x.date?.slice(0,7)||month)===month);
 const expectedTotal=current.reduce((s,x)=>s+Number(x.expected||0)*Number(x.quantity||1),0),actualTotal=current.reduce((s,x)=>s+Number(x.actual||0)*Number(x.quantity||1),0),boughtCount=current.filter(x=>x.bought).length;
 const add=e=>{e.preventDefault();if(!title.trim())return;onChange([{id:Date.now(),title:title.trim(),quantity:Number(quantity)||1,expected:Number(expected)||0,actual:Number(actual)||0,category,bought,month,date:new Date().toISOString().slice(0,10)},...items]);setTitle("");setQuantity("1");setExpected("");setActual("");setBought(false);setShowForm(false);};
 const toggle=id=>onChange(items.map(x=>x.id===id?{...x,bought:!x.bought}:x));
 const visible=current.filter(x=>filter==="all"||(filter==="bought"?x.bought:!x.bought));
 return <div className="buy-page"><div className="buy-hero"><div><small>MONTHLY WISHLIST</small><h1>مشترياتك لهذا الشهر 🛍️</h1><p>خططي لاحتياجاتك، تابعي ميزانيتك، واحتفلي بكل شيء أنجزتِ شراءه.</p><button className="buy-add-btn" onClick={()=>setShowForm(v=>!v)}><Plus size={17}/> أضيفي احتياجًا</button></div><div className="buy-hero-art">🛍️<span>✦</span><b>♡</b></div></div>
 <div className="buy-summary"><article><small>الميزانية المتوقعة</small><b>{expectedTotal.toLocaleString("ar-SA")} <i>ر.س</i></b><span>حسب قائمة الشهر</span></article><article><small>التكلفة الفعلية</small><b>{actualTotal.toLocaleString("ar-SA")} <i>ر.س</i></b><span>للمشتريات المسجلة</span></article><article><small>تم شراؤها</small><b>{boughtCount}<i> / {current.length}</i></b><span>احتياج مكتمل</span></article></div>
 {showForm&&<section className="designed-panel buy-form-panel"><div className="designed-panel-head"><div><small>أضيفي لقائمتك</small><h2>احتياج جديد</h2></div><button className="round-close" onClick={()=>setShowForm(false)}>×</button></div><form className="designed-form" onSubmit={add}><label>اسم المنتج<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً: مستلزمات مكتبية" required/></label><div className="form-pair"><label>الكمية<input type="number" min="1" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><label>التصنيف<select value={category} onChange={e=>setCategory(e.target.value)}>{["المنزل","العناية","الملابس","الدراسة","الصحة","أخرى"].map(x=><option key={x}>{x}</option>)}</select></label></div><div className="form-pair"><label>السعر المتوقع<input type="number" min="0" value={expected} onChange={e=>setExpected(e.target.value)} placeholder="0"/></label><label>السعر الفعلي<input type="number" min="0" value={actual} onChange={e=>setActual(e.target.value)} placeholder="0"/></label></div><label className="buy-check"><input type="checkbox" checked={bought} onChange={e=>setBought(e.target.checked)}/> تم شراء المنتج</label><button className="primary"><Plus size={16}/> حفظ في القائمة</button></form></section>}
 <div className="buy-list-head"><div><small>قائمة الشهر</small><h2>احتياجاتك</h2></div><div className="buy-filters"><button className={filter==="all"?"selected":""} onClick={()=>setFilter("all")}>الكل</button><button className={filter==="pending"?"selected":""} onClick={()=>setFilter("pending")}>لم يُشترَ</button><button className={filter==="bought"?"selected":""} onClick={()=>setFilter("bought")}>تم الشراء</button></div></div>
 {visible.length?<div className="buy-list">{visible.map(item=><article className={`buy-item ${item.bought?"is-bought":""}`} key={item.id}><button className="buy-tick" onClick={()=>toggle(item.id)}>{item.bought?"✓":""}</button><div className="buy-item-icon">{({"المنزل":"🏡","العناية":"🧴","الملابس":"👗","الدراسة":"📚","الصحة":"🌿"})[item.category]||"🛍️"}</div><div className="buy-item-info"><b>{item.title}</b><small>{item.category} · الكمية {item.quantity||1}</small></div><div className="buy-item-cost"><b>{Number(item.actual||item.expected||0).toLocaleString("ar-SA")} ر.س</b><small>{item.actual?"السعر الفعلي":"السعر المتوقع"}</small></div><button className="buy-delete" onClick={()=>onChange(items.filter(x=>x.id!==item.id))}>×</button></article>)}</div>:<div className="buy-empty"><span>🧺</span><h3>قائمتك تنتظر احتياجاتك</h3><p>ابدئي بإضافة أول منتج تخططين لشرائه.</p><button className="buy-add-btn" onClick={()=>setShowForm(true)}><Plus size={16}/> إضافة منتج</button></div>}
 </div>;
}
function Finance({obligations,debts,onObligations,onDebts}) {
 const [tab,setTab]=useState("obligations"),[showForm,setShowForm]=useState(false),[title,setTitle]=useState(""),[amount,setAmount]=useState(""),[due,setDue]=useState(""),[paid,setPaid]=useState("0"),[party,setParty]=useState(""),[frequency,setFrequency]=useState("مرة واحدة");
 const owed=debts.filter(d=>d.direction!=="لي"),receivable=debts.filter(d=>d.direction==="لي");
 const totalOb=obligations.reduce((s,x)=>s+Number(x.amount||0),0),totalOwed=owed.reduce((s,x)=>s+Math.max(0,Number(x.total||0)-Number(x.paid||0)),0),totalRec=receivable.reduce((s,x)=>s+Math.max(0,Number(x.total||0)-Number(x.paid||0)),0);
 const add=e=>{e.preventDefault();if(!title.trim()||!amount)return;if(tab==="obligations")onObligations([...obligations,{id:Date.now(),title,amount:Number(amount),due,status:"غير مسدد",frequency}]);else onDebts([...debts,{id:Date.now(),title,party,direction:tab==="receivable"?"لي":"عليّ",total:Number(amount),paid:Number(paid)||0,date:due}]);setTitle("");setAmount("");setDue("");setPaid("0");setParty("");setShowForm(false);};
 const list=tab==="obligations"?obligations:tab==="owed"?owed:receivable;
 const tabs=[["obligations","الالتزامات","📌",obligations.length],["owed","ديون عليّ","💸",owed.length],["receivable","ديون لي","💚",receivable.length]];
 return <div className="fin-page"><div className="fin-hero"><div><small>MY MONEY SPACE</small><h1>التزاماتك المالية بوضوح 🌿</h1><p>تابعي مستحقاتك ومواعيدك المالية بهدوء، وخلي كل شيء تحت السيطرة.</p></div><div className="fin-hero-art">💳<span>✧</span></div></div>
 <div className="fin-overview"><article className="fin-ob"><span>📌</span><small>إجمالي الالتزامات</small><b>{totalOb.toLocaleString("ar-SA")} <i>ر.س</i></b></article><article className="fin-debt"><span>💸</span><small>ديون متبقية عليكِ</small><b>{totalOwed.toLocaleString("ar-SA")} <i>ر.س</i></b></article><article className="fin-credit"><span>💚</span><small>مبالغ مستحقة لكِ</small><b>{totalRec.toLocaleString("ar-SA")} <i>ر.س</i></b></article></div>
 <div className="fin-content-head"><div><small>ملفك المالي</small><h2>السجلات والمتابعة</h2></div><button className="fin-add-btn" onClick={()=>setShowForm(v=>!v)}><Plus size={17}/> إضافة سجل</button></div>
 <section className="designed-panel fin-record-panel"><div className="fin-tabs">{tabs.map(([id,label,icon,count])=><button key={id} className={tab===id?"active":""} onClick={()=>{setTab(id);setShowForm(false)}}><span>{icon}</span>{label}<b>{count}</b></button>)}</div>
 {showForm&&<form className="designed-form fin-form" onSubmit={add}><div className="designed-panel-head"><div><small>سجّلي التفاصيل</small><h2>{tab==="obligations"?"التزام جديد":tab==="owed"?"دين عليكِ":"مبلغ مستحق لكِ"}</h2></div><button type="button" className="round-close" onClick={()=>setShowForm(false)}>×</button></div><label>{tab==="obligations"?"اسم الالتزام":"اسم الدين / الجهة"}<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً: فاتورة الإنترنت" required/></label><div className="form-pair"><label>المبلغ (ر.س)<input type="number" min="0" value={amount} onChange={e=>setAmount(e.target.value)} required/></label><label>تاريخ الاستحقاق<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label></div>{tab==="obligations"?<label>الدورية<select value={frequency} onChange={e=>setFrequency(e.target.value)}>{["مرة واحدة","شهري","سنوي"].map(x=><option key={x}>{x}</option>)}</select></label>:<><label>الطرف الآخر<input value={party} onChange={e=>setParty(e.target.value)} placeholder="اسم الشخص أو الجهة"/></label><label>{tab==="owed"?"المبلغ المسدد":"المبلغ المستلم"}<input type="number" min="0" value={paid} onChange={e=>setPaid(e.target.value)}/></label></>}<button className="primary"><Plus size={16}/> حفظ السجل</button></form>}
 <div className="fin-record-list">{list.map(item=>{const debt=tab!=="obligations",total=debt?Number(item.total||0):Number(item.amount||0),paidValue=debt?Number(item.paid||0):item.status==="مسدد"?total:0,remaining=Math.max(0,total-paidValue),pct=total?Math.min(100,Math.round(paidValue/total*100)):0;return <article className="fin-record" key={item.id}><div className="fin-record-icon">{tab==="obligations"?"📌":tab==="owed"?"💸":"💚"}</div><div className="fin-record-main"><div className="fin-record-title"><b>{item.title}</b><small>{debt?(item.party||"بدون تحديد الطرف"):item.frequency||"مرة واحدة"}</small></div><div className="fin-progress"><i style={{width:`${pct}%`}}/></div><small className="fin-record-meta">{item.due||item.date||"دون تاريخ"} · {debt?`المتبقي ${remaining.toLocaleString("ar-SA")} ر.س`:item.status||"غير مسدد"}</small></div><div className="fin-record-amount"><b>{total.toLocaleString("ar-SA")} ر.س</b><small>{debt?`مدفوع ${paidValue.toLocaleString("ar-SA")}`:"المبلغ"}</small></div><button className="buy-delete" onClick={()=>tab==="obligations"?onObligations(obligations.filter(x=>x.id!==item.id)):onDebts(debts.filter(x=>x.id!==item.id))}>×</button></article>})}</div>{!list.length&&<div className="fin-empty"><span>🌱</span><h3>كل شيء هادئ هنا</h3><p>ما عندك سجلات في هذا القسم حاليًا.</p><button className="fin-add-btn" onClick={()=>setShowForm(true)}><Plus size={15}/> أضيفي أول سجل</button></div>}</section>
 </div>;
}
function PlusPage(){return <div className="plus-page"><div className="plus-crown"><Crown/></div><span className="eyebrow">مساحة أوسع لأحلامك</span><h1>بلانر Plus</h1><p>مزايا إضافية تساعدك تخططين بتفاصيل أكثر.</p><div className="plus-features"><span>✦ قوالب تخطيط إضافية</span><span>✦ تقارير تقدم شهرية</span><span>✦ تصدير وتنزيل صفحاتك</span><span>✦ تخصيص الألوان والثيمات</span></div><button className="primary" disabled>قريبًا — الاشتراكات قيد التجهيز</button></div>}
createRoot(document.getElementById("root")).render(<App/>);
function VisionBoard({user}) {
  const [items,setItems]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[editing,setEditing]=useState(null),[caption,setCaption]=useState('');
  const input=React.useRef(null), board=React.useRef(null), drag=React.useRef(null);
  const [positions,setPositions]=useState({}),[moving,setMoving]=useState(null);
  useEffect(()=>{if(!user?.uid)return;return onSnapshot(collection(db,'users',user.uid,'visionBoard'),snap=>setItems(snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0))),()=>setError('تعذر تحميل اللوحة، حاولي مرة ثانية.'));},[user?.uid]);
  const compress=file=>new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{try{const ratio=Math.min(1,1200/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/jpeg',.78);if(data.length>850000)throw Error('الصورة كبيرة جدًا بعد الضغط');resolve(data);}catch(e){reject(e);}finally{URL.revokeObjectURL(url);}};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('تعذر قراءة الصورة'));};img.src=url;});
  const upload=async e=>{const files=Array.from(e.target.files||[]);e.target.value='';if(!files.length)return;if(items.length+files.length>24){setError('الحد الأقصى 24 صورة في اللوحة.');return;}setBusy(true);setError('');for(const file of files){try{if(!file.type.startsWith('image/'))throw Error('اختاري ملف صورة.');const image=await compress(file);await addDoc(collection(db,'users',user.uid,'visionBoard'),{image,caption:'',createdAt:Date.now()});}catch(err){setError('تعذر حفظ إحدى الصور. تأكدي من اتصالك أو اختاري صورة أصغر.');}}setBusy(false);};
  const saveShape=async(id,shape)=>{setItems(old=>old.map(x=>x.id===id?{...x,shape}:x));try{await updateDoc(doc(db,'users',user.uid,'visionBoard',id),{shape});}catch{setError('تعذر حفظ مقاس الصورة.');}};
  const saveCaption=async()=>{try{await updateDoc(doc(db,'users',user.uid,'visionBoard',editing.id),{caption:caption.trim().slice(0,100)});setEditing(null);}catch{setError('تعذر حفظ الوصف.');}};
  const moveStart=(e,item,i)=>{if(e.button!==0)return;const el=board.current,r=el.getBoundingClientRect(),p=positions[item.id]||item.position||defaultPos(i,Math.max(2,Math.ceil(items.length/2)));e.currentTarget.setPointerCapture(e.pointerId);drag.current={id:item.id,x:e.clientX,y:e.clientY,p,r};setMoving(item.id);};
  const move=(e)=>{const d=drag.current;if(!d)return;const p={x:Math.max(0,Math.min(78,d.p.x+(e.clientX-d.x)/d.r.width*100)),y:Math.max(0,d.p.y+(e.clientY-d.y)/d.r.height*100)};setPositions(old=>({...old,[d.id]:p}));};
  const moveEnd=async()=>{const d=drag.current;if(!d)return;drag.current=null;setMoving(null);const p=positions[d.id];if(p)try{await updateDoc(doc(db,'users',user.uid,'visionBoard',d.id),{position:p});}catch{setError('تعذر حفظ مكان الصورة.');}};
  const remove=async id=>{if(!window.confirm('تحذفين الصورة من لوحة أحلامك؟'))return;try{await deleteDoc(doc(db,'users',user.uid,'visionBoard',id));}catch{setError('تعذر حذف الصورة.');}};
  const rows=Math.max(2,Math.ceil(items.length/2));
  return <section className="vision-board"><header><div><small>2027 · THE LIFE I WANT</small><h2>لوحة أحلامي ✨</h2><p>رتّبي أحلامك بطريقتك.</p></div><button type="button" className="primary" disabled={busy||items.length>=24} onClick={()=>input.current?.click()}><Plus size={18}/>{busy?'جارٍ رفع الصور…':'أضيفي صور أحلامك'}</button><input ref={input} type="file" accept="image/*" multiple hidden onChange={upload}/></header>{error&&<p role="alert" className="vision-error">{error}</p>}<div ref={board} className="vision-collage" style={{'--board-rows':rows}}>{items.length?items.map((item,i)=>{const p=positions[item.id]||item.position||defaultPos(i,Math.max(2,Math.ceil(items.length/2)));return <article className={'vision-photo vision-photo-'+i%6+(moving===item.id?' moving':'')} key={item.id} style={{left:p.x+'%',top:p.y+'%','--tilt':([-4,3,2,-3,4,-2][i%6])+'deg'}}><img className={'vision-image shape-'+(item.shape||'landscape')} src={item.image} alt={item.caption||'صورة من لوحة الأحلام'} draggable={false}/><label className="vision-shape-picker"><span>المقاس</span><select aria-label="اختاري شكل الصورة" value={item.shape||'landscape'} onChange={e=>saveShape(item.id,e.target.value)}><option value="landscape">مستطيل</option><option value="portrait">طولي</option><option value="square">مربع</option><option value="original">الأصلية</option></select></label><button type="button" className="vision-drag" aria-label="اسحبي لتحريك الصورة" title="اسحبي لتحريك الصورة" onPointerDown={e=>moveStart(e,item,i)} onPointerMove={move} onPointerUp={moveEnd} onPointerCancel={moveEnd}>⠿</button><button type="button" className="vision-delete" aria-label="حذف الصورة" onClick={()=>remove(item.id)}><Trash2 size={15}/></button>{editing?.id===item.id?<div className="vision-caption-edit"><input aria-label="وصف الصورة" maxLength={100} value={caption} onChange={e=>setCaption(e.target.value)} placeholder="حلمي..."/><button type="button" onClick={saveCaption}>حفظ</button><button type="button" onClick={()=>setEditing(null)}>إلغاء</button></div>:<button type="button" className="vision-caption" onClick={()=>{setEditing(item);setCaption(item.caption||'');}}>{item.caption||'+'}</button>}</article>;}):<button type="button" className="vision-empty" onClick={()=>input.current?.click()}><span>✦</span><strong>هنا تبدأ أحلامك</strong><small>أضيفي صورًا ورتّبيها مثل لوحة حقيقية</small></button>}</div><footer>اسحبي علامة ⠿ لترتيب الصور · {items.length}/24 صورة</footer></section>;
}
function defaultPos(i,rows){const offsets=[0,3,5,1,-2,4];return {x:(i%2)*48+4+(i%3===2?3:0),y:(4+Math.floor(i/2)*88+offsets[i%6])/rows};}
