import React,{useMemo,useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {select75} from './joint75.mjs';
import {matches} from './bias71.mjs';
import './studio78.css';
import './studio80.css';

const notes={
  v82:'ผสมคะแนนรายหลัก V6.7 ก่อนและหลังรู้ผลงวดล่าสุด โดยเลือกสัดส่วนจากช่วงแรกเท่านั้น',
  v80:'ผสมแชมป์รายหลัก 25% กับ V6.7, V7.4 และสูตรผสม V7.8 รวม 75% แล้วปรับตามความสัมพันธ์ของเลขทั้ง 15 คู่ตำแหน่ง',
  champion80:'คัดสูตรที่มี Log loss ต่ำและสม่ำเสมอในช่วงย้อนหลัง 24, 48, 96 และ 192 งวด แยกแต่ละหลัก',
  v67:'เลือกสูตรที่ทำผลงานดีที่สุดแยกทั้ง 6 หลัก แล้วรวมคะแนนเพื่อจัดอันดับเลขหกตัว',
  window78:'เลือกช่วงข้อมูลที่ให้คะแนนดีที่สุดจาก 12, 24, 48, 96, 192 งวดและประวัติทั้งหมด',
  select78:'เฉลี่ย 3 ตัวแปรที่ทำคะแนนดีที่สุดจากความถี่หลายช่วง การเปลี่ยนเลขและความถี่ผิดปกติ',
  genetic78:'ผสมน้ำหนักของ 8 ตัวแปรแล้วคัดชุดน้ำหนักที่เสียคะแนนน้อยที่สุดในแต่ละรุ่น',
  bayes78:'ทดลอง 12 จุดเพื่อเลือกช่วงย้อนหลังและระดับการถ่วงน้ำหนักไปทางฐานเท่ากัน',
  neural78:'เรียนรู้จากตัวแปรความถี่และการเปลี่ยนเลขด้วยโครงข่ายชั้นเดียว 6 หน่วย',
  stack78:'ถ่วงน้ำหนัก 5 โมเดลจากผลทำนาย 3 ช่วงที่แต่ละโมเดลไม่ได้ใช้ฝึก',
  anomaly76:'ปรับน้ำหนักตามความถี่รายหลักที่เบี่ยงจากค่าคาดหมายใน 48 งวดก่อนช่วงที่เว้นไว้',
  v74:'ปรับน้ำหนักแต่ละหลักจากผลย้อนหลัง โดยรวมฐานที่ให้ทุกเลขเท่ากัน'
};
const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const version=id=>id==='v82'?82:id==='v67'?67:id==='v74'?74:id.endsWith('80')?80:id.endsWith('76')?76:78;
const name=id=>[67,74,80,82].includes(version(id))?firstNames[id]:'V7.'+version(id)%10+' · '+firstNames[id];
const format=x=>x.toFixed(6);
const bases=['window78','select78','genetic78','bayes78','neural78'];
const modelIds=['anomaly76','v67','v82','champion80','v80','auto78','stack78',...bases,'v74'];
function saved(key){
  try{return localStorage.getItem('luckyPixel.'+key);}catch{return null;}
}
function remember(key,value){
  try{localStorage.setItem('luckyPixel.'+key,value);return true;}catch{return false;}
}

function availableModels(row){
  return modelIds.filter(k=>{
    const snapshot=row?.['first'+version(k)],top=snapshot?.models?.[k]?.top;
    return snapshot?.after===row?.after&&Array.isArray(top)&&top.length===10&&
      top.every(n=>typeof n==='string'&&/^\d{6}$/.test(n));
  });
}

export function QuickPick({data,dateLabel,stale}){
  const [copied,notify]=useState('');
  const latest=data.draws.at(-1);
  const row=latest&&data.records.find(r=>r.after===latest.date);
  const ids=availableModels(row);
  const preferred=saved('favorite')||saved('last');
  const id=ids.includes(preferred)?preferred:ids[0];
  const top=id&&row['first'+version(id)].models[id].top;
  const warning=!data.integrity?.ok||data.journalError?'รอตรวจสอบประวัติผลสลาก':
    stale?'รอผลล่าสุดก่อนแสดงเลขงวดถัดไป':!top?'กำลังรอเลขคาดการณ์สำหรับงวดใหม่':'';
  async function copy(){
    try{await navigator.clipboard.writeText(top[0]);notify('คัดลอกแล้ว ✓');}
    catch{notify('เลือกเลขเพื่อคัดลอกเอง');}
  }
  return <section className="quickPick">
    {warning?<p role="status">{warning}</p>:<>
      <div className="ticket78">
        <div className="paper78">
          <div className="print78"><b>✦ LUCKY PIXEL</b><span>ถัดจาก {dateLabel(latest.date)}</span></div>
          <div className="quickNumber"><span>เลขคาดการณ์</span><strong>{top[0]}</strong></div>
        </div>
        <div className="stub78 print78"><i aria-hidden="true"/><button onClick={copy} aria-live="polite">{copied||'คัดลอกเลข'}</button></div>
      </div>
      <p>ผลจริงอาจต่างจากเลขคาดการณ์</p>
      <details>
        <summary>ดู Top 10</summary>
        <ol>{top.map((number,i)=><li key={i}><small>{String(i+1).padStart(2,'0')}</small>{number}</li>)}</ol>
      </details>
    </>}
    <a href="#analysis">เลือกสูตรและดูรายละเอียด →</a>
  </section>;
}

function Comparison82({snapshot,dateLabel}){
  const {audit:{n,from,results},train,lag,after,tuning}=snapshot;
  const rate=x=>(100*x/(6*n)).toFixed(2)+'%';
  const [old,current]=results;
  const change=current.one-old.one;
  return <section className="next73">
    <div className="n73-head"><h2>V8.2 เทียบกับ V6.7 เดิม</h2><b>ทดสอบ {n} งวด</b></div>
    <p>ใช้คะแนนก่อนรู้ผลงวดล่าสุด {lag*100}% และหลังรู้ผล {100-lag*100}% · เลือกสัดส่วนจาก {train} งวดแรกที่เปรียบเทียบได้</p>
    <p>ช่วงทดสอบ {dateLabel(from)} – {dateLabel(after)} · ตามคะแนน</p>
    <div className="n73-scroll"><table className="audit74">
      <thead><tr>{['สูตร','ถูก Top 1 รายหลัก','ถูก Top 3 รายหลัก','เลือกซ้ำตำแหน่งเดิม','Log loss','ครบ 6 ตัวใน Top 10'].map(t=><th key={t}>{t}</th>)}</tr></thead>
      <tbody>{results.map(s=><tr key={s.id}><th>{s.id==='v67'?'V6.7':'V8.2'}</th>
        <td>{rate(s.one)}</td><td>{rate(s.three)}</td><td>{rate(s.repeat)}</td><td>{format(s.loss)}</td><td>{s.hits} / {n}</td></tr>)}</tbody>
    </table></div>
    <p>V8.2 ทายอันดับแรก{change===0?'ถูกเท่าเดิม':change>0?'ถูกเพิ่ม '+change+' ตำแหน่ง':'ถูกลดลง '+(-change)+' ตำแหน่ง'} จาก {6*n} ตำแหน่ง · ฐานสุ่ม Top 1 เท่ากับ 10% และ Top 3 เท่ากับ 30%</p>
    <details><summary>วิธีเลือกสัดส่วนและข้อจำกัด</summary>
      <p>เลือก Log loss รายหลักต่ำสุดก่อนเริ่มช่วงทดสอบ แล้วคงสัดส่วนไว้ขณะอัปเดต V6.7 ทีละงวด ฐานเท่ากันทุกเลขให้ค่า {format(Math.log(10))} ยิ่งต่ำยิ่งดี</p>
      <p>{tuning.map(t=>t.lag*100+'% → '+format(t.loss)).join(' · ')}</p>
      <p>เคยดูสถิติรวมของคลังนี้แล้ว ผลย้อนหลังจึงยังต้องยืนยันกับงวดใหม่ในแท็บติดตามผล</p>
    </details>
  </section>;
}

export function Studio78({data,dateLabel,report,open}){
  const [favorite,star]=useState(()=>saved('favorite')||'');
  const [id,choose]=useState(()=>favorite||saved('last')||'anomaly76');
  const [other,compare]=useState('v80');
  const [warning,warn]=useState(false);
  const [index,pick]=useState(0);
  const [spread,diversify]=useState(false);
  const latest=data.draws.at(-1);
  const row=data.records.find(r=>r.after===latest.date);
  const experiment=row?.first78;
  const ids=availableModels(row);
  const chosen=ids.includes(id)?id:ids[0];
  const source=row?.['first'+version(chosen||'')];
  const model=source?.models[chosen];
  const alternate=useMemo(()=>model&&(model.spread??select75(model.groups.map((g,p)=>p?Array(10).fill(g):[g])).spread),
    [chosen,source?.created,latest.date]);
  if(!model)return <p role="status">กำลังเตรียมผลจากคลังล่าสุด</p>;
  const list=spread?alternate:model.top;
  const number=list[index];
  const auditFor=k=>row.first80?.audit.results.some(t=>t.id===k)?row.first80.audit:row['first'+version(k)].audit;
  const scores=k=>auditFor(k)?.results.find(t=>t.id===k);
  const live=k=>data.records.filter(r=>r['evaluation'+version(k)]?.scores?.[k]);
  const hits=k=>live(k).filter(r=>r['evaluation'+version(k)].scores[k].rank<=10).length;
  const stats=scores(chosen);
  const baseline=Math.log(10);
  const desc=chosen==='auto78'?'รอบนี้เลือก'+firstNames[experiment.choice]+' · '+notes[experiment.choice]:notes[chosen];
  function change(k){choose(k);pick(0);warn(!remember('last',k));}
  function toggleFavorite(){
    const next=favorite===chosen?'':chosen;
    star(next);warn(!remember('favorite',next)||!remember('last',chosen));
  }
  const champions=source.choices;
  if(report){
    const duel82=chosen==='v82'||other==='v82';
    const audit=experiment?.audit??row.first80?.audit??row.first76?.audit??row.first74?.audit;
    if(!audit)return <p role="status">ยังไม่มีผลย้อนหลังที่เปรียบเทียบกันได้</p>;
    const same=ids.filter(k=>scores(k)&&auditFor(k).from===audit.from&&auditFor(k).n===audit.n);
    const right=ids.includes(other)&&other!==chosen?other:ids.find(k=>k!==chosen);
    const pair=[chosen,right];
    const pairedAudit=pair.includes('v82')&&pair.includes('v67')?row.first82.audit:null;
    const picks=k=>row['first'+version(k)].models[k].top;
    return <section className="next73">
      {duel82&&row.first82&&<Comparison82 snapshot={row.first82} dateLabel={dateLabel}/>}
      <div className="n73-head"><h2>เทียบเลขงวดถัดไป</h2><b>ถัดจาก {dateLabel(latest.date)}</b></div>
      {right&&<><div className="duel80">{pair.map((k,i)=><div key={i}>
        <b className="mobileName80">{name(k)}</b>
        <select aria-label={i?'สูตรด้านขวา':'สูตรด้านซ้าย'} value={k} onChange={e=>i?compare(e.target.value):change(e.target.value)}>
          {ids.map(key=><option key={key} value={key} disabled={i===1&&key===chosen}>{name(key)}</option>)}
        </select>
        <div className="duelPicks80">{picks(k).map((n,j)=><span key={n} className={picks(pair[1-i]).includes(n)?'common80':''}>
          <small>{j+1}</small>{n}</span>)}</div>
        <p>Log loss · {pairedAudit?format(pairedAudit.results.find(s=>s.id===k).loss)+' ('+pairedAudit.n+' งวด)':pair.includes('v82')?'ช่วงทดสอบต่างกัน':same.includes(k)?format(scores(k).loss):'—'}</p>
      </div>)}</div>
      <p>สีเขียวคือเลขที่ทั้งสองสูตรเลือกเหมือนกัน · {picks(chosen).filter(n=>picks(right).includes(n)).length} จาก 10 ชุด</p></>}
      <h3>เทียบสูตรใน {audit.n} งวดเดียวกัน · {dateLabel(audit.from)} – {dateLabel(latest.date)}</h3>
      {row.first82&&<p>V8.2 ใช้ช่วงทดสอบสั้นกว่า เลือก V8.2 ด้านบนเพื่อดูตารางแยก</p>}
      <p>Log loss ต่อหลักยิ่งต่ำยิ่งดี · ฐานโอกาสเท่ากัน {format(baseline)} · กดชื่อสูตรเพื่อดูเลข</p>
      <div className="n73-scroll"><table className="audit74"><thead><tr>{['สูตร','Log loss','ช่วงแรก','ช่วงกลาง','ช่วงท้าย','ถูก Top 10 ย้อนหลัง','ถูก Top 10 ล่วงหน้า'].map(t=><th key={t}>{t}</th>)}</tr></thead>
        <tbody>{same.sort((a,b)=>scores(a).loss-scores(b).loss).map(k=>{
          const t=scores(k);
          return <tr key={k}><th><button onClick={()=>{change(k);diversify(false);open('next');}}>{name(k)}</button></th>
            <td>{format(t.loss)}</td>{[0,1,2].map(i=><td key={i}>{t.blocks?format(t.blocks[i]):'—'}</td>)}
            <td>{t.hits??t.counts[0]} / {audit.n}</td><td>{live(k).length?hits(k)+' / '+live(k).length:'รอผล'}</td></tr>;
        })}</tbody></table></div>
      {experiment&&<><p>V7.8 เพิ่ม {audit.extra} งวดตั้งแต่ {dateLabel(audit.oldest)} จากคลังเสริมสองแหล่งที่ให้วันที่และเลขตรงกัน ข้อมูลมีช่วงขาดหาย จึงนับระยะตามงวดที่มีในคลัง</p>
        <p>เว้นงวดล่าสุด เลือกสูตรจาก 3 ช่วงย่อย ช่วงละ 24 งวด แล้วประเมินช่วงถัดไปโดยไม่ใช้ผลช่วงนั้นเลือกสูตร แบ่งรายงานเป็น {audit.sizes.join(' / ')} งวด ผลที่ดีกว่าในอดีตยังต้องตรวจซ้ำกับงวดใหม่</p>
        <p>น้ำหนักสูตรผสมรอบนี้ · {experiment.weights.map((x,i)=>firstNames[bases[i]]+' '+(x*100).toFixed(1)+'%').join(' · ')}</p></>}
      <p>ตารางใช้โหมดตามคะแนนทุกสูตร · ขีดหมายถึงไม่มีข้อมูลช่วงนั้น</p>
    </section>;
  }
  return <section className="studio78">
    <div className="bar78">
      <label>สูตรที่ใช้ <select value={chosen} onChange={e=>change(e.target.value)}>{ids.map(k=><option key={k} value={k}>{name(k)}</option>)}</select></label>
      <button className="star80" aria-pressed={favorite===chosen} onClick={toggleFavorite}>{favorite===chosen?'★ สูตรโปรด':'☆ ตั้งเป็นสูตรโปรด'}</button>
      <div>{[false,true].map(flag=><button key={String(flag)} aria-pressed={flag===spread} onClick={()=>{diversify(flag);pick(0);}}>{flag?'ต่างกัน ≥ 3 หลัก':'ตามคะแนน'}</button>)}</div>
    </div>
    {warning&&<p role="status">บันทึกการเลือกในเบราว์เซอร์ไม่ได้ การตั้งค่าจะอยู่แค่หน้านี้</p>}
    {!row.first82&&<p role="status">V8.2 · {data.syncing?'กำลังคำนวณผลเทียบกับ V6.7':'รอผลการคำนวณจากคลังที่มีข้อมูลทั้งก่อนและหลัง 1 ส.ค. 2564'}</p>}
    {!row.first80&&<p role="status">V8.0 · {data.syncing?'กำลังประเมินแชมป์รายหลัก':'รอบันทึกผลหลังซิงก์'}</p>}
    {!experiment&&<p role="status">V7.8 · {data.syncing?'กำลังค้นหาสูตร':'รอการซิงก์และคำนวณด้วย Python'}</p>}
    <div className="split78">
      <div className="ticket78" aria-live="polite">
        <div className="paper78">
          <div className="print78"><b>✦ LUCKY PIXEL</b><span>ชุดที่ {String(index+1).padStart(2,'0')} / 10</span></div>
          <div className="digits78">{[...number].map((d,i)=><div key={i}><small>{places[i]}</small><strong>{d}</strong></div>)}</div>
          <div className="print78"><span>ตรงกับงวดก่อน {matches(number,latest.first)} / 6 หลัก</span><i aria-hidden="true"/></div>
        </div>
        <div className="stub78"><b>{name(chosen)}</b><span>{spread?'คัดให้ทุกคู่ต่างกันอย่างน้อย 3 ตำแหน่ง':desc}</span></div>
      </div>
      <div className="choices78"><div className="print78"><h2>Top 10</h2><span>เลือกชุดเพื่อดูรายละเอียด</span></div>
        <div className="grid78">{list.map((n,i)=><button key={n} aria-pressed={index===i} onClick={()=>pick(i)}>
          <small>{String(i+1).padStart(2,'0')}</small>{n}<span aria-hidden="true">{i===index?'✦':'·'}</span></button>)}</div>
      </div>
    </div>
    <div className="result78">
      <div><small>ผลล่าสุดในคลัง · {dateLabel(latest.date)}</small><b>{latest.first}</b></div>
      <div><small>ถูก Top 10 ย้อนหลัง · {spread&&stats?.spreadHits!=null?'กระจายเลข':'ตามคะแนน'}</small><b>{stats?(spread&&stats.spreadHits!=null?stats.spreadHits:stats.hits??stats.counts[0])+' / '+auditFor(chosen).n+' งวด':'ไม่มีสถิติบันทึกไว้'}</b></div>
      <div><small>ถูก Top 10 ล่วงหน้า · ตามคะแนน</small><b>{live(chosen).length?hits(chosen)+' / '+live(chosen).length+' งวด':'รอผล GLO'}</b></div>
      <button onClick={()=>open('compare')}>เทียบสูตร →</button>
    </div>
    {chosen==='v82'&&<Comparison82 snapshot={source} dateLabel={dateLabel}/>}
    {champions&&<div className="winners80">{champions.map((k,i)=><div key={i}>
      <small>แชมป์หลัก{places[i]}</small><b>{k==='stack78'?name(k):firstNames[k]??k}</b></div>)}</div>}
    <details><summary>น้ำหนักรายหลักของ {number}</summary>
      {chosen==='v80'&&<div className="n73-scroll"><table className="audit74">
        <thead><tr><th>หลัก</th><th>แชมป์</th><th>V6.7</th><th>V7.4</th><th>V7.8 ผสม</th></tr></thead>
        <tbody>{source.weights.map((weights,p)=><tr key={p}><th>{places[p]}</th><td>25%</td>{weights.map((x,j)=>
          <td key={j}>{(75*x).toFixed(1)}%</td>)}</tr>)}</tbody>
      </table><p>สัดส่วนก่อนปรับความสัมพันธ์ข้ามหลัก แชมป์อาจเป็นหนึ่งในสามสูตรที่นำมาผสม</p></div>}
      <div className="weights78">{[...number].map((d,p)=><div key={p}>{places[p]} · {d}<b>{(100*model.groups[p][d]).toFixed(2)}%</b></div>)}</div>
      <p>สูตรนี้ให้คะแนนจากผลคูณน้ำหนักทั้ง 6 หลัก ถ้าคะแนนเสมอกันจะเรียงเลขน้อยก่อน</p>
    </details>
    <p>เลขทดลองสำหรับงวดถัดจาก {dateLabel(latest.date)} · น้ำหนักโมเดลยังไม่ยืนยันโอกาสถูกรางวัล ทุกเลขมีโอกาสเท่ากันหากสุ่มอย่างยุติธรรม</p>
  </section>;
}
