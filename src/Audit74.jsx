import React from 'react';
import {firstNames} from './first-prize.mjs';

export function Audit74({data,source,dateLabel}){
  const saved=data.records.find(row=>row.after===source.after)?.first74;
  if(!saved||saved.after!==source.after||saved.policy!=='V7.4-01')
    return <p role="status">V7.4 · {data.syncing?'กำลังตรวจผลและคำนวณ':'รอบันทึกผลจากการซิงก์ครั้งถัดไป'}</p>;
  const {audit,models}=saved;
  const {n,results}=audit;
  const live=data.records.filter(r=>r.first74?.policy===saved.policy&&r.evaluation74?.scores?.v74&&r.evaluation74.scores.v73);
  const hits=id=>live.filter(r=>r.evaluation74.scores[id].rank<=10).length;
  const liveLoss=id=>live.reduce((sum,r)=>sum+r.first74.models[id].groups.reduce(
    (s,row,p)=>s-Math.log(row[r.evaluation74.actual[p]])/6,0),0)/live.length;
  const old=results.find(r=>r.id==='v73'),trial=results.find(r=>r.id==='v74');
  const loss=x=>x.toFixed(6);
  return <section className="next73">
    <div className="n73-head"><div><h2>V7.4 · สูตรทดลองรายหลัก</h2>งวดถัดจาก {dateLabel(saved.after)} · บันทึกไว้เทียบกับ V7.3 แล้ว</div>
      <a className="text-button" href="#journal">ดูผลแต่ละงวด →</a>
    </div>
    <p>ปรับน้ำหนักตามผลงานเดิมของแต่ละหลัก ผสมกับฐานที่ให้เลข 0–9 เท่ากัน เพื่อลดความมั่นใจเกินจริง</p>
    <ol className="picks74">{models.v74.top.map(number=><li key={number}>{number}</li>)}</ol>
    <div className="n73-info">
      <strong>ผลที่บันทึกล่วงหน้า · {live.length} งวด</strong><br/>
      {live.length?'ถูกครบ 6 ตัวใน Top 10 · V7.3 '+hits('v73')+' งวด · V7.4 '+hits('v74')+' งวด':'รอผล GLO งวดแรกที่มีคำทำนายทั้งสองสูตรก่อนวันออกรางวัล'}
      {live.length>0&&<details>
        <summary>Log loss จากงวดจริง · V7.3 {loss(liveLoss('v73'))} · V7.4 {loss(liveLoss('v74'))}</summary>
        <div className="n73-scroll"><table className="audit74">
          <thead><tr><th>งวด</th><th>ผลจริง</th><th>อันดับ V7.3</th><th>อันดับ V7.4</th></tr></thead>
          <tbody>{live.map(({evaluation74:e})=><tr key={e.date}><th>{dateLabel(e.date)}</th><td>{e.actual}</td>
            <td>{e.scores.v73.rank.toLocaleString('en-US')}</td><td>{e.scores.v74.rank.toLocaleString('en-US')}</td></tr>)}</tbody>
        </table></div>
      </details>}
    </div>
    <p>จำลองย้อนหลัง {n} งวด · Log loss ต่อหลัก ยิ่งต่ำยิ่งดี</p>
    <p>ฐานเท่ากัน {loss(Math.log(10))} · V7.3 {loss(old.loss)} · V7.4 {loss(trial.loss)}</p>
    <p>ถูกครบใน Top 10 ย้อนหลัง · V7.3 {old.counts[0]}/{n} · V7.4 {trial.counts[0]}/{n} · คะแนนที่ดีขึ้นเพียงเล็กน้อยยังยืนยันความแม่นยำไม่ได้</p>
    <details>
      <summary>เทียบทั้ง 9 สูตร · {dateLabel(audit.from)} – {dateLabel(audit.to)}</summary>
      <p>ใช้ 70 งวดแรกเริ่มต้น แล้วเลื่อนจุดทำนายทีละงวด จำนวนครั้งใน Top นับสะสมตามอันดับ เลขที่ได้คะแนนเท่ากันใช้อันดับกลางในการหาอันดับเฉลี่ย</p>
      <div className="n73-scroll"><table className="audit74">
        <thead><tr>{['สูตร','Log loss','100 งวดท้าย','อันดับเฉลี่ย','Top 10','Top 100','Top 1,000','Top 10,000','ถูกตามหลัก แสน → หน่วย'].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{[...results].sort((a,b)=>a.loss-b.loss).map(row=><tr key={row.id}>
          <th>{firstNames[row.id]}</th><td>{loss(row.loss)}</td><td>{loss(row.lastLoss)}</td>
          <td>{Math.round(row.rank).toLocaleString('en-US')}</td>{row.counts.map((count,i)=><td key={i}>{count}</td>)}
          <td>{row.digits.join(' / ')}</td>
        </tr>)}
        <tr><th>ค่าคาดหมายเมื่อสุ่ม</th><td>{loss(Math.log(10))}</td><td>{loss(Math.log(10))}</td><td>500,000.5</td>
          {[10,100,1000,10000].map(k=><td key={k}>{+(n*k/1e6).toFixed(5)}</td>)}<td>{n/10} ต่อหลัก</td></tr></tbody>
      </table></div>
      <p>V7.3 ตามคะแนน → กระจายเลข · จำนวนหลักที่เหมือนกันทั้งสิบชุดเฉลี่ย {old.fixed.toFixed(2)} → {old.spreadFixed.toFixed(2)} จาก 6 หลัก
        · ตรงกับงวดก่อนเฉลี่ย {old.repeat.toFixed(2)} → {old.spreadRepeat.toFixed(2)} หลัก · ถูกใน Top 10 รวม {old.counts[0]} → {old.spreadHits} งวด</p>
    </details>
  </section>;
}
