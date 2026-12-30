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
export default function Journey({points=0,todayPoints=0,onNavigate,journey={},day}) {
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
  const complete=Object.prototype.hasOwnProperty.call(rewards,'day_complete');
  const taskCount=Object.keys(rewards).filter(k=>k.startsWith('task_')).length;
  const habitCount=Object.keys(rewards).filter(k=>k.startsWith('habit_')).length;
  const goalCount=Object.keys(rewards).filter(k=>k.startsWith('goal_')||k.startsWith('achievement_')).length;
  const capped=complete?1200:Math.min(1100,taskCount*180+habitCount*180+goalCount*120);
  const stage=Math.floor(capped/100);
  const [x,y]=pointAt(capped/1200);
  const percent=Math.round(capped/12);
  const next=Math.min((stage+1)*100,1200);
  const streak=day?journeyStreak(journey,day):0;
  return <section ref={section} className="journey-experience" style={{'--journey-scroll':scroll}} dir="rtl" aria-label="رحلتي في 2027">
  <div className="journey-stage">
  <div className="journey-world">
  <div className="journey-card">
    <div className="journey-heading"><div><small>رحلتي اليومية ✨</small><h2>كل خطوة تصنع فرقًا</h2><p>{complete?'وصلتِ لنهاية طريق اليوم! 🎉':'أنجزي مهامك وعاداتك اليومية لتصلي للنهاية'}</p><strong className="journey-streak">🔥 ستريك {streak.toLocaleString('ar-SA')} {streak===1?'يوم':'أيام'}</strong></div><div className="journey-today"><b>+{todayPoints}</b><span>نقاط اليوم</span></div></div>
    <svg className="journey-scene" viewBox="0 0 440 255" role="img" aria-label={`الشخصية تقدمت ${percent}% من الطريق`}>
      <defs><linearGradient id="journeySky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e7e1fa"/><stop offset="1" stopColor="#fff1e5"/></linearGradient><linearGradient id="journeyLand" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c9dfcf"/><stop offset="1" stopColor="#a9cbb5"/></linearGradient></defs>
      <rect width="440" height="255" rx="18" fill="url(#journeySky)"/>
      <circle cx="355" cy="45" r="25" fill="#ffe8a9"/>
      <g fill="#fff" opacity=".8" className="journey-clouds"><path d="M45 45q0-12 14-12 5-16 22-8 12-4 17 9 16 0 14 11Z"/><path d="M230 25q0-9 10-9 5-12 17-6 9-3 13 7 12 0 11 8Z"/></g><path d="M0 146 L75 68 L115 112 L180 37 L270 145 L340 62 L440 151 V255 H0Z" fill="#d5c9e9"/><path d="M0 166 Q100 119 200 158 T440 145 V255 H0Z" fill="url(#journeyLand)"/>
      <path d={path} fill="none" stroke="#f9f4e9" strokeWidth="18" strokeLinecap="round"/>
      <path d={path} fill="none" stroke="#b39ad9" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray={`${capped/12} 100`}/>
      {Array.from({length:13},(_,i)=>{const [px,py]=pointAt(i/12);return <circle key={i} cx={px} cy={py} r={i===12?7:4} fill={i<=stage?'#9677c5':'#fff'} stroke="#9677c5" strokeWidth="2"/>;})}
      {[ [18,188],[72,115],[143,206],[210,115],[245,190],[315,151],[382,119],[420,186] ].map(([fx,fy],i)=><g key={i} transform={`translate(${fx} ${fy})`}><path d="M0 5V-5" stroke="#69997b" strokeWidth="1.5"/><circle cy="-6" r="3.5" fill={i%2?'#f4b9d0':'#fff6f7'}/><circle cy="-6" r="1.2" fill="#e9a8b9"/></g>)}
      <g transform="translate(405 40)"><path d="M0 0V-29" stroke="#9274b9" strokeWidth="2"/><path d="M1 -29h18l-5 6 5 6H1Z" fill="#f4b8ce"/></g>
      <g transform={`translate(${x} ${y-5})`}><g className="journey-girl">
        <ellipse cy="5" rx="12" ry="4" fill="#789a82" opacity=".4"/>
        <path d="M-8 -26 Q-12 -43 0 -45 Q13 -44 9 -25 L8 -13 H-9Z" fill="#624b53"/>
        <circle cx="0" cy="-36" r="7" fill="#efbd9f"/>
        <path d="M-7 -39 Q-6 -47 1 -45 Q8 -44 8 -37 Q3 -39 0 -43 Q-3 -39 -7 -39" fill="#624b53"/>
        <circle cx="-2.5" cy="-36" r=".7" fill="#624b53"/><circle cx="3" cy="-36" r=".7" fill="#624b53"/><path d="M-1 -32 Q1 -30 3 -32" stroke="#a66c71" fill="none" strokeWidth=".7"/>
        <path d="M-6 -25 Q0 -29 6 -25 L8 -14 L-8 -14Z" fill="#a88bd1"/>
        <path d="M-7 -15 L-10 -5 H10 L7 -15Z" fill="#faf3fc"/>
        <path d="M-5 -5 L-7 2 M5 -5 L7 2" stroke="#624b53" strokeWidth="3" strokeLinecap="round"/>
        <path d="M-7 -24 L-12 -16 M7 -24 L12 -17" stroke="#efbd9f" strokeWidth="2" strokeLinecap="round"/>
        <path d="M-10 -23 Q-15 -29 -10 -34" fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="2 3"/>
      </g>
      </g>
      {stage===12&&<g fill="#f6b8d0"><path d="M380 25l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/><path d="M420 75l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>}
    </svg>
    <div className="journey-progress"><div><b>تقدم الرحلة</b><span>{percent}%</span></div><div className="journey-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}><i style={{width:`${percent}%`}}/></div><div><span>{todayPoints.toLocaleString('ar-SA')} نقطة اليوم</span><span>{complete?'اكتمل طريق اليوم':'تقدم اليوم'}</span></div></div>
    </div>
    <div className="journey-destinations" style={{opacity:Math.max(0,(scroll-.32)/.48),transform:`translateY(${(1-Math.min(1,Math.max(0,(scroll-.32)/.48)))*45}px)`,pointerEvents:scroll>.48?'auto':'none'}} aria-hidden={scroll<.48}>
      <h2>مساحتك، بطريقتك ✨</h2><p>كل شيء تحتاجينه لرحلتك في مكان واحد</p>
      <div className="journey-links">{destinations.map(([key,emoji,label],i)=><button key={key} tabIndex={scroll>.48?0:-1} onClick={()=>onNavigate?.(key)} style={{transitionDelay:`${i*25}ms`}}><span>{emoji}</span><b>{label}</b></button>)}</div>
    </div>
    <div className="journey-scroll-hint" style={{opacity:Math.max(0,1-scroll*4)}}>اسحبي للأسفل لاستكشاف مساحتك ↓</div>
  </div>
  
  </div>
  </section>;
}
