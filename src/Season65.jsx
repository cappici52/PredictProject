import React,{useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {policy,contenders} from './recency65.mjs';

const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const mean=rows=>rows.reduce((s,r)=>s+r.mid,0)/rows.length;

export function Recency({report:r,id}) {
  const {chosen,half,halves}=r.recency;
  const active=id==='v65'?chosen:id;
  const stats=r.tracker.find(t=>t.id===id);
  return <>
    {id==='v65'&&<p>สูตรที่เลือกงวดนี้ · <b>{firstNames[chosen]}</b></p>}
    {active==='dynamic'&&<p>น้ำหนักข้อมูลลดลงครึ่งหนึ่งทุก {half} งวด</p>}
    {active==='byDigit'&&<p>ครึ่งชีวิตจากแสนถึงหน่วย · {halves.join(' / ')} งวด</p>}
    {stats&&<p>อันดับเฉลี่ยของเลขที่ออกจริง <b>{fmt(stats.average)}</b> จากล้านชุด · ติด Top 100 จำนวน {stats.counts[0]}/{stats.total} งวด
      {stats.bound!=null&&stats.bound>=.05?' · ยังไม่มีหลักฐานเพียงพอว่าดีกว่าฐานโอกาสเท่ากัน':''}</p>}
    {r.variants[id].hundred?.length>0&&<details className="comparison">
      <summary>ดู Top 100 · เรียงตามคะแนน {firstNames[id]}</summary>
      {Array.from({length:10},(_,i)=><div key={i}><b>อันดับ {10*i+1}–{10*i+10}</b>
        <div className="pick-line">{r.variants[id].hundred.slice(i*10,i*10+10).map(t=><span key={t.number}>{t.number}</span>)}</div></div>)}
    </details>}
  </>;
}

export function Championship({report:r}) {
  const [half,setHalf]=useState(r.recency.half);
  const split=Math.floor(r.total/2);
  const rows=r.tracker.map(t=>{
    const stats=r.results.find(x=>x.id===t.id);
    const sample=h=>h.map(x=>x.ranks[t.id]).filter(Boolean);
    return {...t,...stats,early:sample(r.history.slice(0,split)),late:sample(r.history.slice(split))};
  });
  const winner=rows.find(t=>t.issued===r.total);
  return <>
    <details className="comparison"><summary>ตารางแข่งสูตร · อันดับเฉลี่ยดีที่สุดในกลุ่มที่จัดอันดับครบทุกงวด {winner&&firstNames[winner.id]}</summary>
      <p>อันดับเฉลี่ยและ Log loss ยิ่งต่ำยิ่งดี · ฐานโอกาสเท่ากัน 500,000.5 และ 2.302585 ตามลำดับ
        แบ่ง {split} งวดแรกกับ {r.total-split} งวดหลังเพื่อดูความสม่ำเสมอ ทั้งสองช่วงเป็นข้อมูลย้อนหลัง</p>
      <div className="table-scroll"><table><thead><tr>{['สูตร','งวดที่จัดอันดับ','อันดับเฉลี่ย','ช่วงแรก','ช่วงหลัง','Log loss','Top 10','Top 100'].map(x=><th key={x}>{x}</th>)}</tr></thead>
        <tbody>{rows.map(t=><tr key={t.id}><th>{firstNames[t.id]}</th><td>{t.issued}</td><td>{fmt(t.average)}</td>
          {[t.early,t.late].map((a,i)=><td key={i}>{a.length?fmt(mean(a)):'—'}</td>)}
          <td>{t.loss.toFixed(6)}</td><td>{t.ten}</td><td>{t.counts[0]}</td></tr>)}</tbody></table></div>
    </details>
    <details className="comparison"><summary>ลองเปลี่ยนครึ่งชีวิต · 3–120 งวด</summary>
      <p>สูตรอัตโนมัติเลือก {r.recency.half} งวด · แยกรายหลักจากแสนถึงหน่วย {r.recency.halves.join(' / ')} งวด</p>
      <label className="year-picker">เทียบค่าข้างเคียง
        <select value={half} onChange={e=>setHalf(+e.target.value)}>{r.sensitivity.map(t=><option key={t.half} value={t.half}>{t.half} งวด</option>)}</select>
      </label>
      <p>Log loss ของค่าคงที่ตั้งแต่งวดที่ 31 · ตารางทดลองนี้ไม่มีผลต่อเลขที่บันทึกไว้</p>
      <div className="table-scroll"><table><thead><tr><th>ครึ่งชีวิต</th><th>Log loss</th><th>เลขนำ 6 หลัก</th></tr></thead>
        <tbody>{r.sensitivity.filter(t=>Math.abs(t.half-half)<=2).map(t=><tr key={t.half}><th>{t.half===half?'▶ ':''}{t.half}</th><td>{t.loss.toFixed(6)}</td><td>{t.digits}</td></tr>)}</tbody></table></div>
    </details>
  </>;
}

export function Live65({records,dateLabel}) {
  const rows=records.filter(r=>r.first65?.policy===policy);
  const settled=rows.filter(r=>r.evaluation65?.scores);
  return <>
    <h3>ผลทดสอบงวดใหม่ · {policy}</h3>
    <p>ตรวจแล้ว {settled.length} งวด · ใช้เฉพาะชุดที่บันทึกก่อนวันออกรางวัลตามเวลาไทยและมีผลจาก GLO</p>
    {settled.length>0&&<div className="table-scroll"><table><thead><tr><th>สูตร</th><th>งวด</th><th>อันดับเฉลี่ย</th><th>Top 10</th><th>Top 100</th></tr></thead>
      <tbody>{['v65',...contenders].map(id=>{
        const ranks=settled.map(r=>r.evaluation65.scores[id]).filter(Boolean);
        return <tr key={id}><th>{firstNames[id]}</th><td>{ranks.length}</td><td>{ranks.length?fmt(mean(ranks)):'—'}</td>
          {[10,100].map(n=><td key={n}>{ranks.filter(t=>t.rank<=n).length}</td>)}</tr>;
      })}</tbody></table></div>}
    {rows.map(({after,first65:v,evaluation65:e})=><details className="comparison" key={after}>
      <summary>ถัดจาก {dateLabel(after)} · {e?.excluded?'บันทึกช้า ไม่นับ':e?'ออก '+e.actual:'รอผล GLO'}</summary>
      <p>บันทึก {new Date(v.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})} · เลือก {firstNames[v.chosen]}</p>
      {Object.entries(v.models).map(([id,m])=><p key={id}>{firstNames[id]} · {m.top.join(' ')||'ไม่จัดอันดับ'} {e?.scores?.[id]&&' · อันดับจริง '+fmt(e.scores[id].rank)}</p>)}
    </details>)}
  </>;
}
