import React,{useEffect,useState} from 'react';
import {totals79} from './tracker79.mjs';

const empty={date:'',cost:'',received:''};
const money=n=>(n/100).toLocaleString('en-US',{maximumFractionDigits:2})+' ฿';
const url='/api/journal/expenses';
const headers={'X-Lucky-Pixel':'journal','Content-Type':'application/json'};

export function Expenses79({dateLabel}){
  const [state,set]=useState(null),[form,fill]=useState(empty);
  const [busy,wait]=useState(false),[notice,tell]=useState(''),[remove,confirm]=useState('');
  async function load(){
    const response=await fetch(url,{headers});
    if(!response.ok)throw Error();
    set(await response.json());
  }
  useEffect(()=>{load().catch(()=>tell('อ่านบัญชีไม่ได้ กรุณาตรวจเซิร์ฟเวอร์ในเครื่อง'));},[]);
  async function save(op,original){
    if(busy||!state)return;
    wait(true);tell('');
    try{
      const response=await fetch(url,{method:'POST',headers,body:JSON.stringify({
        revision:state.revision,op,original,date:form.date,cost:Math.round(Number(form.cost)*100),
        received:form.received===''?null:Math.round(Number(form.received)*100)
      })});
      if(response.status===409){
        await load();confirm('');fill(empty);
        tell('ข้อมูลเปลี่ยนจากอีกหน้าต่าง โหลดรายการล่าสุดแล้ว กรุณาตรวจอีกครั้ง');return;
      }
      if(response.status===422){tell('มีงวดนี้แล้ว เลือกแก้ไขเพื่อรวมยอดของงวดเดียวกัน');return;}
      if(!response.ok)throw Error();
      set(await response.json());fill(empty);confirm('');
      tell(op==='remove'?'ลบรายการแล้ว':'บันทึกในเครื่องแล้ว');
    }catch{tell('ยืนยันการบันทึกไม่ได้ กรุณาโหลดรายการใหม่เพื่อตรวจสอบ');}
    finally{wait(false);}
  }
  const entries=state?.entries??[],t=totals79(entries);
  const field=key=>({value:form[key],onChange:e=>fill({...form,[key]:e.target.value})});
  return <>
    <p>บันทึกยอดรวมหนึ่งรายการต่องวดในเครื่องนี้เท่านั้น แยกจากเงินจำลองและไฟล์สำรองคำทำนาย</p>
    {state&&<>
      <div className="fig79">
        <div>จ่ายจริงทั้งหมด<b>{money(t.spent)}</b></div>
        <div>รับจริงทั้งหมด<b>{money(t.received)}</b></div>
        <div>สุทธิเฉพาะงวดปิดยอด<b>{t.settled?money(t.net):'—'}</b></div>
        <div>รอปิดยอด<b>{t.pending} งวด</b></div>
      </div>
      <form onSubmit={e=>{e.preventDefault();save(form.original?'edit':'add',form.original);}}>
        <fieldset className="form79" disabled={busy}>
          <label>วันที่ออกรางวัล<input type="date" required {...field('date')}/></label>
          <label>ยอดจ่ายจริง (บาท)<input type="number" inputMode="decimal" required min="0.01" max="1000000000" step="0.01" {...field('cost')}/></label>
          <label>เงินรางวัลรับจริง (บาท)<input type="number" inputMode="decimal" min="0" max="1000000000" step="0.01" placeholder="เว้นว่างถ้ารอผล" {...field('received')}/></label>
          <button className="save79" type="submit">{form.original?'บันทึกการแก้ไข':'เพิ่มรายการ'}</button>
          {form.original&&<button type="button" onClick={()=>fill(empty)}>ยกเลิก</button>}
        </fieldset>
      </form>
      <p>กรอก 0 เมื่อไม่ถูกรางวัล เว้นช่องเงินรางวัลว่างไว้ถ้ายังไม่รู้ผล ยอดสุทธิจะหักเฉพาะต้นทุนของงวดที่ปิดยอดแล้ว</p>
    </>}
    <p role="status">{notice} {notice&&<button disabled={busy} onClick={()=>load().then(()=>{tell('');fill(empty);confirm('');}).catch(()=>tell('โหลดรายการไม่ได้'))}>โหลดใหม่</button>}</p>
    {state&&!entries.length&&<p>ยังไม่มีรายการเงินจริง</p>}
    {!!entries.length&&<div className="n73-scroll"><table className="audit74"><thead><tr><th>งวด</th><th>จ่าย</th><th>รับ</th><th>สุทธิ</th><th>จัดการ</th></tr></thead>
      <tbody>{entries.map(e=><tr key={e.date}><th>{dateLabel(e.date)}</th><td>{money(e.cost)}</td><td>{e.received===null?'รอผล':money(e.received)}</td>
        <td>{e.received===null?'—':money(e.received-e.cost)}</td>
        <td>{remove===e.date?<><button disabled={busy} onClick={()=>save('remove',e.date)}>ยืนยันลบ</button> <button onClick={()=>confirm('')}>ยกเลิก</button></>:
        <><button disabled={busy} onClick={()=>{confirm('');tell('');fill({date:e.date,original:e.date,cost:String(e.cost/100),received:e.received===null?'':String(e.received/100)});}}>แก้ไข</button> <button disabled={busy} onClick={()=>confirm(e.date)}>ลบ</button></>}</td>
      </tr>)}</tbody></table></div>}
  </>;
}
