import React,{useState} from 'react';
import {matches} from './bias71.mjs';

const names={chain:'หลักติดกัน',frequency:'ความถี่รายหลัก',repeat:'เลขซ้ำติดกัน',transition:'การเปลี่ยนเลขข้ามงวด'};
const explanation={
  chain:'คำนวณจากหลักแสนไปจนถึงหลักหน่วย โดยให้เลขแต่ละหลักขึ้นกับเลขทางซ้ายในชุดเดียวกัน',
  frequency:'นับว่าเลข 0–9 เคยออกบ่อยแค่ไหนในแต่ละตำแหน่ง แล้วคูณน้ำหนักทั้งหกหลัก',
  repeat:'ดูว่าแต่ละตำแหน่งมักซ้ำกับหลักทางซ้ายแค่ไหน ถ้าไม่ซ้ำจะให้น้ำหนักตามความถี่รายหลัก',
  transition:'นับว่าเลขในตำแหน่งเดิมเคยเปลี่ยนเป็นเลขอะไรเมื่อผ่านไประยะเท่ากับช่วงที่ต้องพยากรณ์'
};
const loss=x=>x.toFixed(6);
export function Joint75({data,dateLabel}){
  const [method,choose]=useState('chain'),[skip,omit]=useState(1),[spread,toggle]=useState(true);
  const latest=data.draws.at(-1);
  const f=data.records.find(r=>r.after===latest?.date)?.first75;
  if(!f||f.policy!=='V7.5-01'||f.after!==latest.date)return <p role="status">V7.5 · รอซิงก์และบันทึกคำทำนายงวดใหม่</p>;
  const {n,results}=f.audit;
  const id=skip===1?method:method+skip;
  const model=f.models[id],list=spread?model.spread:model.top;
  const stats=results.find(t=>t.skip===skip&&t.method===method);
  const live=data.records.filter(r=>r.first75?.policy===f.policy&&r.evaluation75?.scores?.[id]);
  const liveHits=live.filter(r=>r.evaluation75.scores[id][spread?'spreadHit':'hit']).length;
  const audit74=data.records.find(r=>r.after===f.after)?.first74?.audit;
  const comparable=audit74?.from===f.audit.from&&audit74.n===n;
  return <section className="next73">
    <div className="n73-head"><div><h2>รางวัลที่ 1 · ทดลองเว้นงวดล่าสุด</h2>งวดถัดจาก {dateLabel(f.after)} · ใช้ผลถึง {dateLabel(model.through)}</div><b>V7.5 / 16 แบบ</b></div>
    <div className="n73-switch joint-controls">
      <label>วิธีคำนวณ <select value={method} onChange={e=>choose(e.target.value)}>
        {Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>เว้น <select value={skip} onChange={e=>omit(Number(e.target.value))}>
        {[1,3,5,10].map(k=><option key={k} value={k}>{k} งวด</option>)}
      </select></label>
      <button aria-pressed={spread} onClick={()=>toggle(true)}>ต่างกัน ≥ 3 หลัก</button>
      <button aria-pressed={!spread} onClick={()=>toggle(false)}>ตามคะแนน</button>
    </div>
    <p>{explanation[method]}{method==='transition'?' · เทียบคู่ที่ห่างกัน '+(skip+1)+' งวด':''}</p>
    <ol className="picks74">{list.map(number=><li key={number}>{number}</li>)}</ol>
    <p>{spread?'คัดตามคะแนนโดยให้ทุกคู่ต่างกันอย่างน้อย 3 ตำแหน่ง':'เรียงตามคะแนน เมื่อเสมอใช้เลขน้อยก่อน'} · เทียบกับ {latest.first} หลังจัดอันดับแล้ว ตรงกันสูงสุด {Math.max(...list.map(x=>matches(x,latest.first)))}/6 หลัก</p>
    <div className="n73-info joint-result">
      <strong>ถูกครบ 6 ตัวใน Top 10</strong> · ย้อนหลัง {spread?stats.spreadHits:stats.hits}/{n} งวด · บันทึกล่วงหน้า {live.length?liveHits+'/'+live.length+' งวด':'รอผล GLO'}
      <br/>Log loss ย้อนหลังต่อหลัก ยิ่งต่ำยิ่งดี · สูตรนี้ {loss(stats.loss)} · ฐานเท่ากัน {loss(Math.log(10))}
      {comparable&&audit74.results.filter(r=>['v73','v74'].includes(r.id)).map(r=><span key={r.id}> · {r.id==='v73'?'V7.3':'V7.4'} {loss(r.loss)}</span>)}
    </div>
    {live.length>0&&<details><summary>ตรวจผลที่บันทึกก่อนวันออกรางวัล</summary>
      {live.map(({evaluation75:e,first75:s})=><p key={e.date}>{dateLabel(e.date)} · ผลจริง {e.actual} · Log loss {loss(e.scores[id].loss)} · {s.models[id][spread?'spread':'top'].join(' / ')}</p>)}
    </details>}
    <details><summary>เทียบ 16 แบบย้อนหลัง · {dateLabel(f.audit.from)} – {dateLabel(f.after)}</summary>
      <div className="n73-scroll"><table className="audit74"><thead><tr><th>วิธี</th><th>เว้นงวด</th><th>Log loss</th><th>ท้าย {Math.min(n,100)} งวด</th><th>ถูกตามหลักชุดแรก / {6*n}</th><th>ถูก Top 10</th><th>ถูกแบบกระจาย</th></tr></thead>
        <tbody>{[...results].sort((a,b)=>a.loss-b.loss).map(r=><tr key={r.method+r.skip}>
          <th><button aria-pressed={r===stats} onClick={()=>{choose(r.method);omit(r.skip);}}>{names[r.method]} · {r.skip}</button></th>
          <td>{r.skip}</td><td>{loss(r.loss)}</td><td>{loss(r.lastLoss)}</td><td>{r.correct}</td><td>{r.hits}</td><td>{r.spreadHits}</td>
        </tr>)}</tbody></table></div>
    </details>
    <p>การกระจายเลขช่วยลดความคล้ายกันในชุด ผลย้อนหลังยังยืนยันไม่ได้ว่าสูตรใดเพิ่มโอกาสถูกรางวัล</p>
  </section>;
}
