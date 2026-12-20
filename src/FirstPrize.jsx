import React,{useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {candidateName} from './selector-six.mjs';
import {Pool,Explorer,Live63} from './Prize63.jsx';
import {Agreement,Million,Tracker} from './RankLab.jsx';
import {Recency,Championship,Live65} from './Season65.jsx';
import {Audit66,Live66} from './Audit66.jsx';
import {Digits67,Live67} from './Digits67.jsx';
import {Lab68,Live68} from './Lab68.jsx';
import {Lab69,Live69} from './Lab69.jsx';
import {Research70,Live70} from './Research70.jsx';
import {Bias71,Live71,Similarity71} from './Bias71.jsx';
import {Lag72,Live72} from './Lag72.jsx';
import {variants72} from './lag72.mjs';
import {locked} from './stability69.mjs';
import {SIX_MODEL_DESCRIPTIONS} from './six-engine.mjs';

const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const pct=n=>(100*n).toFixed(2)+'%';
const notes={...SIX_MODEL_DESCRIPTIONS,
  v72:'สูตรหลักทดลอง ใช้การกระจายของ V7.0 ก่อนรับผลงวดล่าสุด จึงเว้นหนึ่งงวดทั้งข้อมูลและการปรับน้ำหนัก',
  digit72:'เลือกเว้น 1, 2, 3, 5 หรือ 10 งวดแยกหกตำแหน่งจาก Log loss สะสมก่อนงวดที่ทาย',
  mix72:'ผสม V7.0 จากห้าช่วงเว้นโดยลดน้ำหนักช่วงที่ให้คะแนนคล้ายกันรายหลัก',
  v71:'ตัดงวดล่าสุดออกจากการนับ แยกข้อมูลที่เหลือเป็นสามช่วงไม่ซ้อนกัน แล้วลดความต่างของน้ำหนักรายหลักด้วยฐานเท่ากัน ไม่มีการห้ามเลขซ้ำ',
  v70:'เฉลี่ยน้ำหนักรายหลักแบบเบย์จากห้าสูตรและฐานโอกาสเท่ากัน ปรับน้ำหนักหลังแต่ละงวดจากผลที่ยืนยันแล้ว',
  stable67:'เลือกสูตรรายหลักจากกลุ่มสูตรของ V6.7 รวม V6.7 เอง โดยพิจารณาทั้ง Log loss และความสม่ำเสมอในหลายช่วงเวลา',
  light69:'เฉลี่ยน้ำหนัก Dynamic Recency, Multi-Scale และ V6.7 เท่ากันทั้งสามสูตรในแต่ละหลัก',
  v69:'เลือกแยกแต่ละหลักระหว่าง V6.7 Enhanced และสูตรผสมสามสูตร โดยใช้เฉพาะผลงานก่อนงวดที่ทาย',
  v68:'ผสมสูตรครึ่งชีวิตอัตโนมัติ ผสมสามระยะ ความสัมพันธ์กับงวดก่อน XGBoost และ Random Forest แยกรายหลัก ใช้เฉพาะสูตรที่พร้อมในแต่ละงวด',
  v67:'เลือกสูตรที่ตรงบ่อยที่สุดแยกตามตำแหน่ง แล้วคูณน้ำหนักทั้งหกหลักเพื่อจัดอันดับ',
  multiScale:'เฉลี่ยน้ำหนักรายหลักจากครึ่งชีวิต 3, 24 และ 96 งวดอย่างละหนึ่งในสาม สูตรทดลองนี้แยกจากการเลือกสูตรของ V6.5',
  v65:'เลือกจาก 6 สูตรด้วยอันดับเฉลี่ยของผลจริงและ Log loss รายหลัก เทียบกับฐานโอกาสเท่ากัน ให้น้ำหนักสองเกณฑ์เท่ากัน ใช้เฉพาะผลก่อนงวดที่ทาย',
  dynamic:'เลือกครึ่งชีวิต 3–120 งวดที่ให้ Log loss สะสมต่ำสุดรวมทั้งหกหลัก',
  byDigit:'เลือกครึ่งชีวิต 3–120 งวดที่ให้ Log loss สะสมต่ำสุดแยกแต่ละหลัก',
  hybrid:'ผสมน้ำหนักรายหลักจากครึ่งชีวิต 24 งวด 40% · No-Cross 35% · ช่วงปีอัตโนมัติ 25%',
  v64:'แยกเป็นสามตัวหน้าและสามตัวหลัง ภายในแต่ละกลุ่มใช้หลักแรกช่วยคำนวณหลักถัดไป และสองหลักแรกช่วยคำนวณหลักสุดท้าย ผสมกับน้ำหนัก No-Cross ที่ปรับสัดส่วนแล้ว',
  lagPairs:'เทียบ 15 คู่ตำแหน่งของรางวัลที่หนึ่งงวดก่อนกับข้อมูลอดีต ใช้จำนวนคู่ที่ตรงถ่วงน้ำหนักผลที่ตามมา บวก 15 ต่อเลข',
  lagTriples:'เทียบ 20 กลุ่มสามตำแหน่งของงวดก่อน ใช้จำนวนกลุ่มที่ตรงถ่วงน้ำหนักผลที่ตามมา บวก 10 ต่อเลข',
  tuned:'ลองน้ำหนัก No-Cross 0%, 25%, 50%, 75% และ 100% ที่เหลือใช้ความถี่ปรับเรียบ 10 เลือกแยกหลักด้วย Log loss สะสมก่อนรู้ผลแต่ละงวด',
  v63:'ถ่วงน้ำหนักแยกรายหลักจาก V6.2 แบบไม่ใช้สูตรข้ามหลัก ช่วงปีอัตโนมัติ สูตรผสมเดิม งวดใหม่ 24 งวด และโมเดลต้นไม้ที่พร้อมใช้',
  noCross:'เลือกสูตรแยกแต่ละหลักตามกติกา V6.2 โดยตัดตัวเลือกความสัมพันธ์ข้ามหลักออก',
  v62:'แต่ละหลักเลือกสูตรที่มี Log loss เฉลี่ยต่ำสุดจากผลก่อนหน้าอย่างน้อย 30 งวด รวมสูตรความถี่ย้อนหลัง 1–20 ปี',
  auto:'เลือกจำนวนปีย้อนหลัง 1–20 ปีแยกแต่ละหลัก โดยใช้ความถี่ปรับเรียบ 10 ถ้าข้อมูลไม่ครบใช้เท่าที่มี',
  cross:'ดูว่าตัวเลขในอีก 5 หลักของงวดก่อนตรงกับอดีตบ่อยแค่ไหน แล้วถ่วงน้ำหนักเลขที่ตามมาในหลักเป้าหมาย บวก 20 ต่อเลข',
  pairs:'จับคู่แสน–หมื่น พัน–ร้อย และสิบ–หน่วย นับเลข 00–99 ในแต่ละคู่ บวก 5 ทุกคู่แล้วคูณน้ำหนักทั้งสามคู่ ตารางด้านล่างแสดงน้ำหนักแยกรายหลัก',
  forest:'Random Forest แยก 6 หลัก เรียนรู้จากเลขรางวัลที่หนึ่งและเลขท้าย 2 ตัวของงวดก่อน ฝึกใหม่ทุก 24 งวด',
  xgb:'XGBoost แยก 6 หลัก เรียนรู้จากเลขรางวัลที่หนึ่งและเลขท้าย 2 ตัวของงวดก่อน ฝึกใหม่ทุก 24 งวด',
  combined:'ผสมรายหลักจากสูตรผสมเดิม 50% กับ Random Forest และ XGBoost อย่างละ 25% แล้วคูณน้ำหนักทั้ง 6 หลัก'};
function Matrix({positions,counts}) {
  const [cell,setCell]=useState([0,0]);
  const [p,d]=cell;
  return <>
    <h4>น้ำหนักเลข 0–9 แยกตามตำแหน่ง</h4>
    <p>สีเข้มเมื่อน้ำหนักสูงขึ้น · แตะช่องเพื่อดูจำนวนครั้งที่เคยออก</p>
    <div className="position-map">
      <span/>{places.map(name=><b key={name}>{name}</b>)}
      {Array.from({length:10},(_,digit)=><React.Fragment key={digit}>
        <b>{digit}</b>{positions.map((row,j)=>{
          const weight=row[digit];
          const level=weight<.06?0:weight<.09?1:weight<.11?2:weight<.14?3:4;
          return <button key={j} type="button" aria-label={'หลัก'+places[j]+' เลข '+digit+' น้ำหนัก '+pct(weight)}
            aria-pressed={j===p&&digit===d} onClick={()=>setCell([j,digit])} data-tone={level}>{(weight*100).toFixed(1)}%</button>;
        })}
      </React.Fragment>)}
    </div>
    <p aria-live="polite">หลัก{places[p]} · เลข {d} เคยออก {counts[p][d]} ครั้ง · น้ำหนัก {pct(positions[p][d])}</p>
  </>;
}

export function FirstPrize({result,dateLabel,rejectedCache}) {
  const r=result.firstReport;
  const [choice,setChoice]=useState(r?.defaultId);
  const [spread,setSpread]=useState(false);
  const [research,setResearch]=useState(false);
  if(!r) return <p className="honesty-note">ต้องมีอย่างน้อย 61 งวด ลองเลือกวันที่ใหม่ขึ้น</p>;
  const {positions}=r.variants[choice];
  const is72=variants72.includes(choice);
  const canSpread=is72||['v62','v67','v71'].includes(choice);
  const varied=canSpread&&spread;
  const top=varied?r.variants[choice].spread:r.variants[choice].top;
  const spreadHits=is72?r.history.filter(h=>h.metrics72?.[choice]?.spreadHit).length:choice==='v71'?r.lab71.spread?.ten:choice==='v67'?r.digits67.variedHits:r.spreadHits;
  const row=r.results.find(t=>t.id===choice);
  const base=r.results.find(t=>t.id==='uniform');
  return <section className="forecast prize">
    <div className="results-title"><h3>รางวัลที่หนึ่ง · งวดถัดจาก {dateLabel(result.context.date)}</h3><span>V7.2.1</span></div>
    <div className="rank-controls" role="group" aria-label="รูปแบบการดูผล">
      <button className="alternative-button" aria-pressed={!research} onClick={()=>setResearch(false)}>ทั่วไป</button>
      <button className="alternative-button" aria-pressed={research} onClick={()=>setResearch(true)}>วิจัย · ดูอันดับครบล้านชุด</button>
    </div>
    <p className="six-verdict">{r.results[0].id==='uniform'?'ฐานโอกาสเท่ากันได้ Log loss ต่ำสุด ยังไม่พบสูตรที่ให้คะแนนดีกว่าฐานในช่วงนี้':'สูตรที่ได้ Log loss ต่ำสุดในช่วงนี้คือ '+firstNames[r.results[0].id]+' · ยังต้องตรวจผลกับงวดใหม่'}</p>
    {result.manual&&<p>ผลที่กรอกต่างจากคลัง งวดถัดไปจึงใช้ได้เฉพาะสูตรสถิติ ส่วนผลย้อนหลังใช้ข้อมูลที่ยืนยันแล้ว</p>}
    <label className="year-picker">สูตรทดลอง
      <select value={choice} onChange={e=>{setChoice(e.target.value);setSpread(false);}}>{Object.keys(r.variants).map(id=><option key={id} value={id}>{firstNames[id]}</option>)}</select>
    </label>
    <p>{notes[choice]}</p>
    {['v64','tuned'].includes(choice)&&<p>สัดส่วน No-Cross จากแสนถึงหน่วย · {r.shares.map(s=>s*100+'%').join(' / ')}</p>}
    {(choice==='v62'||choice==='auto')&&<div className="table-scroll"><table><thead><tr><th>หลัก</th><th>เลขนำ</th><th>สูตรที่ใช้</th><th>ช่วงปีที่ดีที่สุดในกลุ่มความถี่</th></tr></thead><tbody>
      {r.picks.map((pick,j)=><tr key={j}><th>{places[j]}</th><td>{top[0]?.number[j]??'—'}</td><td>{choice==='auto'?notesLabel(pick.year):candidateName(pick.id,firstNames)}</td><td>{pick.year} ปี</td></tr>)}
    </tbody></table></div>}
    {canSpread&&<label className="year-picker">จัด 10 ชุด
      <select value={spread?'spread':'score'} onChange={e=>setSpread(e.target.value==='spread')}>
        <option value="score">คะแนนสูงสุด</option><option value="spread">{choice==='v62'?'กระจายเลขทุกหลัก':'กระจายจาก Top 100'}</option>
      </select>
    </label>}
    {top.length>0&&<>
      <div className="prize-lead"><div><h4>ชุดหลักทดลอง</h4><strong>{top[0].number}</strong></div>
        <div>ถูกครบ 6 ตัว · ชุดหลัก<b>{row.exact} / {row.issued} งวด</b></div>
        <div>ถูกครบ 6 ตัว · {varied?'10 ชุดกระจาย':'Top 10'}<b>{varied?spreadHits:row.ten} / {row.issued} งวด</b></div></div>
      {varied?<p>{is72?'คงชุดแรก เลือกชุดที่ต่างกันจาก Top 100 โดยใช้คะแนนอย่างน้อย 95% ของอันดับสิบ':choice==='v71'?'คงชุดแรก แล้วเลือกจาก Top 100 โดยให้ต่างจากชุดที่ใกล้ที่สุดมากที่สุด เสมอเลือกชุดที่เพิ่มเลขใหม่รายหลัก แล้วจึงใช้อันดับเดิม':choice==='v67'?'คงชุดแรก แล้วเลือกจาก Top 100 ทีละชุดโดยให้ครอบคลุมเลขใหม่ตามตำแหน่งมากที่สุด เสมอใช้ชุดอันดับดีกว่า':'แต่ละหลักใช้เลข 0–9 อย่างละหนึ่งครั้ง เริ่มจากชุดคะแนนสูงสุด'} · การกระจายไม่เพิ่มโอกาสถูกเมื่อทุกเลขเท่าเทียมกัน</p>:<p>เรียงตามคะแนนสูตร เสมอกันเรียงเลขน้อยก่อน · น้ำหนักไม่ใช่โอกาสถูกที่ยืนยันแล้ว</p>}
      <div className="pick-line">{top.map((t,i)=><span key={t.number} className={i===0?'primary-pick':''}>{t.number}</span>)}</div>
      <Similarity71 top={top} previous={result.context.first} positions={positions}/>
      <Agreement report={r} top={top}/>
      {choice==='v64'&&<p>คะแนนชุดคิดจากน้ำหนักของสองกลุ่มสามหลัก ตารางรายหลักแสดงผลรวมน้ำหนักของเลขเดียวกันในแต่ละตำแหน่ง</p>}
      <details className="comparison"><summary>คะแนนและที่มาของแต่ละชุด</summary>
        {top.map(({number,score})=><div key={number}><b>{number} · น้ำหนัก {(score*100).toFixed(7)}%</b>
          <p>{[...number].map((digit,j)=>places[j]+' '+digit+' ออก '+r.counts[j][digit]+' ครั้ง ('+pct(positions[j][+digit])+')').join(' · ')}</p></div>)}
      </details>
    </>}
    {!top.length&&<p>ทุกเลขมีน้ำหนักเท่ากัน จึงยังไม่มีอันดับสำหรับงวดถัดไป</p>}
    {!varied&&<Recency report={r} id={choice}/>}
    {research&&<>
    <Lag72 report={r} dateLabel={dateLabel} choice={choice} choose={id=>{setChoice(id);setSpread(false);}}/>
    <Bias71 report={r} previous={result.context.first} choose={(id,mode)=>{setChoice(id);setSpread(mode);}}/>
    <Research70 report={r} dateLabel={dateLabel} rejectedCache={rejectedCache}/>
    {choice==='v67'&&<Digits67 report={r}/>}
    {choice==='v68'&&<Lab68 report={r} dateLabel={dateLabel}/>}
    {locked.includes(choice)&&<Lab69 report={r} id={choice}/>}
    <Championship report={r}/>
    {r.audit&&<Audit66 report={r} dateLabel={dateLabel}/>}
    {top.length>0&&<Million key={choice} report={r} id={choice}/>}
    <Tracker report={r} id={choice} dateLabel={dateLabel}/>
    <Pool key={'pool'+choice} report={r} id={choice} dateLabel={dateLabel}/>
    <Explorer report={r} choice={choice} dateLabel={dateLabel}/>
    <Matrix key={choice} positions={positions} counts={r.counts}/>
    <Review report={r} choice={choice} dateLabel={dateLabel}/>
    <h4>เปรียบเทียบ {r.results.length} วิธี · {r.total} งวด</h4>
    <p>{dateLabel(r.from)} – {dateLabel(r.to)} · เริ่มจาก 60 งวดแรก ทายทีละงวดโดยใช้ผลก่อนหน้าเท่านั้น</p>
    {row.issued>0&&<><p>ชุดหลักถูกตรงตำแหน่ง {row.correct}/{row.issued*6} หลัก ({pct(row.correct/(row.issued*6))}) · โอกาสพื้นฐานรายหลัก 10%</p>
      <div className="pick-line">{row.hits.map((k,j)=><span key={j}>{places[j]} {pct(k/row.issued)}</span>)}</div>
      <p>จำนวนงวดแยกตามหลักที่ตรงพอดี · {row.matched.map((v,i)=>i+' หลัก '+v+' งวด').join(' · ')}</p></>}
    <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>Log loss ↓</th><th>ตรงตำแหน่ง</th><th>ครบ 6 ตัว</th><th>ครบใน Top 10</th></tr></thead><tbody>
      {r.results.map(t=><tr key={t.id} className={choice===t.id?'active-model':''}><th>{firstNames[t.id]}</th><td>{t.loss.toFixed(6)}</td><td>{t.issued?pct(t.correct/(6*t.issued)):'—'}</td><td>{t.issued?t.exact+' / '+t.issued:'—'}</td><td>{t.issued?t.ten+' / '+t.issued:'—'}</td></tr>)}
    </tbody></table></div>
    <p>ตารางใช้โหมดคะแนนสูงสุด · Log loss ของเลขจริงหาร 6 ยิ่งต่ำยิ่งดี · ฐานเท่ากัน {base.loss.toFixed(6)} ไม่จัดอันดับชุดเลข · โอกาสถูกครบ 6 ตัวต่อชุด 1 ในล้าน การตรงบางหลักไม่นับเป็นรางวัลที่หนึ่ง</p>
    </>}
  </section>;
}
const notesLabel=y=>'ความถี่ '+y+' ปี';
function Review({report,choice,dateLabel}) {
  const [minimum,setMinimum]=useState(3);
  const selected=report.results.find(r=>r.id==='v62');
  const rows=report.history.flatMap(h=>{
    const number=h.primary[choice];
    if(!number) return [];
    const missed=places.map((_,i)=>i).filter(i=>number[i]!==h.actual[i]);
    return missed.length<=6-minimum?[{...h,number,missed}]:[];
  });
  return <>
    <details className="comparison"><summary>งวดที่ทายตรงหลายหลัก · {firstNames[choice]}</summary>
      <label className="year-picker">ตรงอย่างน้อย <select value={minimum} onChange={e=>setMinimum(+e.target.value)}>{[3,4,5,6].map(n=><option key={n} value={n}>{n} หลัก</option>)}</select></label>
      <p>พบ {rows.length} งวด · เทียบชุดหลักกับผลจริงตามตำแหน่ง</p>
      {rows.map(r=><details key={r.date}><summary>{dateLabel(r.date)} · ทาย {r.number} · ออก {r.actual} · ตรง {6-r.missed.length} หลัก</summary>
        {r.missed.map(p=><p key={p}>หลัก{places[p]} ทาย {r.number[p]} ออก {r.actual[p]} · สูตรที่ตรงในหลักนี้ {Object.keys(r.primary).filter(id=>r.primary[id][p]===r.actual[p]).map(id=>firstNames[id]).join(' · ')||'ไม่มี'}</p>)}
      </details>)}
    </details>
    <details className="comparison"><summary>ผลเมื่อถอดตัวเลือกออกทีละสูตร · V6.2</summary>
      <p>เทียบกับสูตรเต็มที่ตรง {selected.correct} ตำแหน่ง · ค่าบวกแปลว่าถอดแล้วตรงมากขึ้น ถอดเฉพาะตัวเลือกโดยตรง สูตรผสมอื่นยังคงเดิม</p>
      <div className="table-scroll"><table><thead><tr><th>ถอดออก</th><th>ตรงตำแหน่ง</th><th>ผลต่าง</th><th>Log loss ↓</th></tr></thead><tbody>
        {report.ablation.map(a=><tr key={a.id}><th>{firstNames[a.id]}</th><td>{a.correct}/{a.n}</td><td>{a.correct>selected.correct?'+':''}{a.correct-selected.correct}</td><td>{a.loss.toFixed(6)}</td></tr>)}
      </tbody></table></div>
    </details>
  </>;
}

export function FirstJournal({records=[],dateLabel}) {
  const entries=records.filter(r=>r.first62);
  const totals={};
  for(const r of entries) {
    if(!r.actual || r.excluded || r.excluded62) continue;
    for(const [id,list] of Object.entries(r.first62.groups)) {
      if(!list.length) continue;
      const t=totals[id]??={id,n:0,hits:0,ten:0,correct:0};
      t.n++;
      t.hits+=Number(list[0]===r.actual.first);
      t.ten+=Number(list.includes(r.actual.first));
      t.correct+=[...list[0]].filter((d,p)=>d===r.actual.first[p]).length;
    }
  }
  const rows=records.filter(r=>r.firstV6);
  const settled=rows.filter(r=>r.actual&&!r.excluded&&!r.firstExcluded);
  const hits=n=>settled.filter(r=>r.firstV6.groups[r.firstV6.model].slice(0,n).includes(r.actual.first)).length;
  const current=records.filter(r=>r.first64).map(r=>({...r,first63:r.first64,excluded63:r.excluded64}));
  return <section className="forecast"><Live72 records={records} dateLabel={dateLabel}/><Live71 records={records} dateLabel={dateLabel}/><Live70 records={records} dateLabel={dateLabel}/><Live69 records={records} dateLabel={dateLabel}/><Live68 records={records} dateLabel={dateLabel}/><Live67 records={records} dateLabel={dateLabel}/><Live66 records={records} dateLabel={dateLabel}/><Live65 records={records} dateLabel={dateLabel}/><Live63 records={current} version="6.4" dateLabel={dateLabel}/><Live63 records={records} dateLabel={dateLabel}/><h3>บันทึกเดิม V6.2</h3>
    {Object.keys(totals).length?<div className="table-scroll"><table><thead><tr><th>สูตร</th><th>ครบชุดหลัก</th><th>ครบใน 10 ชุด</th><th>ตรงตำแหน่ง</th></tr></thead><tbody>
      {Object.values(totals).sort((a,b)=>b.hits/b.n-a.hits/a.n||b.ten/b.n-a.ten/a.n).map(t=><tr key={t.id}><th>{firstNames[t.id]}</th><td>{t.hits}/{t.n}</td><td>{t.ten}/{t.n}</td><td>{pct(t.correct/(6*t.n))}</td></tr>)}
    </tbody></table></div>:<p>รอผล GLO งวดถัดไป นับเฉพาะรายการที่บันทึกก่อนวันออกรางวัล</p>}
    {entries.map(({after,first62:v,actual,excluded62,excluded})=><details key={after} className="comparison">
      <summary>ถัดจาก {dateLabel(after)} · {excluded62||excluded?'ไม่นับ':actual?'ออก '+actual.first:'รอผล GLO'}</summary>
      <p>บันทึก {new Date(v.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p>
      {Object.entries(v.groups).map(([id,list])=><p key={id}>{firstNames[id]} · {list.join(' ')||'ไม่จัดอันดับ'}</p>)}
    </details>)}
    <h3>บันทึกเดิม V6.1</h3>
    <p>{settled.length?'ถูกชุดหลัก '+hits(1)+'/'+settled.length+' งวด · ถูกใน Top 10 '+hits(10)+'/'+settled.length+' งวด':'ยังไม่มีงวดที่ตรวจผลได้'}</p>
    {rows.map(({after,firstV6:v,actual,firstExcluded,excluded})=><details key={after} className="comparison">
      <summary>ถัดจาก {dateLabel(after)} · {firstExcluded||excluded?'ไม่นับ':actual?'ออก '+actual.first:'รอผล GLO'}</summary>
      <p>บันทึก {new Date(v.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})} · สูตรหลัก {firstNames[v.model]}</p>
      {Object.entries(v.groups).map(([id,numbers])=><p key={id}>{firstNames[id]} · {numbers.join(' ')||'ไม่จัดอันดับ'} {actual&&!excluded&&!firstExcluded&&numbers.includes(actual.first)?'(ถูกอันดับ '+(numbers.indexOf(actual.first)+1)+')':''}</p>)}
    </details>)}</section>;
}
