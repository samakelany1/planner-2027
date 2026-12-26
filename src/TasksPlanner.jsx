import React, { useState } from 'react';
import './tasks-planner.css';

export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parseDate = key => new Date(`${key}T12:00:00`);
const weekKey = key => { const d=parseDate(key); d.setDate(d.getDate()-d.getDay()); return dateKey(d); };
export const periodKey = (type, date) => type==='daily'?date:type==='weekly'?weekKey(date):date.slice(0,7);
const nextPeriod = (type, key, step) => { const d=parseDate(type==='monthly'?`${key}-01`:key); if(type==='monthly') d.setMonth(d.getMonth()+step); else d.setDate(d.getDate()+step*(type==='weekly'?7:1)); return periodKey(type,dateKey(d)); };
export const taskPeriod = t => t.period || 'daily';
export const taskInPeriod = (t,type,key) => taskPeriod(t)===type && (!t.date || (t.repeat ? periodKey(type,t.date)<=key : periodKey(type,t.date)===key));
export const taskDone = (t,key) => t.repeat ? Boolean(t.donePeriods?.[key]) : Boolean(t.done);
export const taskDoneDate = (t,key) => t.repeat ? t.donePeriods?.[key] : t.completedAt;
export const togglePlannerTask = (t,key) => { const now=new Date().toISOString(); if(t.repeat){const donePeriods={...(t.donePeriods||{})}; if(donePeriods[key]) delete donePeriods[key]; else donePeriods[key]=now; return {...t,donePeriods};} return {...t,done:!t.done,completedAt:t.done?null:now}; };
const types=[['daily','يومية','☀️'],['weekly','أسبوعية','🗓️'],['monthly','شهرية','🌙']];
const priorities={high:'عالية',medium:'متوسطة',low:'بسيطة'};
const formatDate = key => key ? parseDate(key).toLocaleDateString('ar-SA',{day:'numeric',month:'short'}) : 'بدون تاريخ';
const periodLabel=(type,key)=>type==='daily'?parseDate(key).toLocaleDateString('ar-SA',{weekday:'long',day:'numeric',month:'long'}):type==='weekly'?`${formatDate(key)} — ${formatDate(dateKey(new Date(parseDate(key).getTime()+6*86400000)))}`:parseDate(`${key}-01`).toLocaleDateString('ar-SA',{month:'long',year:'numeric'});
export default function TasksPlanner({tasks,setTasks,selectedDate,setSelectedDate}) {
 const [type,setType]=useState('daily'),[period,setPeriod]=useState(null),[archive,setArchive]=useState(false),[editing,setEditing]=useState(null),[form,setForm]=useState(null);
 const key=period||periodKey(type,selectedDate||dateKey());
 const visible=tasks.filter(t=>taskInPeriod(t,type,key));
 const done=visible.filter(t=>taskDone(t,key)).length;
 const records=tasks.flatMap(t=>t.repeat?Object.entries(t.donePeriods||{}).map(([p,d])=>({...t,archiveDate:d,archivePeriod:p})):t.done?[{...t,archiveDate:t.completedAt||'',archivePeriod:periodKey(taskPeriod(t),t.date||dateKey())}]:[]).sort((a,b)=>b.archiveDate.localeCompare(a.archiveDate));
 const open=(t=null)=>{setEditing(t?.id??null);setForm(t?{text:t.text,priority:t.priority||'medium',date:t.date||'',repeat:!!t.repeat}:{text:'',priority:'medium',date:type==='daily'?key:type==='weekly'?key:`${key}-01`,repeat:false});};
 const save=e=>{e.preventDefault();if(!form.text.trim())return;setTasks(old=>editing!==null?old.map(t=>t.id===editing?{...t,...form,text:form.text.trim(),done:!!t.done,completedAt:t.completedAt||null}:t):[...old,{...form,text:form.text.trim(),id:Date.now(),period:type,done:false,createdAt:new Date().toISOString()}]);setForm(null);};
 const remove=t=>{if(window.confirm('تحذفين هالمهمة؟'))setTasks(old=>old.filter(x=>x.id!==t.id));};
 const toggle=t=>setTasks(old=>old.map(x=>x.id===t.id?togglePlannerTask(x,key):x));
 return <div className="tp" dir="rtl">
  <div className="tp-head"><div><small>خطوة بخطوة ✨</small><h1>مهامك</h1><p>رتبي يومك، وخلي لكل إنجاز مساحته.</p></div><button className="tp-primary" onClick={()=>{setArchive(false);open();}}>＋ إضافة مهمة</button></div>
  <div className="tp-tabs">{types.map(([id,label,emoji])=><button key={id} className={!archive&&type===id?'active':''} onClick={()=>{setType(id);setPeriod(null);setSelectedDate(null);setArchive(false);}}><span>{emoji}</span> {label}</button>)}<button className={archive?'active':''} onClick={()=>setArchive(true)}>🗂️ الأرشيف</button></div>
  {!archive?<><div className="tp-summary"><div><small>إنجازك في الفترة</small><strong>{done} من {visible.length}</strong><div className="tp-progress"><i style={{width:`${visible.length?done/visible.length*100:0}%`}}/></div></div><div className="tp-period"><button aria-label="الفترة السابقة" onClick={()=>setPeriod(nextPeriod(type,key,-1))}>›</button><span>{periodLabel(type,key)}</span><button aria-label="الفترة التالية" onClick={()=>setPeriod(nextPeriod(type,key,1))}>‹</button><button className="tp-today" onClick={()=>{setPeriod(null);setSelectedDate(dateKey());}}>اليوم</button></div></div>
  <div className="tp-grid">{visible.map(t=><article key={t.id} className={`tp-task ${taskDone(t,key)?'complete':''}`}><div className="tp-task-top"><span className={`tp-priority ${t.priority||'medium'}`}>{priorities[t.priority||'medium']}</span><div><button aria-label="تعديل المهمة" onClick={()=>open(t)}>✎</button><button aria-label="حذف المهمة" onClick={()=>remove(t)}>×</button></div></div><h3>{t.text}</h3><div className="tp-task-bottom"><small>◷ {formatDate(t.date)} {t.repeat?' · ↻ متكررة':''}</small><button className="tp-check" aria-label="تحديد الإنجاز" onClick={()=>toggle(t)}>{taskDone(t,key)?'✓':''}</button></div></article>)}{!visible.length&&<div className="tp-empty">🌷<p>ما عندك مهام في هالفترة.</p><button onClick={()=>open()}>أضيفي أول مهمة</button></div>}</div></>:<div className="tp-archive"><h2>إنجازاتك السابقة ♡</h2>{records.map((t,i)=><div key={`${t.id}-${i}`}><span>✓ {t.text}</span><small>{types.find(x=>x[0]===taskPeriod(t))?.[1]} · {t.archiveDate?formatDate(dateKey(new Date(t.archiveDate))):t.archivePeriod}</small></div>)}{!records.length&&<div className="tp-empty">لما تنجزين مهمة، بتظهر هنا 🌸</div>}</div>}
  {form&&<div className="tp-overlay" onClick={()=>setForm(null)}><form className="tp-modal" onSubmit={save} onClick={e=>e.stopPropagation()}><h2>{editing!==null?'تعديل المهمة':'مهمة جديدة ✨'}</h2><label>اسم المهمة<input required value={form.text} onChange={e=>setForm({...form,text:e.target.value})} placeholder="وش حابة تنجزين؟"/></label><label>الأولوية<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{Object.entries(priorities).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>تاريخ المهمة<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label>{editing===null&&<label className="tp-repeat"><input type="checkbox" checked={form.repeat} onChange={e=>setForm({...form,repeat:e.target.checked})}/> تكرار {type==='daily'?'يومي':type==='weekly'?'أسبوعي':'شهري'}</label>}<div><button type="button" onClick={()=>setForm(null)}>إلغاء</button><button className="tp-primary" type="submit">حفظ المهمة</button></div></form></div>}
 </div>;
}
