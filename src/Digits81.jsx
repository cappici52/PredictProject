import React,{useState} from 'react';
import {digitOrder81} from './diagnostics81.mjs';
import './digits81.css';

const names={v67:'V6.7 · แชมป์รายหลัก',champion80:'V8.0 · แชมป์สม่ำเสมอ',v80:'V8.0 · Champion Fusion',
  v74:'V7.4 · ปรับน้ำหนัก',stack78:'V7.8 · ผสมหลายโมเดล'};
const versions={v67:67,champion80:80,v80:80,v74:74,stack78:78};
const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const pct=x=>(x*100).toFixed(1)+'%';
const sum=a=>a.reduce((s,x)=>s+x,0);
const average=(histogram,n)=>(sum(histogram.map((count,i)=>i*count))/n).toFixed(2);

export default function Digits81({data,dateLabel}){
  const [id,choose]=useState('v67'),[metric,setMetric]=useState('one'),[pos,focus]=useState(0);
  const latest=data.draws.at(-1);
  const record=data.records.find(r=>r.after===latest.date);
  const report=record?.first81;
  if(report?.policy!=='V8.1-01'||report.to!==latest.date)return <p role="status">V8.1 · {data.syncing?'กำลังประเมินทีละงวด':'รอข้อมูลโมเดลจากการซิงก์ GLO'}</p>;
  const models=Object.keys(names).map(k=>report.models.find(m=>m.id===k));
  const selected=models.find(m=>m.id===id);
  const {digits,n}=selected;
  const current=record['first'+versions[id]]?.models[id]?.groups;
  const top3=metric==='three',base=top3 ? .3 : .1;
  const values=digits.map(d=>d[metric]/n);
  const ceiling=Math.max(base,...models.flatMap(m=>m.digits.map(d=>d[metric]/n)))*1.15;
  const d=digits[pos],bad=d.worst;
  const maxHits=places.map((_,p)=>Math.max(...models.map(m=>m.digits[p][metric])));
  return <section className="next73 digits81">
    <div className="n73-head"><div><h2>ความแม่นยำรายหลัก</h2>
      ย้อนหลัง {n} งวด · {dateLabel(report.from)} – {dateLabel(report.to)}</div><b>V8.1 / 5 สูตร</b></div>
    <div className="bar78">
      <label>สูตร <select value={id} onChange={e=>choose(e.target.value)}>{models.map(m=><option key={m.id} value={m.id}>{names[m.id]}</option>)}</select></label>
      <div><button aria-pressed={!top3} onClick={()=>setMetric('one')}>Top 1</button><button aria-pressed={top3} onClick={()=>setMetric('three')}>Top 3</button></div>
    </div>
    <div className="legend81"><strong>ถูก {sum(digits.map(x=>x[metric]))} / {(6*n).toLocaleString('en-US')} ตำแหน่ง · {pct(sum(values)/6)}</strong>
      <span>เส้นประ = ฐานสุ่ม {top3?30:10}%</span></div>
    <div className="plot81">
      {values.map((v,i)=><button key={i} aria-pressed={pos===i} onClick={()=>focus(i)}>
        <b>{pct(v)}</b><span><i style={{height:pct(v/ceiling)}}/><em style={{bottom:pct(base/ceiling)}}/></span>
        {places[i]}<small>{digits[i][metric]} ครั้ง</small>
      </button>)}
    </div>
    <p>แตะแท่งเพื่อดูรายละเอียด · {top3?'นับเมื่อเลขจริงอยู่ในสามอันดับแรกของหลักนั้น':'นับเมื่อเลขอันดับหนึ่งตรงตำแหน่ง'} หากน้ำหนักเสมอเรียงเลขน้อยก่อน</p>
    <div className="n73-info joint-result" aria-live="polite">
      <strong>หลัก{places[pos]}</strong>{current&&<> · สามอันดับงวดถัดไป <b>{digitOrder81(current[pos]).slice(0,3).join(' · ')}</b></>}
      <div>ถูกอันดับแรก {d.one} งวด · อยู่ลำดับ 2–3 อีก {d.three-d.one} งวด · หลุด Top 3 จำนวน {n-d.three} งวด ในนี้อยู่สามอันดับท้าย {d.tail} งวด</div>
      <div>น้ำหนักเฉลี่ยที่ให้อันดับหนึ่ง {pct(d.confidence)} · ถูกจริง {pct(d.one/n)} · Log loss {d.loss.toFixed(4)} (ฐาน {Math.log(10).toFixed(4)} ยิ่งต่ำยิ่งดี)</div>
      {bad&&<div>งวดที่ให้น้ำหนักเลขจริงต่ำสุดในกลุ่มที่พลาด · {dateLabel(bad.date)} เลือก {bad.chosen} ({pct(bad.leaderWeight)}) ออก {bad.truth} ({pct(bad.weight)} อันดับ {bad.rank})</div>}
    </div>
    <h3>เทียบทั้งห้าสูตร · {top3?'Top 3':'Top 1'}</h3>
    <div className="n73-scroll"><table className="audit74"><thead><tr><th>สูตร</th>{places.map(p=><th key={p}>{p}</th>)}<th>เฉลี่ย</th></tr></thead>
      <tbody>{models.map(m=><tr key={m.id}><th><button onClick={()=>choose(m.id)} aria-pressed={m.id===id}>{names[m.id]}</button></th>
        {m.digits.map((x,p)=><td key={p} className={x[metric]===maxHits[p]?'win81':''}>{pct(x[metric]/n)}</td>)}
        <td>{pct(sum(m.digits.map(x=>x[metric]))/(n*6))}</td></tr>)}</tbody>
    </table></div>
    <p>สีเขียวคือค่าสูงสุดในคอลัมน์ รวมกรณีเสมอ ผลรายหลักไม่ได้บอกโอกาสถูกครบหกตัว</p>
    <h3>เลขอันดับหนึ่งซ้ำงวดก่อนมากแค่ไหน</h3>
    <p>เฉลี่ยตรงตำแหน่งเดิม {average(selected.overlap,n)} จาก 6 หลัก · ผลจริงซ้ำเฉลี่ย {average(selected.actualOverlap,n)} หลัก · ฐานสุ่ม 0.60 หลัก</p>
    <div className="n73-scroll"><table className="audit74"><thead><tr><th>หลัก</th><th>สูตรเลือกซ้ำ</th><th>ผลจริงซ้ำ</th><th>เลือกซ้ำแล้วถูก</th><th>เลือกต่างแล้วถูก</th></tr></thead>
      <tbody>{digits.map((x,i)=><tr key={i}><th>{places[i]}</th><td>{x.repeat} / {n}</td><td>{x.actualRepeat} / {n}</td>
        <td>{x.repeat?x.repeatHit+' / '+x.repeat:'—'}</td><td>{n>x.repeat?(x.one-x.repeatHit)+' / '+(n-x.repeat):'—'}</td></tr>)}</tbody>
    </table></div>
    <p>เทียบกับงวดก่อนหน้าที่มีในคลัง ความซ้ำเป็นข้อมูลเชิงสังเกต ยังสรุปไม่ได้ว่าเป็นสาเหตุของการทายผิด</p>
  </section>;
}
