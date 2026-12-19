import React,{useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {archive70,backtest70,champion,components,csv70,heat70,policy70} from './research70.mjs';

const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const pct=n=>(100*n).toFixed(2)+'%';
function Download({name,rows,children}){
  function save(){
    const url=URL.createObjectURL(new Blob([csv70(rows)],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;link.download=name+'.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <button type="button" className="alternative-button" onClick={save}>{children}</button>;
}

function Heat({history,ids}){
  const [id,setId]=useState(champion);
  return <details className="comparison"><summary>อัตราตรงรายหลักและรายปี</summary>
    <label className="year-picker">สูตร<select value={id} onChange={e=>setId(e.target.value)}>
      {ids.map(key=><option key={key} value={key}>{firstNames[key]}</option>)}
    </select></label>
    <p>สีเขียวเข้มขึ้นเมื่อเลขชุดแรกตรงตำแหน่งบ่อยขึ้น · ฐาน 10% ต่อหลัก ปีที่มีข้อมูลน้อยอาจผันผวนมาก</p>
    <div className="table-scroll"><table><thead><tr><th>ปี พ.ศ.</th><th>งวด</th>{places.map(p=><th key={p}>{p}</th>)}</tr></thead>
      <tbody>{heat70(history,id).reverse().map(t=><tr key={t.year}><th>{Number(t.year)+543}</th><td>{t.n}</td>
        {t.hits.map((n,p)=><td key={p} title={n+'/'+t.n} style={{backgroundColor:'rgba(12,127,90,'+Math.min(.95,3*n/t.n)+')',color:'#fff'}}>{pct(n/t.n)}</td>)}</tr>)}</tbody></table></div>
  </details>;
}

export function Research70({report:r,dateLabel,rejectedCache}){
  const {weights,importance,quality:q,regime,competition:c}=r.lab70;
  return <section className="rank-lab">
    <h4>V7.0 · ห้องทดสอบย้อนหลัง {r.total} งวด</h4>
    <p>{dateLabel(r.from)} – {dateLabel(r.to)} · สูตรตัวเต็งคือ V6.9 Lightweight · ดูผลที่บันทึกก่อนหวยออกได้ที่หน้าประวัติ</p>
    <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>อันดับเฉลี่ย ↓</th><th>Log loss ↓</th><th>Top 10</th><th>Top 1,000</th></tr></thead>
      <tbody>{[champion,'v70','uniform'].map(id=>{
        const t=r.results.find(t=>t.id===id),s=r.tracker.find(t=>t.id===id);
        return <tr key={id}><th>{firstNames[id]}</th><td>{s?fmt(s.average):'500,000.5'}</td><td>{t.loss.toFixed(6)}</td><td>{t.issued?t.ten:'—'}</td><td>{s?.counts[1]??'—'}</td></tr>;
      })}</tbody></table></div>
    <p>ฐานโอกาสเท่ากันให้อันดับกลางทุกชุด · อันดับเฉลี่ยและ Log loss วัดคนละด้าน ผลย้อนหลังยังไม่ยืนยันความแม่นงวดใหม่</p>
    <details className="comparison"><summary>น้ำหนักแบบเบย์และผลเมื่อถอดแต่ละสูตร</summary>
      <p>เริ่มจากน้ำหนักเท่ากัน ปรับตามน้ำหนักที่แต่ละสูตรให้แก่เลขจริงในงวดที่ผ่านมา แยกอิสระทีละหลัก</p>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th>{places.map(p=><th key={p}>{p}</th>)}<th>Log loss ที่เพิ่มเมื่อถอด</th></tr></thead>
        <tbody>{components.map((id,j)=><tr key={id}><th>{firstNames[id]}</th>{weights.map((w,p)=><td key={p}>{pct(w[j])}</td>)}<td>{importance[j].toFixed(7)}</td></tr>)}</tbody></table></div>
      <p>ค่าบวกหมายถึงการใช้สูตรนั้นช่วยลด Log loss เฉลี่ยย้อนหลัง ผลนี้วัดอิทธิพลของส่วนผสมต่อคะแนนเท่านั้น</p>
    </details>
    <details className="comparison"><summary>ตรวจการเปลี่ยนแปลงของเลขรายหลัก · 48 งวดล่าสุดเทียบ 48 งวดก่อน</summary>
      {regime?<><p>ระยะห่างของการกระจายมีค่าตั้งแต่ 0 ถึง 1 · สลับกลุ่ม 999 ครั้ง ปรับค่า p สำหรับ 6 หลักด้วย Bonferroni</p>
        <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>ระยะห่าง</th><th>p หลังปรับ</th><th>ผลที่เกณฑ์ 0.05</th></tr></thead>
          <tbody>{regime.map((t,i)=><tr key={i}><th>{places[i]}</th><td>{t.value.toFixed(3)}</td><td>{t.adjusted.toFixed(3)}</td><td>{t.adjusted<.05?'พบความต่าง':'หลักฐานยังไม่พอ'}</td></tr>)}</tbody></table></div></>:<p>ต้องมีอย่างน้อย 96 งวด</p>}
    </details>
    {c&&<details className="comparison"><summary>Monte Carlo · 8 สูตร แข่งขัน {fmt(c.trials)} รอบ</summary>
      <p>ตรึง Top 10 ย้อนหลังของแต่ละงวด แล้วจำลองผลร่วมกันทุกสูตร รอบละ {r.total} งวด แต่ละเลขมีโอกาสเท่ากัน</p>
      <p>อย่างน้อยหนึ่งสูตรตรงอย่างน้อยหนึ่งงวดใน {fmt(c.any)} รอบ ({pct(c.any/c.trials)}) · ผลจริงที่ดีที่สุด {c.best} งวด</p>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>งวดที่ตรงจริง</th><th>รอบจำลองที่ตรงอย่างน้อยครั้งเดียว</th></tr></thead>
        <tbody>{c.rows.map(t=><tr key={t.id}><th>{firstNames[t.id]}</th><td>{t.actual}</td><td>{fmt(t.simulated)}</td></tr>)}</tbody></table></div>
      <p>ผลจำลองนี้วัดความบังเอิญของชุดที่ตรึงไว้ ไม่ได้ฝึกสูตรใหม่ในแต่ละรอบ และไม่ใช้สร้างเลขงวดถัดไป</p>
    </details>}
    <Heat history={r.history} ids={r.tracker.map(t=>t.id)}/>
    <details className="comparison"><summary>คุณภาพข้อมูล · {q.total} งวด · วันที่ซ้ำ {q.duplicates.length} · ผิดรูปแบบ {q.invalid.length} · ช่วงห่างเกิน 21 วัน {q.gaps.length}</summary>
      <p>ตรวจวันที่และจำนวนหลักก่อนคำนวณ ช่วงห่างยาวอาจเกิดจากการเลื่อนหรืองดออกสลาก</p>
      {rejectedCache&&<p>พบปัญหาในแคชก่อนหน้า · {rejectedCache.unreadable?'อ่านไฟล์ไม่ได้':'วันที่ซ้ำ '+rejectedCache.duplicates.length+' · ผิดรูปแบบ '+rejectedCache.invalid.length} {rejectedCache.backup&&' · สำรองที่ data/'+rejectedCache.backup}</p>}
      {q.gaps.map(g=><p key={g.from}>{dateLabel(g.from)} – {dateLabel(g.to)} · {g.days} วัน
        {g.from==='2020-04-01'&&g.to==='2020-06-01'&&<> · <a href="https://www.glo.or.th/files/about/annual-report/annual-report/Annual-Report-2564.pdf#page=116" target="_blank" rel="noreferrer">GLO ระงับจำหน่าย 3 งวดช่วงโควิด</a></>}</p>)}
    </details>
    <div className="rank-controls"><Download name={'backtest-'+r.to} rows={backtest70(r)}>ดาวน์โหลดผลย้อนหลัง CSV</Download></div>
  </section>;
}

export function Live70({records,dateLabel}){
  const {rows,stats}=archive70(records);
  const entries=records.filter(t=>t.first70?.policy===policy70);
  return <>
    <h3>V7.0 · ผลล่วงหน้าจาก GLO</h3>
    <p>บันทึก {entries.length} งวด · ตรวจเฉพาะสูตรที่จัดอันดับได้และบันทึกก่อนวันออกรางวัลตามเวลาไทย · ไม่มีผลย้อนหลังรวมในตารางนี้</p>
    {stats.length>0&&<><div className="table-scroll"><table><thead><tr><th>สูตร</th><th>ตรวจแล้ว / บันทึก</th><th>อันดับเฉลี่ย</th><th>Top 1</th><th>Top 10</th></tr></thead>
      <tbody>{stats.map(t=><tr key={t.id} className={t.id===champion?'active-model':''}><th>{firstNames[t.id]}</th><td>{t.n}/{t.total}</td><td>{t.n?fmt(t.rank/t.n):'—'}</td><td>{t.n?t.exact:'—'}</td><td>{t.n?t.ten:'—'}</td></tr>)}</tbody></table></div>
      <div className="rank-controls"><Download name="prospective-v70" rows={[['after','created','model','status','date','actual','rank',...Array.from({length:10},(_,i)=>'pick_'+(i+1))],...rows]}>ดาวน์โหลดประวัติล่วงหน้า CSV</Download></div></>}
    {entries.map(({first70:f,evaluation70:e})=><details key={f.after} className="comparison">
      <summary>ถัดจาก {dateLabel(f.after)} · {e?.excluded?'บันทึกช้า ไม่นับ':e?'ออก '+e.actual:'รอผล GLO'}</summary>
      <p>บันทึก {new Date(f.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p>
      {Object.entries(f.models).map(([id,m])=><p key={id}>{firstNames[id]} · {m.top.join(' ')} {e?.scores?.[id]&&' · อันดับ '+fmt(e.scores[id].rank)}</p>)}
    </details>)}
  </>;
}
