import React,{useState} from 'react';
import {history83,live83,threshold83,comparisons83,ids83} from './signal83.mjs';

const positions=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const labels={v67:'V6.7',v82:'V8.2'};
const percent=(hits,n)=>(100*hits/n).toFixed(2)+'%';
const prob=p=>p<.0001?'<0.0001':p.toFixed(4);

export default function Signal83({report,models,dateLabel}){
  const [metric,setMetric]=useState('one');
  const past=history83(report),live=live83(models);
  const count=past.reduce((n,r)=>n+Number(r.one.adjusted<=.05)+Number(r.three.adjusted<=.05),0);
  const best=past.reduce((a,r)=>!a||r[metric].hits>a[metric].hits?r:a,null);
  const three=metric==='three';
  return <section className="next73">
    <div className="n73-head"><h2>หลักไหนทายได้ดีกว่าฐานสุ่ม</h2><b>V8.3 · V6.7 เทียบ V8.2</b></div>
    {best?<><p>ผลย้อนหลัง {best.n} งวด · {dateLabel(report.from)} – {dateLabel(report.to)}</p>
      <div className="n73-info">
        <strong>{count?'ผ่านเกณฑ์ย้อนหลัง '+count+' จาก '+comparisons83+' การทดสอบ':'ยังไม่มีหลักที่ผ่านเกณฑ์ทั้ง '+comparisons83+' การทดสอบ'}</strong>
        <div>สูงสุดใน Top {three?3:1} · {past.filter(r=>r[metric].hits===best[metric].hits).map(r=>labels[r.id]+' หลัก'+positions[r.pos]).join(' และ ')} ถูก {best[metric].hits}/{best.n} งวด ({percent(best[metric].hits,best.n)})</div>
      </div>
      <div className="bar78"><div>
        <button aria-pressed={!three} onClick={()=>setMetric('one')}>Top 1</button>
        <button aria-pressed={three} onClick={()=>setMetric('three')}>Top 3</button>
      </div><b>ฐานสุ่ม {three?'30%':'10%'} · เกณฑ์ p หลังปรับ ≤ 0.05</b></div>
      <div className="n73-scroll"><table className="audit74">
        <thead><tr>{['หลัก','สูตร','ถูก / งวด','อัตราถูก','p ก่อนปรับ','p หลังปรับ','Log loss'].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{positions.map((place,pos)=>past.filter(r=>r.pos===pos).map(r=>{
          const {hits,raw,adjusted}=r[metric];
          return <tr key={r.id+pos}><th>{place}</th><td>{labels[r.id]}</td><td>{hits} / {r.n}</td>
            <td>{percent(hits,r.n)}</td><td>{prob(raw)}</td><td>{prob(adjusted)} {adjusted<=.05?'ผ่าน':''}</td><td>{r.loss.toFixed(5)}</td></tr>;
        }))}</tbody>
      </table></div>
      <details><summary>ทำไมอัตราถูกเกินฐานแล้วอาจยังไม่ผ่าน</summary>
        <p>ถ้าทุกงวดสุ่มอิสระและแต่ละเลขมีโอกาสเท่ากัน ค่า p ก่อนปรับคือโอกาสที่จะทายถูกอย่างน้อยเท่าที่พบ ใช้การทดสอบทวินามด้านเดียว ฐาน Top 1 คือ 10% และ Top 3 คือ 30%</p>
        <p>ตรวจ 2 สูตร × 6 หลัก × 2 เกณฑ์ จึงคูณค่า p ด้วย {comparisons83} และจำกัดที่ 1 ตามวิธี Bonferroni ค่านี้ใช้สำรวจชุดข้อมูลที่เคยดูแล้ว การยืนยันต้องใช้ผลล่วงหน้า</p>
        <p>Log loss วัดน้ำหนักที่ให้เลขจริงจากทั้งสิบตัว ยิ่งต่ำยิ่งดี ฐานเท่ากันคือ {Math.log(10).toFixed(5)} ค่านี้ไม่เปลี่ยนตามตัวเลือก Top 1 หรือ Top 3</p>
      </details>
    </>:<p role="status">กำลังรอผลทดสอบย้อนหลัง V8.3 จากเซิร์ฟเวอร์</p>}
    <h3>ตรวจล่วงหน้า · Top 1 รายหลัก</h3>
    {ids83.map(id=>{
      const rows=live.filter(r=>r.id===id),first=rows[0];
      if(!first)return <p key={id}>{labels[id]} · ไม่มีข้อมูลที่ตรวจสอบได้</p>;
      return <div key={id}>
        <p><b>{labels[id]}</b> · ตรวจแล้ว {first.n} งวด · ตัดออก {first.excluded} งวด {first.pending?'· บันทึกแล้ว รอผล GLO':''}</p>
        {first.n>0&&<div className="n73-scroll"><table className="audit74">
          <thead><tr><th>หลัก</th><th>ถูก / งวด</th><th>อัตราถูก</th><th>ค่าสูงสุด</th><th>ผ่านครั้งแรก</th></tr></thead>
          <tbody>{rows.map(r=><tr key={r.pos}><th>{positions[r.pos]}</th><td>{r.hits} / {r.n}</td>
            <td>{percent(r.hits,r.n)}</td><td>{Math.exp(r.peak).toPrecision(4)}</td><td>{r.firstSignal?dateLabel(r.firstSignal):'ยังไม่ผ่าน'}</td></tr>)}</tbody>
        </table></div>}
      </div>;
    })}
    <p>นับเลขอันดับหนึ่งที่บันทึกก่อนวันออกรางวัลและตรวจผลกับ GLO ได้เท่านั้น แยกจากช่วงย้อนหลัง ผลรายหลักไม่ยืนยันโอกาสถูกครบหกหลัก</p>
    <details><summary>เกณฑ์ตรวจซ้ำทุกงวด</summary>
      <p>เทียบอัตราถูก 12%, 15%, 20% และ 30% กับฐาน 10% โดยเฉลี่ยอัตราส่วนความเป็นไปได้สะสมทั้งสี่แบบเท่า ๆ กัน เริ่มที่ 1 และผ่านเมื่อค่าสูงสุดถึง {threshold83} ตามเกณฑ์ Ville และ Bonferroni สำหรับ 12 การทดสอบที่ระดับ 5%</p>
    </details>
  </section>;
}
