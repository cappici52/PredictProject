import React from 'react';
import { namesFor } from './forecast.mjs';

function rate(hits,n) {
  if (!n) return '—';
  const p=hits/n, z=1.96, scale=1+z*z/n;
  const center=(p+z*z/(2*n))/scale;
  const delta=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/scale;
  const pct=x=>(100*Math.max(0,x)).toFixed(1);
  return <>{hits}/{n} · {pct(p)}%<small>{pct(center-delta)}–{pct(center+delta)}%</small></>;
}

function Numbers({values,six}) {
  if (!values.length) return <p>น้ำหนักเท่ากันทุกเลข จึงยังจัดอันดับไม่ได้</p>;
  return <div className="pick-line">{values.map((value,i)=>
    <span key={value} className={i<(six?1:2)?'primary-pick':''}>{value}</span>)}</div>;
}

function Comparison({report,six=false}) {
  const names=namesFor(six);
  const adaptive=report.stats.find(row=>row.id==='adaptive');
  const baseline=report.stats.find(row=>row.id==='uniform');
  const diff=adaptive.loss-baseline.loss;
  return <section className="forecast-block">
    <h4>{six?'รางวัลที่ 1 · 6 ตัว':'เลขท้าย 2 ตัว'}</h4>
    <p>เลือกใหม่ทุกงวด · {names[report.chosen]}</p>
    <Numbers values={report.numbers} six={six}/>
    <p>สูตรผสมตามผลงาน</p>
    <Numbers values={report.blend} six={six}/>
    <p className="six-verdict">เลือกใหม่ทุกงวด · Log loss {Math.abs(diff)<1e-9?'เท่ากับฐาน':(diff<0?'ต่ำกว่า':'สูงกว่า')+'ฐาน '+Math.abs(diff).toFixed(5)} · จัดอันดับได้ {adaptive.issued}/{report.total} งวด</p>
    <p>โอกาสพื้นฐาน · {six?'ชุดหลัก 0.0001% · Top 10 0.001%':'2 ชุดหลัก 2% · Top 10 10%'}</p>
    <details className="comparison" open={!six}>
      <summary>เปรียบเทียบทุกสูตร · {six?'6':'2'} ตัว</summary>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>Log loss {six?'รายหลัก':''} ↓</th><th>ออกชุดเลข (งวด)</th><th>ถูกตรง {six?'ชุดหลัก':'Top 2'}</th><th>ถูกตรง Top 10</th></tr></thead>
      <tbody>{report.stats.map(row=><tr key={row.id} className={row.id==='adaptive'?'active-model':''}>
        <th scope="row">{names[row.id]}</th><td>{row.loss.toFixed(5)}</td><td>{row.issued}/{report.total}</td>
        <td>{rate(row.hits,row.issued)}</td><td>{rate(row.ten,row.issued)}</td>
      </tr>)}</tbody></table></div>
      <p>Log loss ยิ่งต่ำยิ่งดี คิดทุกงวด · อัตราถูกนับเฉพาะงวดที่จัดอันดับได้ บรรทัดเล็กคือช่วงความเชื่อมั่น 95% โดยประมาณ (Wilson) · — หมายถึงไม่มีชุดเลขให้ตรวจ</p>
    </details>
  </section>;
}

export function Dashboard({report,dateLabel}) {
  if (!report) return <p className="honesty-note">ต้องมีอย่างน้อย 60 งวดเพื่อเปรียบเทียบแบบเลือกใหม่ทุกงวด ลองเพิ่มจำนวนปีย้อนหลัง</p>;
  const {two,six}=report;
  return <section className="forecast">
    <h3>วิเคราะห์งวดถัดจากข้อมูลที่เลือก · Top 10</h3>
    <p>เลขสีเหลืองคือชุดหลัก เรียงตามคะแนนสูตร เมื่อคะแนนเสมอกันเรียงเลขน้อยก่อน</p>
    <p>ช่วงที่ใช้ร่วมกันในงวดนี้ · {two.windows.map(w=>w.years+' ปี ('+w.count+' งวด)').join(' · ')}</p>
    <p>จำลองย้อนหลัง {two.total} งวด · {dateLabel(two.from)} – {dateLabel(two.to)} · ผลย้อนหลังไม่ยืนยันความแม่นยำในอนาคต</p>
    <details className="comparison"><summary>วิธีเลือกและผสมสูตร</summary>
      <p>ใช้ครึ่งแรกเป็นข้อมูลตั้งต้น แล้วสะสม Log loss ทีละงวด ก่อนรู้ผลแต่ละงวดเลือกสูตรที่มีผลรวมต่ำสุดถึงงวดก่อน รวมฐานโอกาสเท่ากันด้วย ตารางวัดผลเฉพาะ 20% สุดท้าย โดยปรับสูตรต่อหลังทราบผลแต่ละงวด</p>
      <p>สูตรหลายช่วงเฉลี่ยความถี่ปรับเรียบของช่วง 1, 3, 5, 10, 20 ปี และระยะที่เลือก โดยตัดช่วงที่เกินหรือมีข้อมูลซ้ำกันออก สูตรผสมรวมน้ำหนักจากทุกสูตรตั้งต้นและสูตรหลายช่วง น้ำหนักจะลดลงตาม exp(−ส่วนต่าง Log loss สะสม / 2) เทียบกับสูตรที่ดีที่สุด เลข 6 ตัวคำนวณแยกตำแหน่งแล้วคูณคะแนน</p>
    </details>
    <Comparison report={two}/><Comparison report={six} six/>
  </section>;
}

function verdict(list,actual,n) {
  if (!list.length) return 'ไม่มีอันดับ';
  if (!actual) return 'รอผล';
  const index=list.indexOf(actual);
  return index<0?'ไม่ถูก':index<n?'ถูกชุดหลัก':'ถูก Top 10';
}

export function Journal({data,dateLabel}) {
  const records=data?.records || [];
  const settled=records.filter(r=>r.actual);
  const v3=settled.filter(r=>r.v3?.length);
  const v4=settled.filter(r=>r.v4?.numbers.length);
  return <div className="forecast">
    <h2>บันทึกก่อนออกรางวัล</h2>
    <p>V4 ใช้ค่าตั้งต้น 100 งวด · {v4.length ? 'ถูก 2 ชุดหลัก '+v4.filter(r=>r.v4.numbers.slice(0,2).includes(r.actual.last2)).length+'/'+v4.length+' งวด · ถูก Top 10 '+v4.filter(r=>r.v4.numbers.includes(r.actual.last2)).length+'/'+v4.length+' งวด' : 'รอผลตรวจจากบันทึกใหม่'}</p>
    <p>{v3.length ? 'V3 · ถูก 2 ชุดหลัก '+v3.filter(r=>r.v3.slice(0,2).includes(r.actual.last2)).length+'/'+v3.length+' งวด · ถูก Top 10 '+v3.filter(r=>r.v3.includes(r.actual.last2)).length+'/'+v3.length+' งวด' : 'V3 · ยังไม่มีผลตรวจจริง เริ่มนับจากบันทึกใหม่ที่มีชุดเลข V3'}</p>
    <p>บันทึกอัตโนมัติครั้งเดียวต่องวดหลังเชื่อมต่อ GLO สำเร็จ ใช้ย้อนหลัง 20 ปีเสมอ ตรวจเมื่อได้รับผลงวดถัดไป บันทึกในวันออกรางวัลหรือหลังจากนั้นจะไม่นับสำหรับงวดนั้น</p>
    {data?.journalError && <p role="alert">{data.journalError}</p>}
    {!records.length && <p role="status">{data && !data.records?'รีสตาร์ตเซิร์ฟเวอร์เพื่อเปิดใช้บันทึกอัตโนมัติ':'ยังไม่มีบันทึก รอการเชื่อมต่อ GLO สำเร็จ'}</p>}
    {settled.length>0 && <div className="table-scroll"><table><thead><tr><th>ผลงานจริง</th><th>ถูกชุดหลัก</th><th>ถูก Top 10</th></tr></thead><tbody>
      {['two','six'].flatMap(key=>['numbers','blend'].map(mode=>{
        const six=key==='six';
        const issued=settled.filter(r=>r[key][mode].length);
        const hits=n=>issued.filter(r=>r[key][mode].slice(0,n).includes(six?r.actual.first:r.actual.last2)).length;
        return <tr key={key+mode}><th>{six?'6':'2'} ตัว · {mode==='blend'?'ผสม':'เลือกใหม่'}</th><td>{hits(six?1:2)} / {issued.length}</td><td>{hits(10)} / {issued.length}</td></tr>;
      }))}</tbody></table></div>}
    {records.map(r=><details className="comparison" key={r.after}>
      <summary>งวดถัดจาก {dateLabel(r.after)} · {r.excluded?'ไม่นับ':r.actual?'ตรวจแล้ว '+dateLabel(r.actual.date)+' · '+r.actual.last2+' / '+r.actual.first:'รอผล GLO'}</summary>
      <p>บันทึก {new Date(r.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})} · {r.count} งวด</p>
      {r.v4 && <><p>V4 · เลือก {r.v4.year} ปี · จำลอง {r.v4.total} งวด · {r.excluded?'ไม่นับ':verdict(r.v4.numbers,r.actual?.last2,2)}</p><Numbers values={r.v4.numbers}/></>}
      {r.v3 && <><p>V3 · เลขท้าย 2 ตัว · {r.excluded?'ไม่นับ':verdict(r.v3,r.actual?.last2,2)}</p><Numbers values={r.v3}/></>}
      {['two','six'].map(key=>{
        const six=key==='six';
        const actual=six?r.actual?.first:r.actual?.last2;
        return <div key={key}>{['numbers','blend'].map(mode=><div key={mode}>
          <p>{six?'6':'2'} ตัว · {mode==='blend'?'ผสมตามผลงาน':'เลือกใหม่ · '+namesFor(six)[r[key].chosen]} · {r.excluded?'ไม่นับ':verdict(r[key][mode],actual,six?1:2)}</p>
          <Numbers values={r[key][mode]} six={six}/>
        </div>)}</div>;
      })}
    </details>)}
  </div>;
}
