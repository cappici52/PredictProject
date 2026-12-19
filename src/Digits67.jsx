import React,{useState} from 'react';
import {competition} from './digits67.mjs';
import {firstNames} from './first-prize.mjs';

const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const pct=(n,total)=>total?(100*n/total).toFixed(2)+'%':'—';
const prob=n=>n==null?'—':n<.0001?'<0.0001':n.toFixed(4);

export function Digits67({report:r}) {
  const {choices,standings,transitions:t,previous}=r.digits67;
  const [p,setPosition]=useState(0);
  const [digit,setDigit]=useState(+previous[0]);
  const counts=t.counts[p][digit];
  const n=counts.reduce((s,x)=>s+x,0);
  const all=standings.flat();
  return <section className="rank-lab">
    <h4>V6.7 · สูตรที่เลือกจากหลักแสนถึงหลักหน่วย</h4>
    <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>เลขนำ</th><th>สูตรที่เลือก</th><th>สูตรนี้ตรง</th><th>ซ้ำงวดก่อน</th></tr></thead>
      <tbody>{places.map((name,j)=>{
        const stat=standings[j].find(t=>t.id===choices[j]);
        return <tr key={name}><th>{name}</th><td>{r.variants.v67.top[0]?.number[j]??'—'}</td>
          <td>{firstNames[choices[j]]}</td><td>{stat?stat.correct+'/'+stat.n:'—'}</td><td>{pct(t.repeats[j],t.total)}</td></tr>;
      })}</tbody></table></div>
    <p>ใช้ Recent24 ใน 30 งวดทดสอบแรก จากนั้นเลือกสูตรที่มีเลขนำครบทุกงวดและตรงบ่อยที่สุดในแต่ละหลัก ถ้าเสมอใช้ Log loss ต่ำกว่า · ไม่นำ V6.7 มาเลือกตัวเอง</p>
    <details className="comparison"><summary>ตารางแข่งขันรายหลักและการทดสอบทางสถิติ</summary>
      <label className="year-picker">ตำแหน่ง<select value={p} onChange={e=>{setPosition(+e.target.value);setDigit(+previous[e.target.value]);}}>
        {places.map((name,j)=><option key={name} value={j}>{name}</option>)}
      </select></label>
      <p>วัดเลขน้ำหนักสูงสุดของแต่ละหลักแยกกัน · เสมอเลือกเลขน้อย · ข้ามหลักที่ทุกเลขมีน้ำหนักเท่ากัน สูตรที่มีข้อมูลไม่ครบอยู่ท้ายตาราง</p>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>ตรง</th><th>อัตราตรง</th><th>Log loss</th><th>p</th><th>p หลังปรับ</th></tr></thead>
        <tbody>{standings[p].map(a=><tr key={a.id} className={a.id===choices[p]?'active-model':''}><th>{firstNames[a.id]}</th>
          <td>{a.correct}/{a.n}</td><td>{pct(a.correct,a.n)}</td><td>{a.loss.toFixed(5)}</td><td>{prob(a.p)}</td><td>{prob(a.adjusted)}</td></tr>)}</tbody></table></div>
      <p>ทดสอบทวินามด้านเดียวเทียบฐาน 10% เฉพาะแถวที่มีผลครบ ปรับ Bonferroni สำหรับ {all.length} คู่สูตรและตำแหน่ง · ผ่านเกณฑ์ p ต่ำกว่า 0.05 จำนวน {all.filter(a=>a.adjusted!=null&&a.adjusted<.05).length} คู่</p>
      <p>ค่า p วัดว่าผลระดับนี้หรือดีกว่าเกิดได้บ่อยแค่ไหนภายใต้ฐาน 10% ยังต้องตรวจผลกับงวดใหม่</p>
    </details>
    <details className="comparison"><summary>เลขที่ออกตามกันและการซ้ำตำแหน่งเดิม</summary>
      <div className="rank-controls">
        <label className="year-picker">ตำแหน่ง<select value={p} onChange={e=>{setPosition(+e.target.value);setDigit(+previous[e.target.value]);}}>
          {places.map((name,j)=><option key={name} value={j}>{name}</option>)}
        </select></label>
        <label className="year-picker">เลขงวดก่อน<select value={digit} onChange={e=>setDigit(+e.target.value)}>
          {counts.map((_,j)=><option key={j} value={j}>{j}</option>)}
        </select></label>
      </div>
      <p>หลัก{places[p]} หลังเลข {digit} · พบ {n} คู่จาก {t.total} คู่งวดต่อเนื่องในคลัง</p>
      <div className="pool-list">{counts.map((c,d)=><div key={d}><b>{d}</b><small>{c} ครั้ง</small><small>{pct(c,n)}</small></div>)}</div>
      <p>จำนวนหลักซ้ำตำแหน่งเดิมทั้งหกหลัก · นับทุกคู่งวดในคลัง</p>
      <div className="pick-line">{t.distribution.map((c,j)=><span key={j}>{j} หลัก · {c} ครั้ง</span>)}</div>
      <p>ความถี่ในอดีตใช้ดูรูปแบบข้อมูลเท่านั้น ไม่มีการเพิ่มน้ำหนักเลขซ้ำโดยอัตโนมัติ</p>
    </details>
  </section>;
}

export function Live67({records,dateLabel}) {
  const scores=competition(records);
  const rows=records.filter(r=>r.first67?.policy==='V6.7-01');
  return <>
    <h3>แข่งล่วงหน้า · V6.5 ถึง V6.7</h3>
    <p>ตรวจแล้ว {scores[0].n} งวด · นับเฉพาะงวดที่ทั้งสามสูตรบันทึกก่อนวันออกรางวัลตามเวลาไทยและตรวจผล GLO เดียวกัน</p>
    {scores[0].n>0&&<div className="table-scroll"><table><thead><tr><th>สูตร</th><th>อันดับเฉลี่ย</th>
      {[1,10,100,1000,10000].map(k=><th key={k}>Top {k}</th>)}</tr></thead>
      <tbody>{scores.map(t=><tr key={t.id}><th>{firstNames[t.id]}</th><td>{t.average.toFixed(1)}</td>{t.hits.map((n,i)=><td key={i}>{n}</td>)}</tr>)}</tbody></table></div>}
    {rows.map(({first67:f,evaluation67:e})=><details key={f.after} className="comparison">
      <summary>V6.7 ถัดจาก {dateLabel(f.after)} · {e?.excluded?'บันทึกช้า ไม่นับ':e?'ออก '+e.actual+' · อันดับ '+(e.scores.v67?.rank??'—'):'รอผล GLO'}</summary>
      <p>บันทึก {new Date(f.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})} · {f.choices.map(id=>firstNames[id]).join(' / ')}</p>
      <p>Top 10 · {f.models.v67.top.join(' ')}</p>
      <p>แบบกระจาย · {f.spread.join(' ')} {e?.actual&&(f.spread.includes(e.actual)?' · ตรง':' · ไม่ตรง')}</p>
    </details>)}
  </>;
}
