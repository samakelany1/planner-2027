import React, {useEffect, useRef, useState} from 'react';
import './journey.css';

export const mergeJourney = (a = {}, b = {}) => {
  const result = {...a};
  Object.entries(b).forEach(([day, rewards]) => {
    result[day] = {...(result[day] || {}), ...rewards};
  });
  return result;
};
export const journeyPoints = ledger => Object.values(ledger || {}).reduce((sum, day) => sum + Object.values(day || {}).reduce((n, value) => n + (Number(value) || 0), 0), 0);
const segments = [
  [[35,225],[130,225],[75,160],[175,160]],
  [[175,160],[275,160],[280,95],[330,95]],
  [[330,95],[380,95],[370,40],[405,40]],
];
function pointAt(t) {
  const scaled = Math.min(t, 1) * segments.length;
  const index = Math.min(segments.length - 1, Math.floor(scaled));
  const u = scaled - index, v = 1-u;
  const p = segments[index];
  return [0,1].map(i => v*v*v*p[0][i]+3*v*v*u*p[1][i]+3*v*u*u*p[2][i]+u*u*u*p[3][i]);
}
const path = 'M35 225 C130 225 75 160 175 160 S280 95 330 95 S370 40 405 40';
const stages = ['البداية','خطوات أولى','نمو','ثقة','استمرار','إصرار','توازن','إنجاز','تطور','تميّز','قرب الوصول','خطوات أخيرة','الوصول'];

const destinations = [
 ['tasks','📋','مهامي'],['calendar','📅','التقويم'],['goals','🎯','أهدافي'],['habits','💗','عاداتي'],
 ['worship','✨','عباداتي'],['cycle','🌷','الدورة الشهرية'],['reminders','☁️','تذكيراتي'],['budget','💰','ميزانيتي'],
 ['journal','📔','يومياتي'],['achievements','🏆','إنجازاتي'],['purchases','🛍️','مشترياتي'],['finance','💳','التزاماتي']
];
function previousDay(day) {
  const d = new Date(day + 'T12:00:00');
  d.setDate(d.getDate()-1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function journeyStreak(journey, day) {
  let cursor=day, count=0;
  const done=d=>Object.prototype.hasOwnProperty.call(journey[d] || {},'day_complete');
  if (!done(cursor)) cursor=previousDay(cursor);
  while(done(cursor)){count++;cursor=previousDay(cursor);}
  return count;
}
export default function Journey({points=0,todayPoints=0,onNavigate,journey={},day,dayComplete=false,displayName="سما"}) {
  const saudiHour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Riyadh", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  const isMorning = saudiHour >= 4 && saudiHour < 17;
  const section=useRef(null);
  const [scroll,setScroll]=useState(0);
  useEffect(()=>{
    let frame;
    const update=()=>{if(!section.current)return;const r=section.current.getBoundingClientRect();const d=Math.max(1,r.height-section.current.firstElementChild.offsetHeight);const v=Math.max(0,Math.min(1,-r.top/d));setScroll(old=>Math.abs(old-v)>.004?v:old);};
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
    update();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
    return()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);cancelAnimationFrame(frame);};
  },[]);
  const rewards=journey[day] || {};
  const complete=Boolean(dayComplete);
  const taskCount=Object.keys(rewards).filter(k=>k.startsWith('task_')).length;
  const habitCount=Object.keys(rewards).filter(k=>k.startsWith('habit_')).length;
  const goalCount=Object.keys(rewards).filter(k=>k.startsWith('goal_')||k.startsWith('achievement_')).length;
  const achievementCount=Object.keys(rewards).filter(k=>k.startsWith('achievement_')).length;
  const percent=complete?100:Math.min(94, 5 + taskCount*13 + habitCount*8 + goalCount*6 + achievementCount*10);
  const growth=percent/100;
  const streak=day?journeyStreak(journey,day):0;
  const treeTypes=[
    {name:'الكرز',leaf:'#83b77b',fruit:'#d85f86',flower:'#f6c8d9'},
    {name:'الخوخ',leaf:'#9bc58a',fruit:'#f2a66f',flower:'#f6c6b0'},
    {name:'الليمون',leaf:'#a9c96e',fruit:'#e6d75e',flower:'#fff0a8'},
    {name:'الماغنوليا',leaf:'#9dbd9a',fruit:'#e7a9c7',flower:'#f4d5e5'},
    {name:'الزيتون',leaf:'#879d62',fruit:'#a9b66b',flower:'#e9dfb2'},
    {name:'اللوز',leaf:'#8fbd9c',fruit:'#dca8bd',flower:'#fff0f3'}
  ];
  const gardenDays=[...new Set([...Object.keys(journey||{}),day].filter(Boolean))].sort();
  const getTree=(date,index)=>{
    const r=journey[date]||{};
    const done=date===day?Boolean(dayComplete):Object.prototype.hasOwnProperty.call(r,'day_complete');
    const tc=Object.keys(r).filter(k=>k.startsWith('task_')).length;
    const hc=Object.keys(r).filter(k=>k.startsWith('habit_')).length;
    const gc=Object.keys(r).filter(k=>k.startsWith('goal_')||k.startsWith('achievement_')).length;
    const ac=Object.keys(r).filter(k=>k.startsWith('achievement_')).length;
    const pct=done?100:Math.min(94,5+tc*13+hc*8+gc*6+ac*10);
    const ti=[...String(date)].reduce((n,ch)=>n+ch.charCodeAt(0),0)%treeTypes.length;
    return {date,percent:pct,tree:treeTypes[ti],typeIndex:ti,current:date===day,complete:done,index};
  };
  const gardenTrees=gardenDays.map(getTree);
  const todayTree=gardenTrees.find(item=>item.current)?.tree || treeTypes[0];
  return <section ref={section} className="journey-experience" style={{'--journey-scroll':scroll}} dir="rtl" aria-label="حديقتي في 2027">
  <div className="journey-stage">
  <div className="journey-world">
  <div className="journey-card">
    <div className="journey-heading"><div><small>حديقتي اليومية 🌷</small><h2>{(isMorning?`صباح الخير يا ${displayName} ☀️`:`مساء الخير يا ${displayName} 🌙`)}</h2><p>{isMorning?'يوم جديد، وفرصة جديدة تزهر فيها أحلامك.':'مساء هادئ يا جميلة، كل خطوة اليوم تستحق التقدير.'}</p><strong className="journey-streak">🔥 ستريك {streak.toLocaleString('ar-SA')} {streak===1?'يوم':'أيام'}</strong></div><div className="journey-today"><b>+{todayPoints}</b><span>نقاط اليوم</span></div></div>
    <div className="garden-scene" aria-label="حديقتك وأشجار إنجازاتك">
      <div className="garden-sun"></div><div className="garden-cloud cloud-one"></div><div className="garden-cloud cloud-two"></div>
      
      <div className="garden-hills"></div>
      <div className="garden-grove">
        {gardenTrees.map(item=><div key={item.date} className={`garden-plot ${item.current?'plot-today':''} ${item.complete?'plot-complete':''}`}>
          <div className="garden-tree" style={{'--growth':item.percent/100,'--leaf':item.tree.leaf,'--fruit':item.tree.fruit,'--flower':item.tree.flower}}>
            <div className="tree-trunk"></div>
            {item.percent>8&&<div className="tree-crown crown-one"></div>}
            {item.percent>28&&<><div className="tree-crown crown-two"></div><div className="tree-crown crown-three"></div></>}
            {item.percent>52&&<><div className="tree-crown crown-four"></div><div className="tree-crown crown-five"></div></>}
            {item.percent>72&&<><div className="tree-crown crown-six"></div><div className="tree-crown crown-seven"></div></>}
            {item.percent>82&&Array.from({length:5},(_,i)=><span key={i} className={`tree-fruit fruit-${i}`}></span>)}
            {item.complete&&<div className="tree-sparkles">✦</div>}
          </div>
          {item.percent<=8&&<span className="plot-seed">●</span>}
          <span className="plot-date">{item.date===day?'اليوم':item.date.slice(5)}</span>
          <span className="plot-name">{item.tree.name}</span>
        </div>)}
      </div>
      <div className="garden-ground"></div>
      <div className="garden-welcome">{gardenTrees.length===1?'أول بذرة في حديقتك 🌱':`${gardenTrees.length} شجرة تنمو في حديقتك 🌳`}</div>
    </div>
    <div className="journey-progress"><div><b>نمو شجرة اليوم</b><span>{percent}%</span></div><div className="journey-bar" role="progressbar" aria-label="نمو شجرة اليوم" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}><i style={{width:`${percent}%`}}/></div><div><span>{todayPoints.toLocaleString('ar-SA')} نقطة اليوم</span><span>{complete?'اكتملت الشجرة 🌳':`شجرة ${todayTree.name}`}</span></div></div>
    </div>
    <div className="journey-destinations" style={{opacity:Math.max(0,(scroll-.32)/.48),transform:`translateY(${(1-Math.min(1,Math.max(0,(scroll-.32)/.48)))*45}px)`,pointerEvents:scroll>.48?'auto':'none'}} aria-hidden={scroll<.48}>
      <h2>حديقتك، عالمك الجميل 🌷</h2><p>كل يوم نزرع بداية جديدة، وكل إنجاز يترك أثره</p>
      <div className="journey-links">{destinations.map(([key,emoji,label],i)=><button key={key} tabIndex={scroll>.48?0:-1} onClick={()=>onNavigate?.(key)} style={{transitionDelay:`${i*25}ms`}}><span>{emoji}</span><b>{label}</b></button>)}</div>
    </div>
    <div className="journey-scroll-hint" style={{opacity:Math.max(0,1-scroll*4)}}>اسحبي للأسفل لاستكشاف مساحتك ↓</div>
  </div>
  
  </div>
  </section>;
}
