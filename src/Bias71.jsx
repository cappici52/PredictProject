import React from 'react';
import {fixedPositions,gaps,gapLimit,lags,matches} from './bias71.mjs';

const places=['แสน','หมื่น','พัน','ร้อย','สิบ','หน่วย'];
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const sum=a=>a.reduce((s,n)=>s+n,0);
const rate=a=>sum(a)?(100*sum(a.slice(3))/sum(a)).toFixed(2)+'%':'—';

export function Similarity71({top,previous,positions}){
  const numbers=top.map(t=>t.number);
  const identical=fixedPositions(numbers);
  const gap=gaps(positions);
  const weak=places.filter((_,i)=>gap[i].weak);
  return <>
    <p>เทียบกับ {previous} · ชุดแรกซ้ำ {matches(numbers[0],previous)}/6 ตำแหน่ง · ทั้ง {numbers.length} ชุดใช้เลขเหมือนกัน {identical} ตำแหน่ง</p>
    {weak.length>0&&<p className="honesty-note">คะแนนสูสีในหลัก{weak.join(' · ')} · น้ำหนักสองอันดับแรกต่างกันน้อยกว่า {gapLimit*100} จุดเปอร์เซ็นต์</p>}
    <details className="comparison"><summary>ความซ้ำแต่ละชุดและส่วนต่างน้ำหนัก</summary>
      <div className="pick-line">{numbers.map(n=><span key={n}>{n} · {matches(n,previous)}/6</span>)}</div>
      <p>น้ำหนักรายหลักแยกจากคะแนนทั้งชุด เกณฑ์นี้ใช้เตือนเมื่อคะแนนใกล้กันเท่านั้น</p>
      <div className="table-scroll"><table><thead><tr><th>หลัก</th><th>เลขนำ</th><th>อันดับสอง</th><th>ส่วนต่าง (จุดเปอร์เซ็นต์)</th></tr></thead>
        <tbody>{gap.map((g,p)=><tr key={p} className={g.weak?'active-model':''}><th>{places[p]}</th><td>{g.first}</td><td>{g.second}</td><td>{(100*g.gap).toFixed(4)}</td></tr>)}</tbody></table></div>
    </details>
  </>;
}

export function Bias71({report:r,previous,choose}){
  const {actual,base,newModel,spread,bands,latest70,latest71,paired}=r.lab71;
  if(!base[0]||!newModel[1]||!spread)return <p>ยังไม่มีอันดับครบสำหรับเทียบความซ้ำ</p>;
  const methods=[['V7.0',base[0]],['V7.1',newModel[1]],['V7.1 กระจาย',spread]];
  return <section className="rank-lab">
    <h4>V7.1 · ตรวจการซ้ำงวดก่อน</h4>
    <p>ซ้ำตำแหน่งเดิมตั้งแต่ 3 หลัก · ผลจริง {rate(actual)} · V7.0 {rate(base[0].hist)} · V7.1 {rate(newModel[1].hist)}</p>
    <p>จำนวนหลักซ้ำใกล้เคียงผลจริงไม่ได้แปลว่าทายแม่นขึ้น อันดับเฉลี่ยและ Log loss ยิ่งต่ำยิ่งดี</p>
    <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>ชุดแรก</th><th>ซ้ำกับ {previous}</th><th>อันดับเฉลี่ย</th><th>Log loss</th><th>ตรงใน 10 ชุด</th></tr></thead>
      <tbody>{methods.slice(0,2).map(([name,t],i)=>{
        const n=i?latest71[1]:latest70[0];
        return t&&<tr key={name}><th>{name}</th><td>{n??'—'}</td><td>{n?matches(n,previous)+'/6':'—'}</td><td>{fmt(t.rank)}</td><td>{t.loss.toFixed(6)}</td><td>{t.ten}/{t.n}</td></tr>;
      })}</tbody></table></div>
    <div className="rank-controls">
      <button className="alternative-button" onClick={()=>choose('v70',false)}>ดู V7.0</button>
      <button className="alternative-button" onClick={()=>choose('v71',false)}>ดู V7.1</button>
      <button className="alternative-button" onClick={()=>choose('v71',true)}>ดู V7.1 แบบกระจาย</button>
    </div>
    <details className="comparison"><summary>การกระจายจำนวนหลักซ้ำ · 0–6 หลัก</summary>
      <p>เทียบกับเลขงวดก่อนในแต่ละงวด · แถว 10 ชุดนับทุกชุดรวมกัน ส่วนแถวชุดแรกนับงวดละหนึ่งครั้ง</p>
      <div className="table-scroll"><table><thead><tr><th>กลุ่ม</th>{actual.map((_,i)=><th key={i}>{i} หลัก</th>)}<th>ตั้งแต่ 3 หลัก</th></tr></thead>
        <tbody>{[['ผลจริง',actual],...methods.slice(0,2).map(([name,t])=>[name+' ชุดแรก',t.hist]),...methods.map(([name,t])=>[name+' 10 ชุด',t.all])].map(([name,a])=>
          <tr key={name}><th>{name}</th>{a.map((n,i)=><td key={i}>{fmt(n)}</td>)}<td>{rate(a)}</td></tr>)}</tbody></table></div>
      <p>จำนวนตำแหน่งที่ใช้เลขเดียวกันทั้ง 10 ชุดโดยเฉลี่ย</p>
      {methods.map(([name,t])=><p key={name}>{name} · {t.fixed.toFixed(2)}/6 หลัก · ตรงใน 10 ชุด {t.ten}/{t.n} งวด</p>)}
    </details>
    <details className="comparison"><summary>ทดลองเว้น 0, 1, 2, 3, 5 และ 10 งวดล่าสุด</summary>
      <p>V7.0 ใช้คำทำนายที่คำนวณไว้ก่อนเห็นงวดที่เว้น จึงมีงวดให้ตรวจน้อยลง คอลัมน์อ้างอิงใช้อันดับ V7.0 ปกติเฉพาะงวดเดียวกับที่ทดสอบแต่ละแถว</p>
      <p>V7.1 เว้นหนึ่งงวดเป็นค่าเริ่มต้น แบ่งข้อมูลจากใหม่ไปเก่าเป็นช่วงไม่ซ้อนกัน {bands.map(b=>b.n+' งวด ('+(100*b.weight).toFixed(1)+'%)').join(' · ')} แล้วผสมกับฐานโอกาสเท่ากันครึ่งหนึ่ง</p>
      <div className="table-scroll"><table><thead><tr><th>สูตร</th><th>เว้น</th><th>เลขนำ</th><th>งวด</th><th>ซ้ำ ≥3</th><th>อันดับเฉลี่ย</th><th>อ้างอิง</th><th>Log loss</th><th>Top 10</th></tr></thead>
        <tbody>{[base,newModel].map((rows,i)=>rows.map((t,j)=>t&&<tr key={i+'-'+j} className={j===1?'active-model':''}>
          <th>{i?'V7.1':'V7.0'}</th><td>{lags[j]}</td><td>{(i?latest71:latest70)[j]??'—'}</td><td>{t.n}</td><td>{rate(t.hist)}</td>
          <td>{fmt(t.rank)}</td><td>{fmt((i?base[0]:paired[j]).rank)}</td><td>{t.loss.toFixed(6)}</td><td>{t.ten}</td></tr>))}</tbody></table></div>
    </details>
  </section>;
}

export function Live71({records,dateLabel}){
  const rows=records.filter(t=>t.first71?.policy==='V7.1-01');
  const settled=rows.filter(t=>t.evaluation71?.scores?.v70&&t.evaluation71.scores.v71);
  return <>
    <h3>V7.1 · เปรียบเทียบล่วงหน้ากับ V7.0</h3>
    <p>ตรวจร่วมกัน {settled.length} งวด · นับเฉพาะชุดที่บันทึกก่อนวันออกรางวัลตามเวลาไทยและยืนยันผลโดย GLO</p>
    {settled.length>0&&<>{['v70','v71'].map((id,i)=>{
      const ranks=settled.map(t=>t.evaluation71.scores[id]);
      return <p key={id}>V7.{i} · อันดับเฉลี่ย {fmt(sum(ranks.map(t=>t.mid))/ranks.length)} · Top 10 {ranks.filter(t=>t.rank<=10).length}/{ranks.length}</p>;
    })}<p>V7.1 กระจาย · ตรงใน 10 ชุด {settled.filter(t=>t.first71.spread.includes(t.evaluation71.actual)).length}/{settled.length}</p></>}
    {rows.map(({first71:f,evaluation71:e})=><details className="comparison" key={f.after}>
      <summary>ถัดจาก {dateLabel(f.after)} · {e?.excluded?'บันทึกช้า ไม่นับ':e?'ออก '+e.actual:'รอผล GLO'}</summary>
      <p>บันทึก {new Date(f.created).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p>
      <p>V7.0 · {f.models.v70.top.join(' ')}</p><p>V7.1 · {f.models.v71.top.join(' ')}</p><p>V7.1 กระจาย · {f.spread.join(' ')}</p>
    </details>)}
  </>;
}
