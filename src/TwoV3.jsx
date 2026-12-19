import React from 'react';
import { labels } from './two-v3.mjs';

const pLabel=p=>p===null?'—':p<.0001?'< 0.0001':p.toFixed(4);
const passes=p=>p!==null && p<=.05;
function metric(hits,row,base) {
  return <div><span>ถูกตรง {base===2?'2 ชุดหลัก':'Top 10'}</span>
    <strong>{hits}<small> / {row.issued} งวด</small></strong>
    <p>{row.issued?(100*hits/row.issued).toFixed(1)+'%':'ไม่มีอันดับ'} · ฐาน {base}%</p></div>;
}

export default function TwoV3({report,context,manual,dateLabel}) {
  if(!report) return <p className="honesty-note">V3 · ข้อมูลไม่ถึง 60 งวด ลองเลือกช่วงยาวขึ้นเพื่อดูผลเลขท้าย 2 ตัว</p>;
  const {stats,top,history,bias,total,from,to,correction}=report;
  const mixed=stats.find(row=>row.id==='mixed');
  const signal=[passes(mixed.p2)&&'Top 2',passes(mixed.p10)&&'Top 10'].filter(Boolean);
  return <section className="forecast v3">
    <div className="results-title"><h3>V3 · เลขท้าย 2 ตัว</h3><span>งวดถัดจาก {dateLabel(context.date)}</span></div>
    {manual && <p className="manual-note">ใช้เลขที่กรอกเองเฉพาะการคำนวณงวดถัดไป</p>}
    <p className="six-verdict">{signal.length?'สูตรผสมผ่านเกณฑ์ย้อนหลังสำหรับ '+signal.join(' และ ')+' · ต้องยืนยันกับงวดใหม่': 'สูตรผสมยังไม่มีหลักฐานเพียงพอว่าทายได้ดีกว่าโอกาสพื้นฐาน'}</p>
    <p>จำลอง {total} งวดสุดท้าย · {dateLabel(from)} – {dateLabel(to)}</p>
    <div className="validation two-validation">{metric(mixed.hits,mixed,2)}{metric(mixed.ten,mixed,10)}</div>
    <h4>อันดับทดลองจากสูตรผสม</h4>
    {top.length?<><div className="pick-line">{top.map((item,i)=><span className={i<2?'primary-pick':''} key={item.number}>{item.number}</span>)}</div>
    <p>สีเหลืองคือ 2 ชุดหลัก เรียงตามน้ำหนักรวมของสูตร คะแนนเท่ากันเรียงเลขน้อยก่อน</p>
    <details className="comparison"><summary>ดูคะแนนและเหตุผลของแต่ละเลข</summary>
      <div className="table-scroll"><table><thead><tr><th>เลข</th><th>น้ำหนักรวม</th><th>ออกย้อนหลัง</th><th>สูตรที่ช่วยเพิ่มคะแนนมากที่สุด</th></tr></thead>
      <tbody>{top.map(r=><tr key={r.number}><th>{r.number}</th><td>{(r.score*100).toFixed(3)}%</td><td>{r.count} ครั้ง</td><td>{r.delta>0?labels[r.driver]+' (+'+(r.delta*100).toFixed(3)+' จุดเปอร์เซ็นต์)':'ไม่มีสูตรที่เพิ่มคะแนน'}</td></tr>)}</tbody></table></div>
      <p>เทียบกับน้ำหนักตั้งต้น 1% ต่อเลข หลังคูณสัดส่วนของแต่ละสูตรแล้ว น้ำหนักไม่ใช่โอกาสถูกที่ยืนยันแล้ว</p>
    </details></>:<p>ทุกเลขเสมอกัน จึงไม่มีอันดับ</p>}
    <details className="comparison"><summary>เปรียบเทียบ {stats.length} สูตรและดูเกณฑ์ประเมิน</summary>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>Log loss ↓</th><th>สัดส่วนงวดหน้า</th><th>ถูก Top 2</th><th>p ปรับแล้ว</th><th>ถูก Top 10</th><th>p ปรับแล้ว</th></tr></thead>
      <tbody>{stats.map(r=><tr key={r.id} className={r===mixed?'active-model':''}><th>{labels[r.id]}</th><td>{r.loss.toFixed(4)}</td><td>{r===mixed?'รวม':(100*r.share).toFixed(1)+'%'}</td><td>{r.hits}/{r.issued}</td><td>{pLabel(r.p2)}</td><td>{r.ten}/{r.issued}</td><td>{pLabel(r.p10)}</td></tr>)}</tbody></table></div>
      <p>Log loss ต่ำดีกว่า · ฐานเท่ากัน {Math.log(100).toFixed(4)} · ใช้ 75% แรกตั้งต้น วัด 25% ท้ายทีละงวด แล้วจึงเรียนรู้ผลจริง สูตรที่ผิดพลาดมากจะมีสัดส่วนลดลงตามผลรวม Log loss ตั้งแต่งวดที่ 31</p>
      <p>เบย์ปรับความถี่แต่ละหลักด้วยค่าตั้งต้น 10 ต่อเลข มาร์คอฟดูว่าแต่ละหลักเคยตามหลังเลขงวดก่อนอย่างไร Softmax เรียนรู้จากเลขท้าย 2 ตัวและสองหลักสุดท้ายของรางวัลที่หนึ่งงวดก่อน</p>
      <p>ทดสอบทวินามด้านเดียวเทียบ 2% และ 10% ปรับ Bonferroni ×{correction} สำหรับ {stats.length} สูตร × 2 เกณฑ์ × 20 ช่วงปี ผ่านเมื่อ p ≤ 0.05 เฉพาะรอบวิเคราะห์นี้ ไม่ครอบคลุมการลองหลายวันตัดข้อมูล · — หมายถึงจัดอันดับไม่ครบทุกงวด</p>
    </details>
    <details className="comparison"><summary>ตรวจความถี่ผิดปกติแยกหลักสิบและหลักหน่วย</summary>
      <p>คาดว่าแต่ละเลขออก 10% ต่อหลัก · ทดสอบสองด้าน ปรับ 20 ตำแหน่งเลข × 20 ช่วงปี เครื่องหมาย * หมายถึง p ≤ 0.05 ความถี่ผิดปกติไม่ได้ยืนยันว่าจะออกซ้ำ</p>
      <div className="table-scroll"><table><thead><tr><th>เลข</th><th>หลักสิบ</th><th>p ปรับแล้ว</th><th>หลักหน่วย</th><th>p ปรับแล้ว</th></tr></thead>
      <tbody>{bias[0].map(({digit})=><tr key={digit}><th>{digit}</th>{bias.map((row,j)=><React.Fragment key={j}><td>{row[digit].count} ครั้ง</td><td>{pLabel(row[digit].adjusted)}{passes(row[digit].adjusted)?' *':''}</td></React.Fragment>)}</tr>)}</tbody></table></div>
    </details>
    <details className="comparison"><summary>ดูผลจำลองสูตรผสมรายงวด · {total} งวด</summary>
      <div className="table-scroll"><table><thead><tr><th>งวด</th><th>ออกจริง</th><th>ผล</th><th>2 ชุดหลัก</th><th>อันดับ 3–10</th></tr></thead>
      <tbody>{history.slice().reverse().map(({date,numbers,actual})=><tr key={date}><th>{dateLabel(date)}</th><td>{actual}</td><td>{!numbers.length?'ไม่มีอันดับ':numbers.slice(0,2).includes(actual)?'ถูกชุดหลัก':numbers.includes(actual)?'ถูก Top 10':'ไม่ถูก'}</td><td>{numbers.slice(0,2).join(' ')}</td><td>{numbers.slice(2).join(' ')}</td></tr>)}</tbody></table></div>
    </details>
  </section>;
}
