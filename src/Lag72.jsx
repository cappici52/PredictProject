import React,{useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {blind72,delays,variants72,policy72} from './lag72.mjs';

const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const pct=n=>(100*n).toFixed(2)+'%';
const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];

export function Lag72({report:r,dateLabel,choice,choose}){
  const [metric,setMetric]=useState('v72');
  if(!r.lab72)return <p>V7.2 ต้องมีอย่างน้อย 71 งวดเพื่อเทียบทุกช่วงเว้น</p>;
  const {results,n,from,to,actual,picks,shares}=r.lab72;
  const current=results.find(t=>t.id===metric);
  return <section className="rank-lab">
    <h4>V7.2 · เทียบ {n} งวดเดียวกัน</h4>
    <p>{dateLabel(from)} – {dateLabel(to)} · เริ่มหลังใช้ 60 งวดตั้งต้นและสะสมคำทำนายอีก 10 งวด เทียบสูงสุด 430 งวดล่าสุด</p>
    <div className="rank-controls">{variants72.map(id=><button className="alternative-button" key={id} aria-pressed={id===choice} onClick={()=>{choose(id);setMetric(id);}}>{firstNames[id]}</button>)}</div>
    <p>อันดับเฉลี่ยและ Log loss ยิ่งต่ำยิ่งดี · ฐานโอกาสเท่ากัน 500,000.5 และ 2.302585 · ผลจริงซ้ำงวดก่อนตั้งแต่ 3 หลัก {actual}/{n} งวด ({pct(actual/n)})</p>
    <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>อันดับเฉลี่ย</th><th>Log loss</th><th>ซ้ำ ≥3 หลัก</th><th>Top 10</th></tr></thead>
      <tbody>{results.map(t=><tr key={t.id} className={t.id===choice?'active-model':''}><th>{firstNames[t.id]}</th><td>{fmt(t.rank)}</td><td>{t.loss.toFixed(6)}</td><td>{t.repeat}/{n} ({pct(t.repeat/n)})</td><td>{t.ten}/{n}</td></tr>)}</tbody></table></div>
    <details className="comparison"><summary>ช่วงที่เว้นและน้ำหนักรายหลักของงวดถัดไป</summary>
      <p>สูตรหลักทดลองใช้ V7.0 จากก่อนงวดล่าสุด แบบรายหลักใช้ช่วงเว้นที่ให้ Log loss สะสมต่ำสุด หลังมีผลเทียบ 24 งวด ช่วงแรกเว้นหนึ่งงวดทุกหลัก</p>
      <p>แบบผสมลดน้ำหนักช่วงที่ให้การกระจายคล้ายช่วงอื่นในตำแหน่งเดียวกัน คำนวณจากสหสัมพันธ์บวกระหว่างน้ำหนักเลข 0–9 ก่อนเห็นผล</p>
      <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>แบบรายหลักเว้น</th>{delays.map(k=><th key={k}>ผสมเว้น {k}</th>)}</tr></thead>
        <tbody>{shares.map((row,p)=><tr key={p}><th>{places[p]}</th><td>{picks[p]} งวด</td>{row.map((v,i)=><td key={i}>{pct(v)}</td>)}</tr>)}</tbody></table></div>
    </details>
    <details className="comparison"><summary>น้ำหนักเลขนำเทียบอัตราตรงจริงรายหลัก</summary>
      <label className="year-picker">สูตรที่ตรวจ<select value={metric} onChange={e=>setMetric(e.target.value)}>
        {results.map(t=><option key={t.id} value={t.id}>{firstNames[t.id]}</option>)}</select></label>
      <p>เทียบค่าเฉลี่ยน้ำหนักเลขนำกับอัตราตรงจริง ทดสอบทวินามด้านเดียวเทียบฐาน 10% ปรับค่า p สำหรับ 42 คู่สูตรและตำแหน่ง</p>
      <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>น้ำหนักเฉลี่ย</th><th>ตรงจริง</th><th>จำนวนตรง</th><th>p หลังปรับ</th></tr></thead>
        <tbody>{current.digits.map((t,p)=><tr key={p}><th>{places[p]}</th><td>{pct(t.expected)}</td><td>{pct(t.hits/n)}</td><td>{t.hits}/{n}</td><td>{t.adjusted.toFixed(4)}</td></tr>)}</tbody></table></div>
    </details>
    <details className="comparison"><summary>กระจาย 10 ชุดโดยรักษาคะแนน</summary>
      <p>ใช้อันดับหนึ่งเดิม เลือกจาก 100 ชุดแรกที่คะแนนอย่างน้อย 95% ของอันดับสิบ แล้วเพิ่มความต่างระหว่างชุด วัดจำนวนหลักเฉลี่ยที่เหมือนกันทั้งสิบชุด ค่าต่ำแปลว่ากระจายมากขึ้น ไม่ได้เพิ่มโอกาสถูกโดยตัวมันเอง</p>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>หลักคงที่เดิม</th><th>หลังกระจาย</th><th>ตรงในชุดกระจาย</th></tr></thead>
        <tbody>{results.map(t=><tr key={t.id}><th>{firstNames[t.id]}</th><td>{t.fixed.toFixed(2)}</td><td>{t.spreadFixed.toFixed(2)}</td><td>{t.spreadHit}/{n}</td></tr>)}</tbody></table></div>
    </details>
  </section>;
}

export function Live72({records,dateLabel}){
  const {rows,n,results}=blind72(records);
  return <>
    <h3>V7.2 · ประเมินล่วงหน้า 24 งวดแรก</h3>
    <p>{policy72} · ตรวจร่วมกัน {n}/24 งวด · นับวันที่ไม่ซ้ำเมื่อทั้งเจ็ดสูตรบันทึกครบก่อนวันออกรางวัลตามเวลาไทยและ GLO ยืนยันผลแล้ว</p>
    <progress value={n} max={24} aria-label="งวดที่ตรวจร่วมกัน"/>
    <p>คงกติกาเดิมระหว่างการประเมิน 24 งวดเป็นเพียงการตรวจเบื้องต้น</p>
    {n>0&&<div className="table-scroll"><table><thead><tr><th>สูตร</th><th>อันดับเฉลี่ย</th><th>Top 10</th><th>แบบกระจาย</th></tr></thead>
      <tbody>{results.map(t=><tr key={t.id}><th>{firstNames[t.id]}</th><td>{fmt(t.rank)}</td><td>{t.ten}/{n}</td><td>{t.spread}/{n}</td></tr>)}</tbody></table></div>}
    {rows.slice().reverse().map(({first72:f,evaluation72:e})=><details className="comparison" key={f.after}>
      <summary>ถัดจาก {dateLabel(f.after)} · {e?.excluded?'บันทึกช้า ไม่นับ':e?'ออก '+e.actual:'รอผล GLO'}</summary>
      <p>บันทึก {new Date(f.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p>
      {Object.entries(f.models).map(([id,m])=><p key={id}><b>{firstNames[id]}</b> {e?.scores?.[id]&&' · อันดับ '+fmt(e.scores[id].rank)}<br/>ตามคะแนน · {m.top.join(' ')}<br/>กระจาย · {m.spread.join(' ')}</p>)}
    </details>)}
  </>;
}
