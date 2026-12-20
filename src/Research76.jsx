import React,{useState} from 'react';
import {firstNames} from './first-prize.mjs';

const descriptions={
  forest76:'รวมผลจากต้นไม้ 32 ต้น ใช้เลข 3 งวดและผลต่างระหว่างตำแหน่ง',
  boost76:'ฝึกต้นไม้ต่อเนื่อง 10 รอบ โดยใช้เลข 3 งวดและผลต่างภายในชุด',
  markov76:'คำนวณการเปลี่ยนเลขทีละตำแหน่งสองขั้น เพื่อข้ามงวดที่เว้นไว้',
  bayes76:'ใช้ความถี่ของอีก 5 หลักเป็นค่าเริ่มต้น แล้วปรับด้วยข้อมูลของหลักนั้น',
  pattern76:'เทียบผล 2 งวดกับช่วงที่คล้ายที่สุด 24 ช่วงในอดีต แล้วนับผลที่ตามมาในระยะเดียวกัน',
  anomaly76:'ตรวจความถี่รายหลักใน 48 งวดก่อนช่วงที่เว้นไว้ ปรับน้ำหนักเมื่อเบี่ยงจากฐานเกินหนึ่งส่วนเบี่ยงเบนมาตรฐาน'
};
const oldNames={chain:'หลักติดกัน',transition:'ข้ามงวด',frequency:'ความถี่รายหลัก',repeat:'เลขซ้ำ'};
const fmt=x=>x.toFixed(6);

export function Research76({data,dateLabel}){
  const [choice,choose]=useState('');
  const latest=data.draws.at(-1);
  const current=data.records.find(row=>row.after===latest.date);
  const f=current?.first76;
  if(f?.policy!=='V7.6-01'||f.after!==latest.date)return <p role="status">V7.6 · {data.syncing?'กำลังซิงก์และคำนวณ':'รอผลทั้ง 6 สูตร หากยังไม่ขึ้นให้ตรวจ Python และโมเดลต้นไม้'}</p>;
  const {results,n,from,simulations,sizes}=f.audit;
  const sorted=[...results].sort((a,b)=>a.loss-b.loss);
  const selected=sorted.find(r=>r.id===choice)??sorted[0];
  const id=selected.id;
  const live=data.records.filter(r=>r.first76?.policy===f.policy&&r.evaluation76?.scores?.[id]);
  const prior=[];
  const a=current.first74?.audit,b=current.first75?.audit;
  if(a?.n===n&&a.from===from)for(const r of a.results.filter(r=>['v73','v74'].includes(r.id)))
    prior.push({label:firstNames[r.id],loss:r.loss,hits:r.counts[0]});
  if(b?.n===n&&b.from===from)for(const r of b.results)
    prior.push({label:'V7.5 · '+oldNames[r.method]+' เว้น '+r.skip,loss:r.loss,hits:r.hits});
  return <section className="next73">
    <div className="n73-head"><div><h2>รางวัลที่ 1 · งวดถัดจาก {dateLabel(f.after)}</h2>
      ใช้ผลถึง {dateLabel(f.through)} · เว้นงวดล่าสุด</div><b>V7.6 / 6 สูตรทดลอง</b></div>
    <div className="n73-switch joint-controls">
      <label>ดู Top 10 <select value={id} onChange={e=>choose(e.target.value)}>
        {sorted.map(r=><option key={r.id} value={r.id}>{firstNames[r.id]}</option>)}
      </select></label>
      <span>เริ่มด้วยสูตรที่ Log loss ต่ำสุดใน V7.6 ย้อนหลัง</span>
    </div>
    <p>{descriptions[id]}</p>
    <ol className="picks74">{f.models[id].top.map(number=><li key={number}>{number}</li>)}</ol>
    <div className="n73-info">
      <strong>ถูกครบ 6 หลักใน Top 10</strong> · จำลองย้อนหลัง {selected.hits}/{n} งวด · บันทึกก่อนวันออกรางวัล {live.length?live.filter(r=>r.evaluation76.scores[id].rank<=10).length+'/'+live.length+' งวด':'รอผล GLO'}
      <br/>Log loss ต่อหลัก {fmt(selected.loss)} · ฐานเท่ากัน {fmt(Math.log(10))} · ยิ่งต่ำยิ่งดี
      <br/>{selected.adjusted>=.05?'ยังไม่มีหลักฐานเพียงพอว่าอันดับรายหลักดีกว่าการสุ่ม':'อันดับรายหลักผ่านเกณฑ์ย้อนหลัง ต้องตรวจซ้ำกับงวดใหม่'} · p หลังปรับ {selected.adjusted.toFixed(4)}
    </div>
    <details><summary>ทดสอบ 6 สูตรกับการสุ่ม {simulations.toLocaleString('en-US')} ชุด · {dateLabel(from)} – {dateLabel(f.after)}</summary>
      <p>แบ่งตามเวลา {sizes.join(' / ')} งวด ตารางแสดง Log loss แต่ละช่วง อันดับเฉลี่ยรายหลักเมื่อสุ่มคือ 5.5 ค่าน้อยกว่าดีกว่า</p>
      <div className="n73-scroll"><table className="audit74">
        <thead><tr>{['สูตร','รวม','ช่วงแรก','ช่วงกลาง','ช่วงท้าย','อันดับรายหลัก','p จำลอง','p คำนวณ','p หลังปรับ','ถูก Top 10'].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{sorted.map(r=><tr key={r.id}><th><button aria-pressed={id===r.id} onClick={()=>choose(r.id)}>{firstNames[r.id]}</button></th>
          <td>{fmt(r.loss)}</td>{r.blocks.map((x,i)=><td key={i}>{fmt(x)}</td>)}<td>{r.rank.toFixed(3)}</td>
          {[r.p,r.exact,r.adjusted].map((p,i)=><td key={i}>{p.toFixed(4)}</td>)}<td>{r.hits}</td></tr>)}</tbody>
      </table></div>
      <p>จำลองอันดับของเลขจริงทีละหลักภายใต้การสุ่มอิสระ คะแนนเสมอเรียงเลขน้อยก่อน ตรวจซ้ำด้วยการคำนวณการกระจายผลรวมอันดับ แล้วปรับค่า p สำหรับ 6 สูตรด้วยวิธี Bonferroni เกณฑ์ 0.05 ใช้กับอันดับรายหลักเท่านั้น</p>
    </details>
    <details><summary>เทียบ V7.3–V7.6 ในช่วงเดียวกัน · {n} งวด</summary>
      <div className="n73-scroll"><table className="audit74"><thead><tr><th>สูตร</th><th>Log loss</th><th>ถูก Top 10</th></tr></thead>
        <tbody>{[...prior,...sorted.map(r=>({...r,label:'V7.6 · '+firstNames[r.id]}))].sort((x,y)=>x.loss-y.loss).map(r=>
          <tr key={r.label}><th>{r.label}</th><td>{fmt(r.loss)}</td><td>{r.hits}</td></tr>)}</tbody>
      </table></div>
      <p>V7.3 และ V7.4 ใช้ข้อมูลถึงงวดล่าสุด ส่วน V7.5 และ V7.6 เว้นข้อมูลก่อนทำนาย เปรียบเทียบเฉพาะโหมดตามคะแนน</p>
    </details>
    <p>ผลย้อนหลังไม่รับประกันงวดถัดไป · <a className="text-button" href="#journal">ดูผลที่บันทึกล่วงหน้า →</a></p>
  </section>;
}
