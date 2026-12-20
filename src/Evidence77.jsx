import React,{useState} from 'react';
import audit from '../data/audit77.json';
import {firstNames} from './first-prize.mjs';
import {evidence77,threshold77} from './evidence77.mjs';

const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const titles={chi:'ความถี่ 0–9',lag:'สหสัมพันธ์ย้อนหลัง',change:'จุดเปลี่ยน',fourier:'รอบซ้ำ',mi:'ความสัมพันธ์ข้ามหลัก'};
const names={chain:'หลักติดกัน',frequency:'ความถี่',repeat:'เลขซ้ำ',transition:'ข้ามงวด'};
const {discovery,check}=audit;
const all=[...discovery.rows,...check.rows];
const passed=all.filter(r=>r.adjusted<=.05).length;
const f=x=>x.toFixed(4);
function label(id){
  const [,name,skip]=id.match(/^([a-z]+)(\d*)$/);
  return names[name]?'V7.5 · '+names[name]+' เว้น '+(skip||1):firstNames[id];
}
function detail(r,dateLabel){
  if(r.kind==='lag')return r.lag+' งวด · '+f(r.signed);
  if(r.kind==='change')return dateLabel(r.date)+' · '+f(r.value);
  if(r.kind==='fourier')return (100/r.frequency).toFixed(2)+' งวด · '+f(r.value);
  return f(r.value);
}
const ratio=x=>Math.abs(x)>12?Math.exp(x).toExponential(2):Math.exp(x).toFixed(3);

export function Evidence77({records,dateLabel}){
  const [pos,select]=useState(0);
  const rows=discovery.rows.map((a,i)=>[a,check.rows[i]]).filter(([a])=>a.pos.includes(pos));
  const live=evidence77(records,check.end);
  const trials=Math.max(...live.map(r=>r.n));
  return <section className="next73">
    <div className="n73-head"><div><h2>V7.7 · ตรวจสัญญาณรายหลัก</h2>
      {dateLabel(discovery.start)} – {dateLabel(check.end)} · จำลอง {audit.runs.toLocaleString('en-US')} ชุดต่อช่วง</div>
      <b>ผ่านเกณฑ์ {passed} / {all.length} รายการ</b></div>
    <p>{passed?'พบสัญญาณย้อนหลัง ต้องตรวจจากงวดใหม่':'ยังไม่พบความผิดปกติที่ผ่านเกณฑ์หลังปรับการทดสอบหลายรายการ'} · ไม่เปลี่ยนน้ำหนักสูตรเดิม</p>
    <details><summary>ดูผลแยก 6 หลัก · ค้นหา {discovery.n} งวด / ตรวจซ้ำ {check.n} งวด</summary>
      <div className="n73-switch joint-controls">{places.map((name,i)=>
        <button key={name} aria-pressed={i===pos} onClick={()=>select(i)}>{name}</button>)}</div>
      <p>หลัก{places[pos]} · ค้นหาถึง {dateLabel(discovery.end)} จากนั้นตรวจซ้ำตั้งแต่ {dateLabel(check.start)} ทั้งสองช่วงเคยใช้พัฒนาสูตรก่อนหน้าแล้ว</p>
      <div className="n73-scroll"><table className="audit74">
        <thead><tr><th>วิธี</th><th>ค้นหา</th><th>p เดิม</th><th>p ปรับ</th><th>ตรวจซ้ำ</th><th>p เดิม</th><th>p ปรับ</th></tr></thead>
        <tbody>{rows.map(([a,b])=><tr key={a.kind+a.pos.join('')}>
          <th>{titles[a.kind]}{a.kind==='mi'?' · '+places[a.pos.find(p=>p!==pos)]:''}</th>
          {[a,b].map((r,i)=><React.Fragment key={i}><td>{detail(r,dateLabel)}</td><td>{f(r.p)}</td><td>{f(r.adjusted)}</td></React.Fragment>)}
        </tr>)}</tbody>
      </table></div>
      <p>เมื่อยึดระยะเดิม {rows[1][0].lag} งวด ค่าสหสัมพันธ์ในช่วงตรวจซ้ำคือ {f(rows[1][1].originalLagValue)} · กำลังสเปกตรัมที่รอบเดิม {(100/rows[3][0].frequency).toFixed(2)} งวดคือ {f(rows[3][1].originalPower)}</p>
      <div className="n73-scroll"><table className="audit74">
        <thead><tr><th>จำนวนครั้ง</th>{rows[0][0].counts.map((_,i)=><th key={i}>{i}</th>)}</tr></thead>
        <tbody>{rows[0].map((r,i)=><tr key={i}><th>{i?'ตรวจซ้ำ':'ค้นหา'}</th>{r.counts.map((c,d)=><td key={d}>{c}</td>)}</tr>)}</tbody>
      </table></div>
      <p>แต่ละช่วงเลือกค่าสูงสุดจากระยะย้อนหลัง 1–50 งวด จุดแบ่ง 10–90% และรอบฟูเรียร์ 2–50 งวด แล้วเทียบกับการค้นหาแบบเดียวกันในข้อมูลสุ่ม ปรับค่า p ทั้ง 78 รายการด้วยวิธี Holm ที่เกณฑ์ 0.05</p>
    </details>
    <details><summary>หลักฐานจากงวดใหม่ · 24 สูตร · {trials?'ประเมินแล้วสูงสุด '+trials+' งวด':'รอผล GLO'}</summary>
      <p>นับเฉพาะคำทำนายที่บันทึกก่อนวันออกรางวัลหลังช่วงตรวจซ้ำ เปรียบเทียบน้ำหนักที่ให้เลขจริงกับฐานหนึ่งในล้าน สะสมโดยคูณอัตราส่วนทุกงวด เริ่มที่ 1</p>
      <p>ค่าเกิน 1 หมายถึงสะสมได้ดีกว่าฐาน เกณฑ์ {threshold77} เท่าเผื่อการตรวจ 24 สูตรต่อเนื่องที่ระดับ 0.05 ไม่ใช่ตัวคูณโอกาสถูกรางวัล</p>
      <div className="n73-scroll"><table className="audit74">
        <thead><tr><th>สูตร</th><th>งวด</th><th>ถูก Top 10</th><th>Log loss</th><th>อัตราส่วนสะสม</th><th>สูงสุด</th><th>หลักฐาน</th></tr></thead>
        <tbody>{live.map(r=><tr key={r.id}><th>{label(r.id)}</th><td>{r.n}</td><td>{r.n?r.hits:'—'}</td>
          <td>{r.n?r.loss.toFixed(6):'—'}</td><td>{r.n?ratio(r.logRatio):'—'}</td><td>{r.n?ratio(r.peak):'—'}</td>
          <td>{!r.n?'รอผล':r.passed?'เคยผ่านเกณฑ์':'ยังไม่ถึงเกณฑ์'}</td></tr>)}</tbody>
      </table></div>
    </details>
  </section>;
}
