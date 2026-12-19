import React,{useState} from 'react';
import {shortlist,combinations,limits,pattern,liveResults,compareIds} from './prize63.mjs';
import {firstNames} from './first-prize.mjs';

const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const rate=(a,n)=>n?(100*a/n).toFixed(2)+'%':'—';
const sum=arr=>arr.reduce((a,b)=>a+b,0);

function Patterns({number,patterns}) {
  const p=pattern(number);
  return <details className="comparison"><summary>รูปแบบของชุดหลัก {number}</summary>
    <p>เปรียบเทียบกับรางวัลที่หนึ่ง {patterns.length} งวด · ใช้อธิบายรูปแบบเท่านั้น ไม่มีผลต่อคะแนน</p>
    {[[ 'ผลรวม', 'sum'],['จำนวนเลขคี่','odd'],['มีเลขซ้ำ','repeat'],['มีเลขติดกันซ้ำ','adjacent']].map(([label,k])=>
      <p key={k}>{label} · {typeof p[k]==='boolean'?(p[k]?'ใช่':'ไม่ใช่'):p[k]} · พบแบบเดียวกัน {patterns.filter(t=>t[k]===p[k]).length} งวด</p>)}
  </details>;
}

export function Pool({report:r,id,dateLabel}) {
  const [limit,setLimit]=useState(10);
  const stats=r.summaries[id];
  if(!stats) return null;
  const choices=shortlist(r.variants[id].positions);
  if(!choices.length) return <p>ทุกชุดเสมอกัน ยังจัดอันดับ 729 ชุดไม่ได้</p>;
  const sets=combinations(choices);
  return <section className="pool">
    <h4>3 ตัวเลือกต่อหลัก · {firstNames[id]}</h4>
    <div className="digit-six">{choices.map((row,p)=><div key={p}>
      <b>{places[p]}</b>{row.map(t=><span key={t.digit}>{t.digit}<small>{rate(t.score,1)}</small></span>)}
      <small>ตรง {stats.byDigit[p]}/{stats.issued}</small>
    </div>)}</div>
    <p>เลขจริงอยู่ใน 3 ตัวเลือก {sum(stats.byDigit)} จาก {6*stats.issued} ตำแหน่ง ({rate(sum(stats.byDigit),6*stats.issued)}) · ฐาน 30% ต่อหลัก</p>
    {id==='v63'&&<details className="comparison"><summary>สัดส่วนของแต่ละสูตรในงวดถัดไป</summary>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th>{places.map(p=><th key={p}>{p}</th>)}</tr></thead>
        <tbody>{Object.keys(r.weights[0]).map(k=><tr key={k}><th>{firstNames[k]}</th>{r.weights.map((w,j)=><td key={j}>{rate(w[k],1)}</td>)}</tr>)}</tbody></table></div>
      <p>เริ่มน้ำหนักเท่ากันหลัง 60 งวด ปรับแยกตาม Log loss สะสมของแต่ละหลักหลังทราบผลแต่ละงวด</p>
    </details>}
    <label className="year-picker">อันดับในกลุ่ม 729 ชุด
      <select value={limit} onChange={e=>setLimit(+e.target.value)}>{limits.map(k=><option key={k} value={k}>{k===729?'ทั้งหมด 729 ชุด':'Top '+k}</option>)}</select>
    </label>
    <p>คูณน้ำหนัก 6 หลักจากตัวเลือกด้านบน · อันดับในกลุ่มนี้อาจต่างจากอันดับที่เทียบครบหนึ่งล้านชุด</p>
    <div className="pool-list" tabIndex={0} aria-label="อันดับเลขในกลุ่ม 729 ชุด">
      {sets.slice(0,limit).map(({number,score},i)=><div key={number}><small>#{i+1}</small> <b>{number}</b> <small>{(score*100).toFixed(7)}%</small></div>)}
    </div>
    <p aria-live="polite">ถูกครบใน {limit} ชุด · {stats.coverage[limit]}/{stats.issued} งวด · ฐาน {(limit/10000).toFixed(4)}% ต่องวด</p>
    <Patterns number={sets[0].number} patterns={r.patterns}/>
    <details className="comparison"><summary>เทียบการครอบคลุมและความสม่ำเสมอ 4 ช่วง</summary>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>งวด</th><th>ตรง 3 ตัวเลือกต่อหลัก</th>{limits.map(k=><th key={k}>ใน {k} ชุด</th>)}</tr></thead>
        <tbody>{compareIds.map(k=>{const s=r.summaries[k];return <tr key={k} className={id===k?'active-model':''}><th>{firstNames[k]}</th><td>{s.issued}</td><td>{rate(sum(s.byDigit),6*s.issued)}</td>{limits.map(n=><td key={n}>{s.issued?s.coverage[n]:'—'}</td>)}</tr>;})}</tbody></table></div>
      <p>{firstNames[id]} · จำนวนตำแหน่งที่ถูกแยกตามช่วงเวลา</p>
      <div className="table-scroll"><table><thead><tr><th>ช่วง</th><th>งวดที่ให้เลข</th><th>ตัวเลือกแรก</th><th>สามตัวเลือก</th></tr></thead>
        <tbody>{stats.blocks.map(b=><tr key={b.from}><th>{dateLabel(b.from)} – {dateLabel(b.to)}</th><td>{b.n}</td><td>{rate(b.correct,b.n*6)}</td><td>{rate(b.three,b.n*6)}</td></tr>)}</tbody></table></div>
    </details>
  </section>;
}

export function Explorer({report,choice,dateLabel}) {
  const [index,setIndex]=useState(report.history.length-1);
  const h=report.history[index], number=h.primary[choice], pool=h.pools[choice];
  return <details className="comparison">
    <summary>ย้อนดูคำทำนายทุกงวด · {firstNames[choice]}</summary>
    <label className="year-picker">งวดที่ทาย
      <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{report.history.map((r,i)=><option key={r.date} value={i}>{dateLabel(r.date)}</option>).reverse()}</select>
    </label>
    {number?<><p>ชุดหลัก {number} · ผลจริง {h.actual}</p>
        {choice==='v67'&&<p>สูตรจากแสนถึงหน่วย · {h.choices67.map(id=>firstNames[id]).join(' / ')}<br/>แบบกระจาย · {h.spread67.join(' ')}</p>}
        {choice==='v71'&&<p>แบบกระจาย · {h.spread71.join(' ')}</p>}
          {choice==='digit72'&&<p>จำนวนงวดที่เว้นจากแสนถึงหน่วย · {h.picks72.join(' / ')}</p>}
        {['v69','stable67'].includes(choice)&&<p>สูตรจากแสนถึงหน่วย · {h.stable69.map((key,p)=>firstNames[choice==='v69'&&h.picks69[p]==='light69'?'light69':key]).join(' / ')}</p>}
        {choice==='v68'&&<><p>ตามคะแนน · {h.sets68.score.join(' ')}<br/>กระจายจาก Top 100 · {h.sets68.coverage.join(' ')}<br/>ครบทุกเลข · {h.sets68.all.join(' ')}</p>
          {h.weights68.map((w,p)=><p key={p}>{places[p]} · {Object.entries(w).map(([id,v])=>firstNames[id]+' '+(100*v).toFixed(2)+'%').join(' / ')}</p>)}</>}
      <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>ทาย</th><th>จริง</th><th>ผล</th>{pool&&<th>3 ตัวเลือก</th>}</tr></thead>
      <tbody>{places.map((name,p)=><tr key={p} className={number[p]===h.actual[p]?'active-model':''}><th>{name}</th><td>{number[p]}</td><td>{h.actual[p]}</td><td>{number[p]===h.actual[p]?'ตรง':'ผิด'}</td>{pool&&<td>{pool.digits[p].split('').join(' · ')}</td>}</tr>)}</tbody></table></div>
      {pool&&<p>{pool.rank?'อยู่ในกลุ่ม 729 ที่อันดับ '+pool.rank:'ผลจริงอยู่นอกกลุ่ม 729 ชุด'}</p>}
    </>:<p>งวดนี้ไม่มีอันดับจากสูตรที่เลือก</p>}
  </details>;
}

export function Live63({records,dateLabel,version='6.3'}) {
  const rows=liveResults(records);
  return <section className="forecast">
    <h2>V{version} · แข่งขันจากคำทำนายก่อนออกรางวัล</h2>
    {rows.length?<div className="table-scroll"><table><thead><tr><th>สูตร</th><th>งวด</th><th>ครบชุดหลัก</th><th>ครบใน Top 10</th><th>ครบใน 729</th><th>ตรงตำแหน่ง</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id}><th>{firstNames[r.id]}</th><td>{r.n}</td><td>{r.primary}</td><td>{r.ten}</td><td>{compareIds.includes(r.id)?r.pool:'—'}</td><td>{rate(r.correct,6*r.n)}</td></tr>)}</tbody></table></div>
      :<p>ยังไม่มีผลตรวจจริง เริ่มนับเมื่อได้รับผลงวดถัดไปจาก GLO</p>}
    {records.filter(r=>r.first63).map(({first63:v,after,actual,excluded63,excluded})=><details className="comparison" key={after}>
      <summary>ถัดจาก {dateLabel(after)} · {excluded||excluded63?'ไม่นับ':actual?'ออก '+actual.first:'รอผล'}</summary>
      <p>บันทึก {new Date(v.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p>
      {Object.entries(v.groups).map(([id,list])=><p key={id}>{firstNames[id]} · {list.join(' ')||'ไม่มีอันดับ'}</p>)}
    </details>)}
  </section>;
}
