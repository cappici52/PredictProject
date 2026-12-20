import React,{useEffect,useState} from 'react';
import {consensus73,latestSource} from './consensus73.mjs';
import {firstNames} from './first-prize.mjs';
import {matches} from './bias71.mjs';
import {rivals} from './lag72.mjs';
import './next73.css';
const Audit74=React.lazy(()=>import('./Audit74.jsx').then(m=>({default:m.Audit74})));
import {Joint75} from './Joint75.jsx';
const Research76=React.lazy(()=>import('./Research76.jsx').then(m=>({default:m.Research76})));
const Evidence77=React.lazy(()=>import('./Evidence77.jsx').then(m=>({default:m.Evidence77})));
import {Studio78} from './Studio78.jsx';
import {track79} from './tracker79.mjs';
import './tracker79.css';
const Tracker79=React.lazy(()=>import('./Tracker79.jsx').then(m=>({default:m.Tracker79})));
const Digits81=React.lazy(()=>import('./Digits81.jsx'));
const Signal83=React.lazy(()=>import('./Signal83.jsx'));

const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const percent=x=>(100*x).toFixed(2)+'%';

export function Next73({data,dateLabel}){
  const [tab,open]=useState('next');
  const [signal,showSignal]=useState(false);
  const [legacy,select]=useState('76');
  if(!data)return null;
  const source=latestSource(data);
  const models=track79(data);
  const alerts=models.filter(m=>m.firstSignal);
  const previous=data.draws.at(-1)?.first;
  return <>
    {!!alerts.length&&<div className="alert79" role="status">มี {alerts.length} สูตรผ่านเกณฑ์ Top 10 จากผลล่วงหน้าแล้ว ยังไม่ยืนยันโอกาสงวดถัดไป <button onClick={()=>open('tracker')}>ดูผลทดสอบ</button></div>}
    <div className="tabs78">{Object.entries({next:'งวดถัดไป',digits:'รายหลัก',compare:'เทียบสูตร',tracker:'ติดตามผล',evidence:'หลักฐาน',legacy:'สูตรเดิม'}).map(([k,title])=>
      <button key={k} aria-pressed={tab===k} onClick={()=>open(k)}>{title}</button>)}</div>
    {tab==='digits'&&source&&<React.Suspense fallback={<p>กำลังเปิดผลรายหลัก…</p>}>
      <div className="bar78"><div>
        <button aria-pressed={!signal} onClick={()=>showSignal(false)}>สถิติรายหลัก</button>
        <button aria-pressed={signal} onClick={()=>showSignal(true)}>V8.3 · ตรวจสัญญาณ</button>
      </div></div>
      {signal?<Signal83 report={data.records.find(r=>r.after===data.draws.at(-1).date)?.first83}
        models={models} dateLabel={dateLabel}/>:<Digits81 data={data} dateLabel={dateLabel}/>}
    </React.Suspense>}
    {tab==='tracker'&&<React.Suspense fallback={<p>กำลังโหลดการติดตามผล…</p>}><Tracker79 models={models} dateLabel={dateLabel}/></React.Suspense>}
    {!source&&tab!=='tracker'&&<p role="status">{data.journalError||!data.integrity?.ok?'พักการวิเคราะห์จนกว่าจะตรวจสอบประวัติสำเร็จ':'รอข้อมูลทั้ง 7 สูตรสำหรับงวดล่าสุด'}</p>}
    {source&&['next','compare'].includes(tab)&&<Studio78 key={source.after} data={data} dateLabel={dateLabel} report={tab==='compare'} open={open}/>}
    {tab==='evidence'&&<React.Suspense fallback={<p>กำลังโหลดผลทดสอบ…</p>}>
      <Evidence77 records={data.records} dateLabel={dateLabel}/>
    </React.Suspense>}
    {source&&tab==='legacy'&&<>
      <div className="bar78"><label>เลือกเวอร์ชัน <select value={legacy} onChange={e=>select(e.target.value)}>
        {['76','75','74','73'].map(v=><option key={v} value={v}>V7.{v[1]}</option>)}
      </select></label></div>
      {legacy==='76'&&<React.Suspense fallback={<p>กำลังโหลด V7.6…</p>}><Research76 data={data} dateLabel={dateLabel}/></React.Suspense>}
      {legacy==='75'&&<Joint75 data={data} dateLabel={dateLabel}/>}
      {legacy==='73'&&<Forecast key={[source.after,source.created,previous].join('/')} source={source} previous={previous} date={dateLabel(source.after)}/>}
      {legacy==='74'&&<React.Suspense fallback={<p>กำลังโหลด V7.4…</p>}><Audit74 data={data} source={source} dateLabel={dateLabel}/></React.Suspense>}
    </>}
  </>;
}

function Forecast({source,previous,date}){
  const [result]=useState(()=>consensus73(source,previous));
  const [spread,setSpread]=useState(false);
  const [index,select]=useState(0);
  const [pos,focus]=useState(0);
  const [lookup,setLookup]=useState('');
  const [inverse,setInverse]=useState(null);
  useEffect(()=>{
    if(!result?.top.length)return;
    const worker=new Worker(new URL('./million.worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{setInverse(data.inverse||false);worker.terminate();};
    worker.onerror=()=>{setInverse(false);worker.terminate();};
    worker.postMessage({groups:result.groups,positions:result.groups});
    return ()=>worker.terminate();
  },[result]);
  if(!result?.top.length)return <p>{result?'น้ำหนักเท่ากันทุกชุด จึงไม่มีอันดับเด่น':'ตรวจสอบน้ำหนักทั้ง 7 สูตรไม่ได้'}</p>;
  const {groups,top,votes,shares}=result;
  const list=spread?result.spread:top;
  const {number,rank,score}=list[index];
  const closest=list.filter(x=>x.number!==number).sort((a,b)=>matches(number,b.number)-matches(number,a.number))[0];
  const leaders=votes[pos][+number[pos]];
  const changed=places.filter((_,p)=>number[p]!==top[0].number[p]);
  return <section className="next73">
    <div className="n73-head">
      <div><h2>รางวัลที่ 1 · งวดถัดไป</h2>อิงผล {date} · {previous}</div>
      <b>V7.3 / 7 สูตร</b>
    </div>
    <div className="n73-main">
      <div aria-live="polite">
        <strong>ชุดที่ {index+1} · อันดับตามคะแนน #{rank}</strong>
        <div className="n73-digits">{[...number].map((d,p)=><button key={p} aria-pressed={pos===p} onClick={()=>focus(p)}>
          <small>{places[p]}</small><b>{d}</b><small>{votes[p][d].length}/7</small>
        </button>)}</div>
        <p>แตะหลักเพื่อดูสูตรที่ให้เลขนี้สูงสุด · นับคะแนนเสมอร่วมด้วย</p>
        <p>หลัก{places[pos]} เลข {number[pos]} มีน้ำหนัก {percent(groups[pos][number[pos]])} · {leaders.length?leaders.map(id=>firstNames[id]).join(' / '):'ไม่มีสูตรให้เป็นอันดับหนึ่ง'}</p>
      </div>
      <div>
        <div className="n73-switch"><strong>Top 10</strong>{['ตามคะแนน','กระจายเลข'].map((name,i)=>
          <button key={name} aria-pressed={spread===!!i} onClick={()=>{setSpread(!!i);select(0);}}>{name}</button>)}</div>
        <div className="n73-list">{list.map((item,i)=><button key={item.number} aria-pressed={index===i} onClick={()=>select(i)}>
          <small>{String(i+1).padStart(2,'0')}</small> {item.number}
        </button>)}</div>
        <p>{spread?'เลือกจาก 100 อันดับแรกที่คะแนนถึง 95% ของอันดับ 10 โดยลดจำนวนหลักที่ตรงกับงวดก่อนและชุดที่เลือกไปแล้ว':'คูณน้ำหนักทั้ง 6 หลัก เรียงจากมากไปน้อย ถ้าคะแนนเท่ากันจะเรียงเลขน้อยก่อน'}</p>
      </div>
    </div>
    <div className="n73-info" aria-live="polite">
      <strong>{number}</strong> · คะแนนเทียบอันดับหนึ่ง {percent(score/top[0].score)} · {changed.length?'ต่างจากอันดับหนึ่งที่หลัก'+changed.join(' / '):'ได้ค่าสูงสุดทุกหลัก'}
      <br/>ตรงกับงวดก่อน {matches(number,previous)}/6 หลัก · ใกล้กับ {closest.number} ที่สุดในชุดนี้ ({matches(number,closest.number)}/6 หลัก)
    </div>
    <details>
      <summary>น้ำหนักเลข 0–9 ทั้ง 6 หลัก · ดูสัดส่วนของแต่ละสูตร</summary>
      <div className="n73-scroll"><table><thead><tr><th>หลัก</th>{groups[0].map((_,d)=><th key={d}>{d}</th>)}</tr></thead>
        <tbody>{groups.map((row,p)=><tr key={p}><th>{places[p]}</th>{row.map((w,d)=>
          <td key={d} className={+number[p]===d?'chosen':''} style={{backgroundColor:'rgba(145,213,126,'+(.04+.32*(w-Math.min(...row))/(Math.max(...row)-Math.min(...row)||1))+')'}}>{percent(w)}</td>)}</tr>)}</tbody>
      </table></div>
      <p>สีเข้มถึงสว่างตามน้ำหนักต่ำถึงสูงในแต่ละแถว กรอบเหลืองคือเลขที่เลือก</p>
      <p>ลดสัดส่วนสูตรที่ให้น้ำหนักคล้ายกันก่อนเฉลี่ยรายหลัก · หลัก{places[pos]}</p>
      {rivals.map((id,i)=><div key={id}>{firstNames[id]} · {percent(shares[pos][i])}</div>)}
    </details>
    <label className="n73-search">ค้นอันดับจาก 1,000,000 ชุด
      <input inputMode="numeric" maxLength={6} placeholder="เลข 6 หลัก" value={lookup} onChange={e=>setLookup(e.target.value.replace(/\D/g,''))}/>
      <output>{inverse===false?'ค้นอันดับไม่ได้':!inverse?'กำลังจัดอันดับ…':lookup.length===6?'อันดับ '+inverse[+lookup].toLocaleString('en-US'):'พร้อมค้นหา'}</output>
    </label>
    <p>ผลทดลอง V7.3 แยกจากการแข่งขัน V7.2 · น้ำหนักโมเดลยังไม่ยืนยันโอกาสถูกรางวัล หากสุ่มอย่างยุติธรรมทุกเลขมีโอกาสเท่ากัน</p>
  </section>;
}
