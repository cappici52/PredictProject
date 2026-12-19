import React,{useState} from 'react';
import {thresholds} from './audit66.mjs';
import {firstNames} from './first-prize.mjs';

const fmt=x=>x==null?'—':x.toLocaleString('en-US',{maximumFractionDigits:1});
const pct=x=>(x*100).toFixed(2)+'%';
const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];

function Scores({table,id}) {
  return <div className="table-scroll"><table><thead><tr>
    {['สูตร','งวด','อันดับเฉลี่ย ↓','ช่วงแรก','ช่วงหลัง',...thresholds.map(n=>'Top '+fmt(n))].map(t=><th key={t}>{t}</th>)}
  </tr></thead><tbody>{table.map(t=><tr key={t.id} className={id===t.id?'active-model':''}>
    <th>{firstNames[t.id]}</th><td>{t.n}</td><td>{fmt(t.average)}</td><td>{fmt(t.early)}</td><td>{fmt(t.late)}</td>
    {t.counts.map((n,i)=><td key={i}>{n}</td>)}
  </tr>)}</tbody></table></div>;
}

function Trend({report:r,id,dateLabel}) {
  const [span,setSpan]=useState(24);
  const [cursor,setCursor]=useState(r.history.length-1);
  const windowSize=Math.min(r.total,span);
  const lines=[...new Set([id,'dynamic','multiScale','v65'])].map((key,i)=>{
    const values=r.history.map((_,end)=>{
      if(end+1<windowSize) return null;
      const sample=r.history.slice(end+1-windowSize,end+1).map(t=>t.ranks[key]?.mid);
      return sample.includes(undefined)?null:sample.reduce((a,b)=>a+b,0)/windowSize;
    });
    return {key,values,color:['var(--mint)','var(--yellow)','#ed9ccc','#8ebaff'][i]};
  });
  const x=i=>r.total===1?300:10+580*i/(r.total-1);
  const y=v=>10+v*0.00016;
  const at=Math.max(cursor,windowSize-1);
  return <div className="rank-graph">
    <label className="year-picker">อันดับเฉลี่ยเคลื่อนที่
      <select value={span} onChange={e=>setSpan(+e.target.value)}>{[12,24,48,96].map(n=><option key={n} value={n}>{n} งวด</option>)}</select>
    </label>
    <p>ด้านบนคืออันดับดีกว่า · เส้นประคือฐาน 500,000.5 · เว้นช่วงที่จัดอันดับไม่ครบ</p>
    <svg viewBox="0 0 600 180" role="img" aria-label="เปรียบเทียบอันดับเฉลี่ยเคลื่อนที่ของแต่ละสูตร">
      <path d="M10 90H590" stroke="currentColor" strokeDasharray="5 6"/>
      <path d={'M'+x(at)+' 6v168'} stroke="currentColor" opacity=".5"/>
      {lines.map(({key,values,color})=><g key={key} stroke={color} fill="none">
        <path strokeWidth="2" d={values.map((v,i)=>v==null?'':(values[i-1]==null?'M':'L')+x(i)+' '+y(v)).join(' ')}/>
        {values[at]!=null&&<circle cx={x(at)} cy={y(values[at])} r="4" fill={color}/>}
      </g>)}
    </svg>
    <div className="v4-axis"><span>{dateLabel(r.from)}</span><span>{dateLabel(r.to)}</span></div>
    <input type="range" aria-label="งวดสุดท้ายของช่วงเปรียบเทียบ" min={windowSize-1} max={r.total-1} value={at} onChange={e=>setCursor(+e.target.value)}/>
    <p aria-live="polite">{dateLabel(r.history[at-windowSize+1].date)} – {dateLabel(r.history[at].date)} · {windowSize} งวด</p>
    {lines.map(t=><div key={t.key} style={{color:t.color}}>{firstNames[t.key]} · {fmt(t.values[at])}</div>)}
  </div>;
}

export function Audit66({report:r,dateLabel}) {
  const [id,setId]=useState('dynamic');
  const {table,hits,earlyLeader:w,simulation:s,split}=r.audit;
  const row=table.find(t=>t.id===id)??table[0];
  if(!row) return null;
  return <section className="rank-lab">
    <h4>V6.6 · ตรวจความแม่นย้อนหลัง {r.total} งวด</h4>
    <label className="year-picker">สูตรที่ตรวจ
      <select value={row.id} onChange={e=>setId(e.target.value)}>{table.map(t=><option key={t.id} value={t.id}>{firstNames[t.id]}</option>)}</select>
    </label>
    <p>เลขอันดับหนึ่งตรงรายหลัก · ฐานเท่ากัน 10% ต่อหลัก</p>
    <div className="digit-six">{row.hits.map((n,p)=><div key={p}><b>{places[p]}</b><span>{pct(n/row.n)}</span><small>{n}/{row.n}</small></div>)}</div>
    <details className="comparison"><summary>กราฟเปรียบเทียบและผล Top 1 ถึง 10,000</summary>
      <Trend report={r} id={row.id} dateLabel={dateLabel}/>
      <p>จำนวนงวดที่เข้าแต่ละ Top นับสะสม · หนึ่งงวดอาจอยู่ในหลายคอลัมน์</p>
      <Scores table={table} id={row.id}/>
    </details>
    <details className="comparison"><summary>ตรวจความสม่ำเสมอและการเลือกสูตรจากผลย้อนหลัง</summary>
      <p>{firstNames[row.id]} · {split} งวดแรก {fmt(row.early)} → {r.total-split} งวดหลัง {fmt(row.late)}</p>
      {w&&<p>ผู้นำช่วงแรกในกลุ่มที่จัดอันดับครบคือ {firstNames[w.id]} · {fmt(w.early)} → {fmt(w.late)}
        {w.late>500000.5?' · ช่วงหลังแย่กว่าฐานโอกาสเท่ากัน':''}</p>}
      <p>หากเปลี่ยนช่วงแล้วผลแย่ลง อาจเลือกสูตรที่เข้ากับข้อมูลเดิมเกินไป ทั้งสองช่วงผ่านการสำรวจแล้ว ต้องตรวจซ้ำกับงวดใหม่</p>
    </details>
    <details className="comparison"><summary>ครึ่งชีวิตอัตโนมัติ · ตรงครบ 6 ตัว {hits.length} งวด</summary>
      {!hits.length&&<p>ไม่มีชุดอันดับหนึ่งที่ตรงครบทั้งหกหลัก</p>}
      {hits.map(h=><div key={h.date}>
        <h4>{dateLabel(h.date)} · {h.previous} → {h.actual}</h4>
        <p>ซ้ำตำแหน่งเดิม {h.digits.filter(t=>t.repeat).length} หลัก · ครึ่งชีวิต {h.half} งวด · V6.5 เลือก {firstNames[h.chosen]} ให้เลข {h.auto}</p>
        <p>เมื่อหักน้ำหนักงวดก่อนออกโดยคงครึ่งชีวิตและอายุข้อมูลเดิม เลขนำเป็น {h.withoutLatest}</p>
        <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>เลขนำ</th><th>ซ้ำงวดก่อน</th><th>น้ำหนัก</th><th>นำอันดับสอง (จุดเปอร์เซ็นต์)</th></tr></thead>
          <tbody>{h.digits.map((t,p)=><tr key={p}><th>{places[p]}</th><td>{t.digit}</td><td>{t.repeat?'ซ้ำ':'—'}</td><td>{pct(t.weight)}</td><td>{(100*t.gap).toFixed(3)}</td></tr>)}</tbody></table></div>
        <p>อันดับเฉลี่ยเดิม {fmt(table.find(t=>t.id==='dynamic').average)} · ตัดเฉพาะคะแนนงวดนี้ {fmt(h.excluded)} · ลบงวดนี้แล้วคำนวณใหม่ {fmt(h.retrained.average)} ตรงครบ {h.retrained.exact}/{h.retrained.n} งวด</p>
      </div>)}
    </details>
    {s&&<details className="comparison"><summary>Monte Carlo · ครึ่งชีวิตอัตโนมัติเทียบกับการออกรางวัลอิสระ</summary>
      <p>จำลองอันดับ 1–1,000,000 เท่าโอกาสกัน {fmt(s.trials)} รอบ รอบละ {r.total} งวด · มี {fmt(s.better)} รอบที่อันดับเฉลี่ยดีเท่าหรือดีกว่า {fmt(s.observed)} โดยเรียงเลขน้อยก่อนเมื่อเสมอ</p>
      <p>ค่า p โดยประมาณ {s.p.toFixed(4)} · ปรับ Bonferroni สำหรับ {s.tests} วิธีแล้ว {s.adjusted.toFixed(4)} {s.adjusted>.05?'· ยังไม่ผ่านเกณฑ์ 0.05':''}</p>
      <p>มี {s.anyHit} รอบที่ตรงอันดับหนึ่งอย่างน้อยหนึ่งครั้ง · ค่าทฤษฎีสำหรับสูตรเดียวที่กำหนดล่วงหน้า {(100*s.expectedHit).toFixed(4)}% ต่อ {r.total} งวด</p>
      <p>การปรับนี้ไม่ครอบคลุมทุกการทดลองในอดีต ค่า p ไม่ใช่โอกาสถูกหวย การจำลองใช้ตรวจผลย้อนหลังเท่านั้น</p>
    </details>}
  </section>;
}

export function Live66({records,dateLabel}) {
  const rows=records.filter(t=>t.first66);
  const latest=rows[0]?.first66;
  const scores=rows.map(t=>t.evaluation66?.scores?.multiScale).filter(Boolean);
  return <>
    <h3>V6.6 · สูตรผสม 3 ระยะ</h3>
    <p>ตรวจผลล่วงหน้าจาก GLO แล้ว {scores.length} งวด · ตรงอันดับหนึ่ง {scores.filter(s=>s.rank===1).length} งวด</p>
    {rows.map(({first66:f,evaluation66:e})=><details key={f.after} className="comparison">
      <summary>ถัดจาก {dateLabel(f.after)} · {e?.excluded?'บันทึกช้า ไม่นับ':e?'ออก '+e.actual+' · อันดับ '+fmt(e.scores.multiScale?.rank):'รอผล GLO'}</summary>
      <p>บันทึก {new Date(f.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})} · {f.models.multiScale.top.join(' ')}</p>
    </details>)}
    {latest&&<details className="comparison"><summary>ทดสอบย้อนหลังอัตโนมัติ · ถึง {dateLabel(latest.after)} · {latest.backtest.total} งวด</summary>
      <p>แยกจากผลล่วงหน้า · นับเฉพาะสูตรที่จัดอันดับได้</p>
      <Scores table={latest.backtest.table} id="multiScale"/>
    </details>}
  </>;
}
