import React,{useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {windows,policy,live69} from './stability69.mjs';

const fmt=n=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:1});
const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];

export function Lab69({report:r,id}){
  const [span,setSpan]=useState(-1);
  const {stable,picks,costs,results,chance}=r.lab69;
  const selected=results.find(t=>t.id===id);
  return <section className="rank-lab">
    <h4>V6.9 · เปรียบเทียบสูตรและความสม่ำเสมอ</h4>
    <div className="rank-controls">
      {[-1,0,1,2,3].map(i=><button key={i} className="alternative-button" aria-pressed={span===i}
        disabled={i>=0&&windows[i]>r.total} onClick={()=>setSpan(i)}>{i<0?'ทั้งหมด '+r.total:windows[i]} งวด</button>)}
    </div>
    <p>อันดับเฉลี่ยและ Log loss ยิ่งต่ำยิ่งดี · ฐานโอกาสเท่ากันคือ 500,000.5 และ 2.302585</p>
    <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>อันดับเฉลี่ย</th><th>Log loss</th><th>Top 10</th><th>Top 10,000</th></tr></thead>
      <tbody>{results.map(row=>{
        const t=span<0?row:row.recent[span];
        return t&&<tr key={row.id} className={id===row.id?'active-model':''}><th>{firstNames[row.id]}</th><td>{fmt(t.average)}</td><td>{t.loss.toFixed(6)}</td><td>{t.hits[1]}/{t.n}</td><td>{t.hits[4]}/{t.n}</td></tr>;
      })}</tbody></table></div>
    <details className="comparison"><summary>ที่มาของสูตรรายหลัก · งวดถัดไป</summary>
      <p>เทียบ Log loss เฉลี่ยของช่วงล่าสุด 12, 24, 48 และ 96 งวดที่มีข้อมูลครบ บวกส่วนเบี่ยงเบนมาตรฐานระหว่างช่วง เลือกคะแนนต่ำกว่าในแต่ละหลัก เริ่มเลือกเมื่อมีอย่างน้อย 24 งวด</p>
      <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>สูตรของ Enhanced</th><th>คะแนนผสมสามสูตร</th><th>คะแนน Enhanced</th><th>V6.9 เลือก</th></tr></thead>
        <tbody>{places.map((place,p)=><tr key={p}><th>{place}</th><td>{firstNames[stable[p]]}</td>
          {costs[p].map((v,j)=><td key={j}>{v?.toFixed(5)??'—'}</td>)}<td>{firstNames[picks[p]]}</td></tr>)}</tbody></table></div>
      <p>ช่วงเริ่มต้น Enhanced ใช้ V6.7 ส่วนตัวเลือกรายหลักใช้สูตรผสมสามสูตร · ตารางนี้แสดงการเลือกของ V6.9 แม้กำลังดูสูตรย่อย</p>
    </details>
    <details className="comparison"><summary>ความผันผวนของอันดับ · กลุ่มละ 24 งวด</summary>
      <p>ส่วนเบี่ยงเบนมาตรฐานของอันดับเฉลี่ยใน {selected.blocks} กลุ่มที่ไม่ซ้อนกัน นับย้อนจากล่าสุด ใช้เฉพาะกลุ่มเต็ม ต้องมีอย่างน้อยสองกลุ่ม ค่าต่ำแสดงว่าผลงานสม่ำเสมอ แม้อันดับอาจไม่ดี</p>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>ความผันผวน ↓</th><th>อันดับเฉลี่ยทุกงวด</th></tr></thead>
        <tbody>{results.map(t=><tr key={t.id}><th>{firstNames[t.id]}</th><td>{fmt(t.stability)}</td><td>{fmt(t.average)}</td></tr>)}</tbody></table></div>
    </details>
    <details className="comparison"><summary>เทียบกับการสุ่มจำนวนชุดเท่ากัน · {r.total} งวด</summary>
      <p>{firstNames[id]} · คำนวณค่าทฤษฎีเมื่อเลือกเลขไม่ซ้ำกันในแต่ละงวดและผลแต่ละงวดเป็นอิสระ</p>
      <div className="table-scroll"><table><thead><tr><th>ชุดต่องวด</th><th>สูตรตรงกี่งวด</th><th>สุ่มคาดว่าตรงกี่งวด</th><th>สุ่มตรงอย่างน้อยครั้งเดียว</th></tr></thead>
        <tbody>{chance.map((t,i)=><tr key={t.k}><th>{fmt(t.k)}</th><td>{selected.hits[i]}</td><td>{t.expected.toFixed(6)}</td><td>{(100*t.any).toFixed(4)}%</td></tr>)}</tbody></table></div>
      <p>โอกาสนี้รวมทุกงวดที่ทดสอบ ไม่ใช่โอกาสถูกรางวัลในงวดถัดไป</p>
    </details>
  </section>;
}

export function Live69({records,dateLabel}){
  const scores=live69(records);
  return <>
    <h3>การแข่งขันล่วงหน้า · {policy}</h3>
    <p>ตรวจแล้ว {scores[0].n} งวด · เก็บน้ำหนักและ Top 10 ของทั้งเจ็ดสูตรก่อนวันออกรางวัลตามเวลาไทย นับเฉพาะผล GLO งวดถัดไป</p>
    {scores[0].n>0&&<div className="table-scroll"><table><thead><tr><th>สูตร</th><th>อันดับเฉลี่ย</th><th>ตรงใน Top 10</th></tr></thead>
      <tbody>{scores.map(t=><tr key={t.id}><th>{firstNames[t.id]}</th><td>{fmt(t.average)}</td><td>{t.ten}/{t.n}</td></tr>)}</tbody></table></div>}
    {records.filter(t=>t.first69?.policy===policy).map(({first69:f,evaluation69:e})=><details key={f.after} className="comparison">
      <summary>ถัดจาก {dateLabel(f.after)} · {e?.excluded?'บันทึกช้า ไม่นับ':e?'ออก '+e.actual:'รอผล GLO'}</summary>
      <p>บันทึก {new Date(f.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p>
      {Object.entries(f.models).map(([key,m])=><p key={key}>{firstNames[key]} · {m.top.join(' ')} {e?.scores?.[key]&&' · อันดับ '+fmt(e.scores[key].rank)}</p>)}
    </details>)}
  </>;
}
