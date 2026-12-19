import React,{useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {experts,versions,shared68} from './ensemble68.mjs';

const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const names={score:'คะแนนสูงสุด',coverage:'กระจายจาก Top 100',all:'ครบ 0–9 ทุกหลัก'};
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const pct=n=>(100*n).toFixed(2)+'%';
const methods=Object.keys(names);

function Pairs({data:t}){
  const [index,setIndex]=useState(0);
  const pair=t.pairs[index];
  const [total,setTotal]=useState(t.sums.indexOf(Math.max(...t.sums)));
  return <details className="comparison"><summary>ความสัมพันธ์ 15 คู่และรูปแบบเลข · {t.total} งวด</summary>
    <label className="year-picker">ตำแหน่งแถวและคอลัมน์
      <select value={index} onChange={e=>setIndex(+e.target.value)}>{t.pairs.map(({a,b},i)=><option key={i} value={i}>{places[a]} × {places[b]}</option>)}</select>
    </label>
    <p>แต่ละช่องแสดงจำนวนครั้งจริง / จำนวนที่คาดหากสองหลักเป็นอิสระ คำนวณจากความถี่รายหลักในคลัง</p>
    <div className="table-scroll"><table><thead><tr><th>{places[pair.a]} ↓</th>{t.sums.slice(0,10).map((_,d)=><th key={d}>{d}</th>)}</tr></thead>
      <tbody>{t.sums.slice(0,10).map((_,a)=><tr key={a}><th>{a}</th>{pair.counts.slice(10*a,10*a+10).map((n,b)=><td key={b}>{n} / {pair.expected[10*a+b].toFixed(1)}</td>)}</tr>)}</tbody></table></div>
    <p>เลขเบิ้ลติดกัน {t.adjacent} งวด · เรียงขึ้นหรือลงทีละหนึ่งอย่างน้อย 3 ตำแหน่งติดกัน {t.run} งวด</p>
    <label className="year-picker">ผลรวม 6 หลัก<select value={total} onChange={e=>setTotal(+e.target.value)}>{t.sums.map((n,i)=><option key={i} value={i}>{i} · {n} งวด</option>)}</select></label>
    <p>ผลรวม {total} พบ {pct(t.sums[total]/t.total)} · สัดส่วนจำนวนเลขคี่ต่อเลขคู่</p>
    <div className="pick-line">{t.odd.map((n,i)=><span key={i}>{i} ต่อ {6-i} · {n} งวด</span>)}</div>
    <p>ใช้ดูข้อมูลย้อนหลังเท่านั้น ไม่มีการกรองเลขจากรูปแบบเหล่านี้</p>
  </details>;
}

export function Lab68({report:r,dateLabel}){
  const [method,setMethod]=useState('score');
  const {weights,lists,confidence,strategies,blocks,ablations,patterns}=r.lab68;
  return <section className="rank-lab">
    <h4>V6.8 · เปรียบเทียบการจัด 10 ชุด</h4>
    <div className="rank-controls">{methods.map(id=><button key={id} className="alternative-button" aria-pressed={method===id} onClick={()=>setMethod(id)}>{names[id]}</button>)}</div>
    <div className="pick-line">{lists[method].map(t=><span key={t.number}>{t.number}</span>)}</div>
    <p>ชุดด้านบนสุดของหน้าคงอันดับตามคะแนน ตารางนี้นับจำนวนคู่ตำแหน่งและเลขที่ต่างกันจาก 60 คู่ การกระจายไม่เพิ่มโอกาสถูกรางวัลเมื่อทุกเลขมีโอกาสเท่ากัน</p>
    <div className="table-scroll"><table><thead><tr><th>วิธี</th><th>ครอบคลุมเฉลี่ย</th><th>ตรงครบใน 10 ชุด</th></tr></thead>
      <tbody>{Object.entries(strategies).map(([id,t])=><tr key={id} className={method===id?'active-model':''}><th>{names[id]}</th><td>{fmt(t.coverage/t.n)} / 60</td><td>{t.ten}/{t.n}</td></tr>)}</tbody></table></div>
    <details className="comparison"><summary>น้ำหนักงวดถัดไปและความแม่นรายหลัก</summary>
      <p>เริ่มเท่ากันทุกสูตรที่พร้อมใช้ ปรับด้วย Log loss หลังเห็นเฉลยแต่ละงวด ลดน้ำหนักคะแนนสะสมเดิม 3% ต่องวด</p>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th>{places.map(name=><th key={name}>{name}</th>)}</tr></thead>
        <tbody>{experts.map(id=><tr key={id}><th>{firstNames[id]}</th>{weights.map((w,p)=><td key={p}>{w[id]==null?'—':pct(w[id])}</td>)}</tr>)}</tbody></table></div>
      <p>เปรียบเทียบน้ำหนักเฉลี่ยของเลขนำกับอัตราตรงจริงใน {r.total} งวด · ฐานเท่ากัน 10%</p>
      <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>น้ำหนักเฉลี่ย</th><th>ตรงจริง</th><th>จำนวนครั้ง</th></tr></thead>
        <tbody>{confidence.map((c,i)=><tr key={i}><th>{places[i]}</th><td>{pct(c.expected/c.n)}</td><td>{pct(c.hits/c.n)}</td><td>{c.hits}/{c.n}</td></tr>)}</tbody></table></div>
    </details>
    <Pairs data={patterns}/>
    <details className="comparison"><summary>ทดลองถอดทีละสูตร · อันดับเฉลี่ยและ Log loss ยิ่งต่ำยิ่งดี</summary>
      <p>เทียบเฉพาะงวดที่สูตรนั้นพร้อมใช้ แล้วกระจายน้ำหนักกลับให้สูตรที่เหลือตามสัดส่วน</p>
      <div className="table-scroll"><table><thead><tr><th>สูตรที่ถอด</th><th>งวด</th><th>อันดับเดิม</th><th>หลังถอด</th><th>Loss เดิม</th><th>หลังถอด</th><th>Top 10 หลังถอด</th></tr></thead>
        <tbody>{ablations.map(({id,full,without:w})=><tr key={id}><th>{firstNames[id]}</th>{w?<><td>{w.n}</td><td>{fmt(full.rank)}</td><td>{fmt(w.rank)}</td><td>{full.loss.toFixed(5)}</td><td>{w.loss.toFixed(5)}</td><td>{w.ten}</td></>:<td colSpan={6}>ไม่มีข้อมูล</td>}</tr>)}</tbody></table></div>
    </details>
    <details className="comparison"><summary>ทดสอบเดินหน้าทีละงวด · เปรียบเทียบ V6.5–V6.8</summary>
      <p>เริ่มจาก 60 งวดแรก ใช้เฉพาะข้อมูลก่อนงวดที่ทาย สรุปทุก 110 งวดโดยไม่เริ่มเรียนรู้ใหม่</p>
      <div className="table-scroll"><table><thead><tr><th>ช่วง</th><th>สูตร</th><th>งวด</th><th>อันดับเฉลี่ย</th><th>Log loss</th><th>Top 10</th></tr></thead>
        <tbody>{blocks.map(b=>versions.map(id=>{const t=b.models[id];return <tr key={b.from+id}><th>{dateLabel(b.from)} – {dateLabel(b.to)}</th><td>{firstNames[id]}</td><td>{t.n}</td><td>{fmt(t.rank)}</td><td>{t.loss.toFixed(5)}</td><td>{t.ten}</td></tr>;}))}</tbody></table></div>
    </details>
  </section>;
}

export function Live68({records,dateLabel}){
  const shared=shared68(records);
  return <>
    <h3>การแข่งขันล่วงหน้า V6.5–V6.8</h3>
    <p>ตรวจร่วมกันแล้ว {shared.length} งวด · ใช้เฉพาะชุดที่ทั้งสี่รุ่นบันทึกก่อนวันออกรางวัลและตรวจผล GLO เดียวกัน</p>
    {shared.length>0&&versions.map((id,i)=><p key={id}>{firstNames[id]} · อันดับเฉลี่ย {fmt(shared.reduce((s,a)=>s+a[i].mid,0)/shared.length)} · Top 10 {shared.filter(a=>a[i].rank<=10).length}/{shared.length}</p>)}
    {records.filter(r=>r.first68).map(({first68:f,evaluation68:e})=><details className="comparison" key={f.after}>
      <summary>V6.8 ถัดจาก {dateLabel(f.after)} · {e?.excluded?'บันทึกช้า ไม่นับ':e?'ออก '+e.actual+' · อันดับ '+(e.scores.v68?.rank??'—'):'รอผล GLO'}</summary>
      <p>บันทึก {new Date(f.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p>
      {methods.map(id=><p key={id}>{names[id]} · {f.lists[id].join(' ')} {e?.actual&&(f.lists[id].includes(e.actual)?' · ตรง':' · ไม่ตรง')}</p>)}
    </details>)}
  </>;
}
