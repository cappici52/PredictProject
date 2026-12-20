import React,{useState} from 'react';
import {firstNames} from './first-prize.mjs';
import {rules79,simulate79,limit79} from './tracker79.mjs';
import {Expenses79} from './Expenses79.jsx';

const families={chain:'หลักติดกัน',frequency:'ความถี่',repeat:'เลขซ้ำ',transition:'ข้ามงวด'};
const label=({id,version})=>{
  const [,method,skip]=id.match(/^([a-z]+)(\d*)$/);
  if(version==='75')return 'V7.5 · '+families[method]+' เว้น '+(skip||1);
  return (['74','67','80','82'].includes(version)?'':'V7.'+version[1]+' · ')+firstNames[id];
};
const baht=n=>n.toLocaleString('en-US')+' ฿';
const ratio=x=>x>15?'มากกว่า 3 ล้าน':Math.exp(x).toFixed(3);

export function Tracker79({models,dateLabel}){
  const [mode,switchTo]=useState('proof'),[id,choose]=useState('anomaly76'),[count,size]=useState(10);
  const selected=models.find(m=>m.id===id)??models[0];
  const signals=models.filter(m=>m.firstSignal);
  const sim=selected&&simulate79(selected,count);
  return <section className="next73 tracker79">
    <div className="n73-head"><div><h2>ติดตามผลรางวัลที่ 1</h2>เฉพาะคำทำนายที่บันทึกก่อนวันออกรางวัลตามเวลาไทย</div><b>V7.9</b></div>
    <div className="n73-switch joint-controls">{Object.entries({proof:'ผลล่วงหน้า',paper:'เงินจำลอง',cash:'เงินจริง'}).map(([k,v])=>
      <button key={k} aria-pressed={mode===k} onClick={()=>switchTo(k)}>{v}</button>)}</div>
    {mode==='cash'?<Expenses79 dateLabel={dateLabel}/>:!selected?<p role="status">พักการตรวจผลจนกว่าจะตรวจสอบประวัติสำเร็จ</p>:<>
      {mode==='proof'?<>
        <div className="n73-info joint-result"><strong>{signals.length?'ผ่านเกณฑ์ '+signals.length+' สูตร':models.some(m=>m.n)?'ยังไม่มีสูตรผ่านเกณฑ์':'รอผลงวดแรกจาก GLO'}</strong>
          <br/>เทียบ Top 10 ของ {models.length} สูตรกับการเลือกเลขหกตัวต่างกัน 10 ชุด โอกาสตามฐานคือ 1 ใน 100,000 ต่องวด</div>
        <details><summary>เกณฑ์แจ้งเตือนและวิธีนับผล</summary>
          <p>เริ่มจากคำทำนายถัดจาก {dateLabel(rules79.cutoff)} นับตรงครบหกหลักใน 10 ชุดตามคะแนนเท่านั้น ตัดผลซ้ำ งวดที่บันทึกช้า และข้อมูลที่ยืนยันกับผล GLO ไม่ได้ออก</p>
          <p>ทุกงวดเปรียบเทียบผลถูกและพลาดกับฐานสุ่มอิสระ โดยเฉลี่ยอัตราส่วนความน่าจะเป็นจากสมมติฐานอัตราถูก 5 ค่า แจ้งเตือนในเว็บเมื่อค่าสะสมแตะ {limit79} เท่า เกณฑ์นี้เผื่อการตรวจต่อเนื่องทั้ง {models.length} สูตรที่ระดับ 0.05</p>
          <p>ตัวเลขนี้วัดหลักฐานจากงวดที่ผ่านมา ไม่ใช่ตัวคูณโอกาสถูกงวดหน้า แท็บหลักฐาน V7.7 วัดน้ำหนักเลขจริงแยกต่างหาก</p>
        </details>
        <div className="n73-scroll"><table className="audit74"><thead><tr><th>สูตร</th><th>ตรวจแล้ว</th><th>ถูก Top 10</th><th>ตัดออก</th><th>ค่าสะสม</th><th>สถานะ</th></tr></thead>
          <tbody>{models.map(m=><tr key={m.id}><th><button aria-pressed={id===m.id} onClick={()=>{choose(m.id);switchTo('paper');}}>{label(m)}</button></th>
            <td>{m.n}</td><td>{m.n?m.hits:'—'}</td><td>{m.excluded}</td><td>{m.n?ratio(m.logEvidence):'—'}</td>
            <td>{m.firstSignal?'ผ่านครั้งแรก '+dateLabel(m.firstSignal):m.pending?'บันทึกแล้ว · รอผล':m.n?'ยังไม่ผ่าน':'รอบันทึก'}</td></tr>)}</tbody>
        </table></div>
      </>:<>
        <div className="bar78"><label>สูตร <select value={selected.id} onChange={e=>choose(e.target.value)}>{models.map(m=><option key={m.id} value={m.id}>{label(m)}</option>)}</select></label>
          <label>จำนวนต่องวด <select value={count} onChange={e=>size(+e.target.value)}>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>{i+1} ใบ</option>)}</select></label></div>
        <p>จำลองย้อนหลังจากชุดที่บันทึกไว้ เรียงตามคะแนน ชุดละ 1 ใบ ไม่มีการซื้อจริงหรือหักเงินจริง ปรับจำนวนแล้วจะคำนวณใหม่ทุกงวด</p>
        <div className="fig79">
          <div>ตรวจแล้ว<b>{selected.n} งวด</b></div><div>ต้นทุนจำลอง<b>{baht(sim.cost)}</b></div>
          <div>รางวัลที่ 1 ก่อนหัก<b>{baht(sim.gross)}</b></div><div>ส่วนต่างจำลอง<b>{selected.n?baht(sim.net):'—'}</b></div>
        </div>
        <p>คิดเฉพาะรางวัลที่ 1 ใบละ 80 บาท รางวัล 6,000,000 บาท ไม่รวมรางวัลอื่นและค่าธรรมเนียม · <a href="https://www.glo.or.th/mission" target="_blank" rel="noreferrer">อัตรารางวัล GLO ↗</a></p>
        {selected.pending&&<div className="n73-info joint-result"><strong>รอผลถัดจาก {dateLabel(selected.pending.after)}</strong> · {baht(count*rules79.price)} ยังไม่รวมในยอด
          <ol className="picks74">{selected.pending.top.slice(0,count).map(n=><li key={n}>{n}</li>)}</ol></div>}
        {!selected.n?<p>ยังไม่มีงวดที่ตรวจผลได้ ไม่ได้นำผลจำลองจากการฝึกมารวม</p>:
          <div className="n73-scroll"><table className="audit74"><thead><tr><th>งวด</th><th>ผลจริง</th><th>ตรงชุดที่</th><th>ส่วนต่าง</th><th>เลขจำลอง</th></tr></thead>
            <tbody>{[...selected.history].reverse().map(h=>{
              const hit=h.index>=0&&h.index<count;
              return <tr key={h.date}><th>{dateLabel(h.date)}</th><td>{h.actual}</td><td>{hit?h.index+1:'—'}</td>
                <td>{baht((hit?rules79.prize:0)-count*rules79.price)}</td><td>{h.top.slice(0,count).join(' · ')}</td></tr>;
            })}</tbody></table></div>}
      </>}
    </>}
  </section>;
}
