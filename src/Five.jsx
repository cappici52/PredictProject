import React,{useState} from 'react';
import {names} from './v5.mjs';

function Picks({values}) {
  return <div className="pick-line">{values.map(n=><span key={n}>{n}</span>)}{!values.length&&'ยังจัดอันดับไม่ได้'}</div>;
}

export function Five({result,dateLabel}) {
  const [selected,setSelected]=useState(null);
  const r=result.v5;
  if(!r) return <p className="honesty-note">V5 ต้องมีอย่างน้อย 61 งวด ลองใช้วันที่ใหม่ขึ้น หรือเปิดเมนูสูตรเดิม</p>;
  const groups=Object.entries(r.groups).filter(([,numbers])=>numbers.length);
  const votes=Array.from({length:100},(_,i)=>{
    const number=String(i).padStart(2,'0');
    return {number,ids:groups.filter(([,numbers])=>numbers.includes(number)).map(([id])=>id)};
  });
  const chosen=votes[Number(selected??r.top2[0]??0)];
  return <section className="forecast five">
    <div className="results-title"><h3>V5 · งวดถัดจาก {dateLabel(result.context.date)}</h3><span>{r.total} งวดจำลอง</span></div>
    {!r.trees&&<p className="manual-note">{result.manual?'กรอกผลเอง จึงเว้นโมเดลต้นไม้สำหรับงวดนี้':'ไม่มีผลโมเดลต้นไม้สำหรับงวดนี้ · ดูสถานะด้านบน'}</p>}
    <div className="dual">
      {[[r.top2,r.short,'Top 2','hits'],[r.top10,r.wide,'Top 10','ten']].map(([values,id,title,key])=><article key={title}>
        <h4>{title} · {names[id]||'ยังไม่มีสูตร'}</h4><Picks values={values}/>
        {id&&<p>สูตรนี้เคยถูก {r.training[id][key]} จาก {r.training[id].issued} งวดที่ให้เลขได้</p>}
      </article>)}
    </div>
    <p>เลือกสูตรแยกกัน เลขสองชุดจึงอาจไม่ซ้ำกัน ผลย้อนหลังยังไม่ยืนยันความได้เปรียบในงวดใหม่</p>
    <p className="six-verdict">V5 ย้อนหลัง · Top 2 ถูก {r.stats.v5.hits}/{r.stats.v5.issued} งวด · Top 10 ถูก {r.stats.v5.ten}/{r.stats.v5.issued} งวด · <a href="#lab">เทียบทุกสูตร</a></p>
    <details className="comparison"><summary>เลือกสูตรอย่างไร</summary><p>เริ่มวัดผลงานสูตรตั้งแต่งวดที่ 31 ใช้เฉพาะสูตรที่ให้เลขได้อย่างน้อย 15 ครั้ง ปรับอัตราถูกเข้าหาค่าพื้นฐานโดยเพิ่มน้ำหนักเทียบเท่า 50 งวด แล้วเลือกค่าสูงสุดแยกตามเป้าหมาย เสมอกันใช้ลำดับสูตรคงที่</p>
      <p>สูตรเบย์ผสมความถี่รายหลักที่ปรับเรียบ 10 กับค่าเฉลี่ยความถี่ 1, 5, 10 และ 20 ปี โดยลองน้ำหนักเบย์ 25% กับ 75% ส่วนโมเดลต้นไม้ใช้เลขงวดก่อนทั้ง 8 หลัก ฝึกใหม่ทุก 24 งวด</p></details>
    <h4>เลขที่หลายสูตรเลือกตรงกัน</h4>
    <p>แตะเลขเพื่อดูว่ามีสูตรใดจัดไว้ใน Top 10 · สีเข้มหมายถึงมีหลายสูตรเลือก</p>
    <div className="heatmap">{votes.map(({number,ids})=><button key={number} type="button" className={'heat-cell '+(number===chosen.number?'selected':'')} aria-pressed={number===chosen.number} aria-label={number+' ติด '+ids.length+' สูตร'} onClick={()=>setSelected(number)} style={{background:['#c8e7b5','#acd39b','#83b47e','#5b9366','#36704f','#204c3b'][Math.min(5,ids.length)],color:ids.length>=3?'#fff':'#163425'}}>
      <span className="cell-number">{number}</span><span className="cell-count">{ids.length} สูตร</span></button>)}</div>
    <p aria-live="polite"><b>{chosen.number} · {chosen.ids.length}/{groups.length} สูตร</b> {chosen.ids.map(id=>names[id]).join(' · ')}</p>
    <p>หลายสูตรใช้ข้อมูลชุดเดียวกัน จำนวนเสียงจึงไม่ใช่โอกาสถูก</p>
  </section>;
}

function Board({rows,live=false}) {
  const [key,setKey]=useState('hits');
  return <div className="forecast">
    <label className="year-picker">เรียงตามอัตราถูก <select value={key} onChange={e=>setKey(e.target.value)}><option value="hits">Top 2</option><option value="ten">Top 10</option></select></label>
    <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>Top 2</th><th>Top 10</th>{!live&&<><th>พลาด Top 2 ติดกันสูงสุด</th><th>ถูก {key==='hits'?'Top 2':'Top 10'} แยก 4 ช่วง</th></>}</tr></thead><tbody>
      {Object.entries(rows).filter(([,r])=>r.issued).sort(([,a],[,b])=>b[key]/b.issued-a[key]/a.issued).map(([id,r])=>
        <tr key={id} className={id==='v5'?'active-model':''}><th>{names[id]}</th>
          {['hits','ten'].map(k=><td key={k}>{r[k]}/{r.issued} · {(100*r[k]/r.issued).toFixed(2)}%</td>)}
          {!live&&<><td>{r.longest} งวด</td><td>{(key==='hits'?r.blocks:r.blocks10).join(' · ')}</td></>}</tr>)}
    </tbody></table></div></div>;
}

export function Lab({report:r,dateLabel}) {
  if(!r) return <p className="honesty-note">ต้องมีอย่างน้อย 61 งวดเพื่อจำลอง V5</p>;
  return <section className="forecast"><h3>ผลจำลอง V1–V5 · {r.total} งวด</h3>
    <p>{dateLabel(r.from)} – {dateLabel(r.to)} · เลือกสูตรก่อนเปิดผลแต่ละงวด แล้วนำผลนั้นไปปรับการเลือกครั้งต่อไป</p>
    <Board rows={r.stats}/>
    <p>ฐาน Top 2 เท่ากับ 2% และ Top 10 เท่ากับ 10% · นับเฉพาะงวดที่จัดอันดับได้ · 4 ช่วงเรียงเก่าไปใหม่ แบ่งตามจำนวนงวดใกล้เคียงกัน</p>
    <p>ใช้คลังทั้งหมดถึงวันที่เลือก V4 ในตารางนี้เลือกปีจาก 30 งวดก่อนช่วงจำลอง ผลจึงอาจต่างจากหน้าสูตรเดิมที่จำกัด 20 ปี</p>
    <details className="comparison"><summary>ดูคำทำนาย V5 ทีละงวด</summary><div className="table-scroll"><table><thead><tr><th>วันที่</th><th>จริง</th><th>สูตร Top 2</th><th>เลข</th><th>สูตร Top 10</th><th>เลข</th></tr></thead><tbody>
      {r.history.slice().reverse().map(h=><tr key={h.date}><th>{dateLabel(h.date)}</th><td>{h.actual}</td><td>{names[h.short]}</td><td>{h.top2.join(' ')}</td><td>{names[h.wide]}</td><td>{h.top10.join(' ')}</td></tr>)}
    </tbody></table></div></details></section>;
}

export function Tournament({records=[],dateLabel}) {
  const rows={};
  const entries=records.filter(r=>r.v5);
  for(const entry of entries) {
    if(!entry.actual||entry.excluded) continue;
    const {groups,top2,top10}=entry.v5;
    for(const [id,list] of Object.entries({...groups,v5:top10})) {
      const short=id==='v5'?top2:list.slice(0,2);
      if(!list.length||!short.length) continue;
      const row=rows[id]??={issued:0,hits:0,ten:0};
      row.issued++;
      if(short.includes(entry.actual.last2)) row.hits++;
      if(list.includes(entry.actual.last2)) row.ten++;
    }
  }
  return <section className="forecast"><h2>แข่งขันจากผลจริง · V5</h2>
    {Object.keys(rows).length?<Board rows={rows} live/>:<p>ยังไม่มีผลตรวจของ V5 เริ่มนับจากคำทำนายที่บันทึกก่อนวันออกรางวัลเท่านั้น</p>}
    {entries.map(({after,v5,actual,excluded})=><details className="comparison" key={after}><summary>ถัดจาก {dateLabel(after)} · {excluded?'ไม่นับ':actual?'ออก '+actual.last2:'รอผล'}</summary>
      <p>Top 2 · {names[v5.short]} · {v5.top2.join(' ')}</p><p>Top 10 · {names[v5.wide]} · {v5.top10.join(' ')}</p>
      {Object.entries(v5.groups).map(([id,list])=><p key={id}>{names[id]} · {list.join(' ')||'ไม่มีอันดับ'}</p>)}</details>)}
  </section>;
}
