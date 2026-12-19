import React,{useState} from 'react';
import {horizons,sources} from './v4.mjs';

export function Horizon({value,onChange}) {
  return <div className="v4-config">
    <label className="year-picker">V4 · จำลองย้อนหลัง
      <select value={value} onChange={e=>onChange(Number(e.target.value))}>
        {horizons.map(n=><option key={n} value={n}>{n} งวด</option>)}
      </select>
    </label>
    <span>กดวิเคราะห์เพื่อคำนวณใหม่ · V4 เปรียบเทียบ 1–20 ปีอัตโนมัติ ส่วน V1–V3 ด้านล่างใช้ปีที่คุณเลือก</span>
  </div>;
}

const rate=(k,n)=>n?k+'/'+n+' · '+(100*k/n).toFixed(1)+'%':'—';
const value=p=>p<.001?'< 0.001':p.toFixed(3);

function Chart({history}) {
  const [key,setKey]=useState('ten');
  const base=key==='ten'?.1:.02;
  const last=history.at(-1)[key], expected=base*history.length;
  const max=Math.max(1,last,expected);
  const y=n=>113-102*n/max;
  return <div className="v4-chart">
    <label className="year-picker">ยอดถูกสะสม
      <select value={key} onChange={e=>setKey(e.target.value)}><option value="ten">Top 10</option><option value="hits">Top 2</option></select>
    </label>
    <p><b>V4 ถูก {last} ครั้ง</b> · เส้นประคือค่าคาดหมาย {expected.toFixed(1)} ครั้ง</p>
    <svg viewBox="0 0 600 120" preserveAspectRatio="none" role="img" aria-label={'จำนวนครั้งที่ถูกสะสมจาก 0 ถึง '+last+' ครั้ง เทียบค่าคาดหมาย '+expected.toFixed(1)}>
      <path d="M0 113H600" stroke="var(--line)"/>
      <path d={'M0 113L600 '+y(expected)} stroke="var(--yellow)" strokeDasharray="6 5" strokeWidth="2"/>
      <polyline points={'0,113 '+history.map((h,i)=>[600*(i+1)/history.length,y(h[key])].join(',')).join(' ')} fill="none" stroke="var(--mint)" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
    </svg>
    <div className="v4-axis"><span>เริ่มจำลอง</span><span>{history.length} งวด</span></div>
  </div>;
}

function Replay({history,dateLabel}) {
  const [model,setModel]=useState('final');
  return <details className="comparison">
    <summary>ตรวจเลขที่ให้ไว้ทีละงวด</summary>
    <label className="year-picker">ดูผลของ
      <select value={model} onChange={e=>setModel(e.target.value)}>{Object.entries(sources).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select>
    </label>
    <div className="table-scroll"><table><thead><tr><th>งวด</th><th>ออกจริง</th><th>ผล</th><th>ชุดหลัก</th><th>อันดับ 3–10</th></tr></thead>
      <tbody>{history.slice().reverse().map(r=>{
        const list=r.groups[model], index=list.indexOf(r.actual);
        return <tr key={r.date}><th>{dateLabel(r.date)}</th><td>{r.actual}</td><td>{!list.length?'ไม่มีอันดับ':index<0?'ไม่ถูก':index<2?'ถูกชุดหลัก':'ถูก Top 10'}</td><td>{list.slice(0,2).join(' ')}</td><td>{list.slice(2).join(' ')}</td></tr>;
      })}</tbody></table></div>
  </details>;
}

export default function Four({report,context,manual,dateLabel}) {
  if(!report) return <p className="honesty-note">V4 ต้องมีอย่างน้อย 61 งวดในคลังถึงวันที่ระบุ ลองใช้วันที่ใหม่ขึ้น</p>;
  const {year,count,top,stats,periods,history,total,requested,simulation:s}=report;
  const signals=s?[s.p2<=.05&&'Top 2',s.p10<=.05&&'Top 10'].filter(Boolean):[];
  return <section className="forecast v4">
    <div className="results-title"><h3>V4 · ผลรวมเลขท้าย 2 ตัว</h3><span>งวดถัดจาก {dateLabel(context.date)}</span></div>
    {manual&&<p>ใช้เลขที่กรอกเองเฉพาะงวดถัดไป</p>}
    <p className="six-verdict" role="status">{!s?'จัดอันดับได้ไม่ครบ จึงยังประเมินหลักฐานไม่ได้':signals.length?'ผ่านเกณฑ์ย้อนหลังเฉพาะ '+signals.join(' และ ')+' · ต้องตรวจซ้ำกับงวดใหม่':'ยังไม่มีหลักฐานเพียงพอว่า V4 ทายได้ดีกว่าโอกาสพื้นฐาน'}</p>
    {top.length?<><div className="v4-picks">{top.slice(0,2).map(row=><article key={row.number}>
      <strong>{row.number}</strong><div>{row.points} คะแนน<br/>ติด Top 10 จาก {Object.keys(row.ranks).length} ใน 4 วิธี</div>
    </article>)}</div>
    <p>อันดับ 3–10</p><div className="pick-line">{top.slice(2).map(row=><span key={row.number}>{row.number}</span>)}</div>
    <details className="comparison"><summary>ที่มาของคะแนนทั้ง 10 เลข</summary>
      <p>แต่ละวิธีให้อันดับ 1 ถึง 10 ได้ 10 ถึง 1 คะแนนตามลำดับ รวมสูงสุด 40 คะแนน เสมอกันเรียงเลขน้อยก่อน วิธีเหล่านี้ใช้ข้อมูลร่วมกัน จำนวนที่เห็นตรงกันจึงไม่ใช่ความน่าจะเป็น</p>
      <div className="table-scroll"><table><thead><tr><th>เลข</th><th>คะแนน</th><th>เห็นตรงกัน</th><th>อันดับของแต่ละวิธี</th></tr></thead><tbody>
        {top.map(row=><tr key={row.number}><th>{row.number}</th><td>{row.points}</td><td>{Object.keys(row.ranks).length}/4</td><td>{Object.entries(row.ranks).map(([id,r])=>sources[id]+' #'+r).join(' · ')}</td></tr>)}
      </tbody></table></div>
    </details></>:<p>ทุกวิธีมีคะแนนเสมอ จึงยังจัดอันดับไม่ได้</p>}
    <h4>เลือกอัตโนมัติ {year} ปี · {count} งวดสำหรับงวดถัดไป</h4>
    <p>ใช้เฉพาะสูตรความถี่เป็นเสียงที่ 4 เลือกจาก Log loss ต่ำสุดใน 30 งวดก่อนช่วงจำลอง แล้วตรึงจำนวนปีไว้</p>
    <details className="comparison"><summary>เปรียบเทียบ 1–20 ปี · {dateLabel(report.selectionFrom)} – {dateLabel(report.selectionTo)}</summary>
      <p>ใช้ข้อมูลเท่าที่มีในคลัง 20 ปีถึงวันที่ระบุ ช่วงยาวอาจมีข้อมูลไม่ครบและให้ผลเหมือนกัน ถ้าเสมอกันเลือกช่วงสั้นกว่า</p>
      <div className="table-scroll"><table><thead><tr><th>ปี</th><th>งวดฝึกต่ำสุด–สูงสุด</th><th>Log loss ↓</th><th>Top 2</th><th>Top 10</th></tr></thead><tbody>
        {periods.map(r=><tr key={r.year} className={r.year===year?'active-model':''}><th>{r.year}{r.year===year?' · เลือก':''}</th><td>{r.min}–{r.max}</td><td>{r.loss.toFixed(5)}</td><td>{rate(r.hits,r.issued)}</td><td>{rate(r.ten,r.issued)}</td></tr>)}
      </tbody></table></div>
    </details>
    <h4>จำลอง {total} งวด · {dateLabel(history[0].date)} – {dateLabel(history.at(-1).date)}</h4>
    {requested!==total&&<p>ขอ {requested} งวด มีข้อมูลพอสำหรับ {total} งวด หลังกัน 60 งวดแรกไว้ฝึกและเลือกปี</p>}
    <p>ทุกเวอร์ชันเริ่มจากคลังเดียวกันและเห็นเฉพาะผลก่อนหน้างวดที่ทาย นับเฉพาะงวดที่ให้เลขได้ ฐาน Top 2 คือ 2% และ Top 10 คือ 10%</p>
    <div className="table-scroll"><table><thead><tr><th>วิธี</th><th>ถูก Top 2</th><th>ถูก Top 10</th><th>พลาด Top 2 ติดต่อกันสูงสุด</th></tr></thead><tbody>
      {['final','v1','v2','v3','auto'].map(id=>{const r=stats[id];return <tr key={id} className={id==='final'?'active-model':''}><th>{sources[id]}</th><td>{rate(r.hits,r.issued)}</td><td>{rate(r.ten,r.issued)}</td><td>{r.longest} งวด</td></tr>;})}
    </tbody></table></div>
    {s&&<Chart history={history}/>}
    <Replay history={history} dateLabel={dateLabel}/>
    {s&&<details className="comparison"><summary>Monte Carlo · จำลองการออกแบบเท่าเทียม 20,000 รอบ</summary>
      <p>จำนวนรอบที่ถูกอย่างน้อยเท่า V4 ใน {total} งวด</p>
      <p>Top 2 · {s.top2.toLocaleString('th-TH')} รอบ · p ปรับแล้ว {value(s.p2)}<br/>Top 10 · {s.top10.toLocaleString('th-TH')} รอบ · p ปรับแล้ว {value(s.p10)}</p>
      <p>ใช้ค่าเริ่มต้นคงที่เพื่อทำซ้ำได้ การจำลองไม่ใช้เลือกเลข ปรับ (จำนวนรอบที่ถึงเกณฑ์ + 1) / 20,001 ด้วยตัวคูณ 8 สำหรับ 2 เกณฑ์และ 4 ระยะจำลอง ผ่านเมื่อ p ≤ 0.05 ไม่ครอบคลุมการลองหลายวันสิ้นสุด และไม่รับรองผลในอนาคต</p>
    </details>}
  </section>;
}
