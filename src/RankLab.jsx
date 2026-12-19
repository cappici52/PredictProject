import React,{useEffect,useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {cutoffs} from './rank64.mjs';

const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const number=n=>String(n).padStart(6,'0');
const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];

export function Agreement({report,top}) {
  const models=Object.entries(report.variants).filter(([id,v])=>id!=='v65'&&v.top.length);
  return <details className="comparison"><summary>ดูสูตรที่จัดเลขเดียวกันไว้ใน Top 10</summary>
    <p>แต่ละสูตรใช้ข้อมูลร่วมกัน จำนวนสูตรที่เห็นตรงกันจึงไม่ใช่โอกาสถูก</p>
    {top.map(({number:n})=>{
      const votes=models.filter(([,v])=>v.top.some(t=>t.number===n));
      return <p key={n}><b>{n} · {votes.length}/{models.length}</b> {votes.map(([id])=>firstNames[id]).join(' · ')||'ไม่มีในโหมดคะแนนสูงสุด'}</p>;
    })}
  </details>;
}

export function Million({report,id}) {
  const variant=report.variants[id];
  const [index,setIndex]=useState(null);
  const [query,setQuery]=useState('');
  const [page,setPage]=useState('1');
  const [mode,setMode]=useState('all');
  useEffect(()=>{
    const worker=new Worker(new URL('./million.worker.js',import.meta.url),{type:'module'});
    worker.onmessage=e=>{setIndex(e.data);worker.terminate();};
    worker.onerror=()=>{setIndex({error:true});worker.terminate();};
    worker.postMessage(variant);
    return ()=>worker.terminate();
  },[variant]);
  if(!index) return <p role="status">กำลังเรียงคะแนน 1,000,000 ชุด…</p>;
  if(index.error) return <p role="alert">จัดอันดับไม่ได้ ลองกดวิเคราะห์ใหม่อีกครั้ง</p>;
  const pool=mode==='five', list=pool?index.pool:index.order;
  const start=Number(page)-1;
  const valid=Number.isInteger(start)&&start>=0&&start<list.length;
  const matched=report.history.map(h=>h.ranks[id]).filter(Boolean);
  const full=matched.filter(t=>t.hits.every(Boolean)).length;
  return <section className="rank-lab">
    <h4>ค้นอันดับงวดถัดไป · {firstNames[id]}</h4>
    <label className="year-picker">เลขที่อยากตรวจ
      <input inputMode="numeric" value={query} placeholder="000000" maxLength={6} onChange={e=>setQuery(e.target.value.replace(/[^0-9]/g,''))}/>
    </label>
    <p aria-live="polite">{query.length===6?'เลข '+query+' อยู่ที่ '+format(index.inverse[+query])+' จากหนึ่งล้านชุด · '+(index.pool.includes(+query)?'อันดับ '+format(index.pool.indexOf(+query)+1)+' ในกลุ่ม 5 ตัวเลือก':'อยู่นอกกลุ่ม 5 ตัวเลือก'):'กรอกเลข 6 หลักเพื่อดูอันดับ รวมเลขศูนย์นำหน้า'}</p>
    <h4>5 ตัวเลือกต่อหลัก</h4>
    <div className="digit-six">{index.five.map((digits,p)=><div key={p}><b>{places[p]}</b>
      <span>{digits.join(' ')}</span><small>ตรง {matched.filter(t=>t.hits[p]).length}/{matched.length}</small>
    </div>)}</div>
    <p>เรียงตามน้ำหนักแยกรายหลัก · ผลจริงอยู่ครบใน 15,625 ชุด {full}/{matched.length} งวด · ฐาน 1.5625% ต่องวด</p>
    <div className="rank-controls">
      <label className="year-picker">ขอบเขต<select value={mode} onChange={e=>{setMode(e.target.value);setPage('1');}}>
        <option value="all">ทั้งหมด 1,000,000 ชุด</option><option value="five">5 ตัวเลือก · 15,625 ชุด</option>
      </select></label>
      <label className="year-picker">เริ่มอันดับ<input inputMode="numeric" value={page} maxLength={7} onChange={e=>setPage(e.target.value.replace(/[^0-9]/g,''))}/></label>
      <button className="alternative-button" disabled={!valid||start===0} onClick={()=>setPage(String(Math.max(1,start-9)))}>ก่อนหน้า</button>
      <button className="alternative-button" disabled={!valid||start+10>=list.length} onClick={()=>setPage(String(start+11))}>ถัดไป</button>
    </div>
    {valid?<div className="pool-list">{Array.from(list.slice(start,start+10),(n,j)=><div key={n}><small>#{format(start+j+1)}</small><b>{number(n)}</b>{pool&&<small>รวม #{format(index.inverse[n])}</small>}</div>)}</div>:<p role="alert">กรอกอันดับ 1 ถึง {format(list.length)}</p>}
  </section>;
}

export function Tracker({report,id,dateLabel}) {
  const [cursor,setCursor]=useState(report.history.length-1);
  const data=report.tracker.find(t=>t.id===id);
  const row=report.history[cursor], result=row.ranks[id];
  const x=i=>10+580*i/Math.max(1,report.total-1);
  const y=rank=>10+rank/1000000*150;
  return <section className="rank-lab">
    <h4>อันดับรางวัลจริงย้อนหลัง · {firstNames[id]}</h4>
    {data?<><p>อันดับเฉลี่ย {format(data.average)} จาก {format(data.total)} งวด · ยิ่งใกล้อันดับ 1 ยิ่งดี · ฐาน 500,000.5</p>
      <div className="rank-graph">
        <svg viewBox="0 0 600 170" role="img" aria-label="อันดับรางวัลจริงรายงวด จุดสูงคืออันดับดีกว่า เส้นประคือค่าเฉลี่ยเมื่อทุกเลขมีโอกาสเท่ากัน">
          <path d="M10 85H590" stroke="var(--yellow)" strokeDasharray="6 5"/>
          {report.history.map((h,i)=>h.ranks[id]&&<circle key={h.date} cx={x(i)} cy={y(h.ranks[id].mid)} r="1.7" fill="var(--mint)"/>)}
          <path d={'M'+x(cursor)+' 5v160'} stroke="var(--yellow)"/>
          {result&&<circle cx={x(cursor)} cy={y(result.mid)} r="4" fill="var(--yellow)"/>}
        </svg>
        <div className="v4-axis"><span>{dateLabel(report.from)}</span><span>ด้านบน = อันดับดีกว่า</span><span>{dateLabel(report.to)}</span></div>
        <input type="range" aria-label="เลื่อนดูอันดับแต่ละงวด" min="0" max={report.total-1} value={cursor} onChange={e=>setCursor(+e.target.value)}/>
        <p aria-live="polite">{dateLabel(row.date)} · ออก {row.actual} · {result?'อันดับ '+format(result.rank)+' · คะแนนเท่ากัน '+format(result.ties)+' ชุด':'ไม่มีอันดับ'}</p>
      </div>
      <p>{data.bound===null?'ข้อมูลไม่ครบทุกงวด งดสรุปนัยสำคัญ':data.bound<=.05?'ผ่านเกณฑ์ย้อนหลังสำหรับอันดับเฉลี่ย ต้องยืนยันกับงวดใหม่':'ยังไม่พบหลักฐานว่าอันดับเฉลี่ยดีกว่าฐานตามเกณฑ์ที่ใช้'}</p>
    </>:<p>ไม่มีอันดับรายงวดสำหรับสูตรนี้</p>}
    <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>งวด</th><th>อันดับเฉลี่ย ↓</th>{cutoffs.map(k=><th key={k}>Top {format(k)}</th>)}<th>ขอบเขต p</th></tr></thead>
      <tbody>{report.tracker.map(t=><tr key={t.id} className={id===t.id?'active-model':''}><th>{firstNames[t.id]}</th><td>{t.total}</td><td>{format(t.average)}</td>
        {t.counts.map((n,j)=><td key={j}>{n} งวด</td>)}<td>{t.bound==null?'—':t.bound.toFixed(4)}</td></tr>)}</tbody></table></div>
    <details className="comparison"><summary>วิธีวัดอันดับและหลักฐานทางสถิติ</summary>
      <p>เทียบคะแนนครบหนึ่งล้านเลข ใช้ลำดับเลขน้อยก่อนเมื่อนับ Top และใช้อันดับกลางของกลุ่มคะแนนเท่ากันเมื่อหาอันดับเฉลี่ย เส้นประคืออันดับเฉลี่ย 500,000.5</p>
      <p>ฐาน Top 100, 1,000, 10,000 และ 100,000 เท่ากับ 0.01%, 0.1%, 1% และ 10% ตามลำดับ</p>
      <p>ใช้ขอบเขตบนแบบ Hoeffding ด้านเดียวภายใต้สมมติฐานว่างวดถัดไปเป็นอิสระและทุกเลขมีโอกาสเท่ากัน ปรับ Bonferroni ตามจำนวนสูตรในรอบนี้ ใช้เกณฑ์ 0.05 กับอันดับเฉลี่ยเท่านั้น ค่านี้เป็นขอบเขตแบบระมัดระวัง ไม่ใช่ค่า p ที่แน่นอน และไม่ครอบคลุมการปรับสูตรจากข้อมูลชุดเดิม</p>
    </details>
  </section>;
}
