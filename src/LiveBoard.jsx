import React,{useState} from 'react';
import {scoreboard} from './scoreboard.mjs';
import {firstNames} from './first-prize.mjs';
import {blind72} from './lag72.mjs';
import './live-board.css';

const localTime=s=>new Date(s).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'});
const headers={'X-Lucky-Pixel':'journal'};

export function AutoStatus({data,dateLabel}){
  if(!data)return null;
  const latest=data.draws.at(-1);
  const latestRow=data.records.find(r=>r.after===latest?.date);
  const saved=latestRow?.first80??latestRow?.first78??latestRow?.first72;
  const blocked=!data.integrity?.ok||data.journalError;
  const label=blocked?'ตรวจสอบประวัติ':saved?'บันทึกแล้ว':data.syncing?'กำลังตรวจผลและคำนวณ':'รอซิงก์ GLO';
  return <a className="lp-status" href="#journal">
    <b className={blocked?'lp-warn':''}>{label}</b>
    <span>{latest&&'ถัดจาก '+dateLabel(latest.date)} {saved&&' · '+localTime(saved.created)}</span>
    <strong>ดูประวัติ →</strong>
  </a>;
}

function Backups({data,setData}){
  const [message,notify]=useState('');
  const [busy,setBusy]=useState(false);
  const info=data.integrity;
  async function action(restore){
    if(restore&&!window.confirm('กู้ประวัติจากสำเนาล่าสุดในเครื่อง? ระบบจะเก็บไฟล์ที่ต่างจากสำเนาไว้แยกต่างหาก'))return;
    setBusy(true);
    try{
      const response=await fetch('/api/journal/'+(restore?'restore':'backup'),{headers,method:restore?'POST':'GET'});
      if(!response.ok)throw Error();
      if(restore){
        setData(await response.json());
        notify('กู้คืนและตรวจประวัติแล้ว');
      }else{
        const link=document.createElement('a');
        link.href=URL.createObjectURL(await response.blob());
        link.download='lucky-pixel-'+info.hash.slice(0,12)+'.json';
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
        notify('ส่งไฟล์สำรองให้เบราว์เซอร์แล้ว');
      }
    }catch{notify('ดำเนินการไม่ได้ ตรวจสำเนาใน data/journal-backups แล้วลองใหม่');}
    finally{setBusy(false);}
  }
  return <section className="lp-vault">
    <h3>ประวัติและสำเนาในเครื่อง</h3>
    <p className={!info?.ok||!info.backup?'lp-warn':''} role="status">{!info?.ok?'ยืนยันประวัติไม่ได้ หยุดใช้ข้อมูลนี้ชั่วคราว':info.backup?'ประวัติตรงกับสำเนา SHA-256':'ประวัติตรงกับค่าที่บันทึกไว้ แต่สำเนาใช้ไม่ได้'}</p>
    {info?.created&&<p>สำรองล่าสุด {localTime(info.created)} · เริ่มตรวจ {localTime(info.initial)}</p>}
    <p>ตรวจการเปลี่ยนแปลงหลังเริ่มสำรอง หากแก้ทั้งประวัติและหลักฐานในเครื่องพร้อมกัน ระบบอาจตรวจไม่พบ</p>
    <div className="rank-controls">
      <button className="alternative-button" disabled={busy||!info?.backup} onClick={()=>action(false)}>ดาวน์โหลด JSON</button>
      <button className="alternative-button" disabled={busy||data.syncing||!info?.backup} onClick={()=>action(true)}>กู้สำเนาล่าสุดในเครื่อง</button>
    </div>
    <span role="status">{message}</span>
  </section>;
}

function Strip({value,actual}){
  return <div className="lp-digits">{[...value].map((d,i)=><span key={i} className={actual?.[i]===d?'lp-hit':''}>{d}</span>)}</div>;
}

function Trend({model,dateLabel}){
  const [key,setKey]=useState('three');
  const points=model.points;
  const max=Math.max(1,model[key]);
  const x=i=>12+i*576/points.length;
  const y=v=>130-116*v/max;
  return <div className="lp-chart">
    <div className="rank-controls"><h4>จำนวนงวดสะสม</h4>
      {Object.entries({three:'ตรง ≥ 3',four:'ตรง ≥ 4',six:'ตรงครบ 6'}).map(([id,label])=><button className="alternative-button" key={id} aria-pressed={key===id} onClick={()=>setKey(id)}>{label}</button>)}
    </div>
    {!points.length?<p>กราฟจะแสดงเมื่อมีผลยืนยันงวดแรกของสูตรนี้</p>:<>
      <svg viewBox="0 0 600 144" role="img" aria-label={'สะสม '+model[key]+' จาก '+model.n+' งวด'}>
        {[14,72,130].map(v=><path key={v} d={'M12 '+v+'H588'} stroke="var(--line)" strokeDasharray="5 4"/>)}
        <path d={'M12 130'+points.map((p,i)=>'H'+x(i+1)+'V'+y(p[key])).join('')} fill="none" stroke="var(--mint)" strokeWidth="3"/>
        {points.map((p,i)=><rect key={p.date} x={x(i+1)-4} y={y(p[key])-4} width="8" height="8" fill="var(--yellow)"><title>{dateLabel(p.date)} · {p[key]} งวด</title></rect>)}
      </svg>
      <p>{dateLabel(points[0].date)} – {dateLabel(points.at(-1).date)} · สะสม {model[key]}/{model.n} งวด</p>
    </>}
  </div>;
}

export function LiveBoard({data,setData,dateLabel}){
  const [id,setId]=useState('v72'),[all,setAll]=useState(false),[after,setAfter]=useState('');
  if(!data)return <p>กำลังอ่านประวัติ…</p>;
  const {entries,sorted}=scoreboard(data.records);
  const competition=blind72(data.records);
  const locked=scoreboard(competition.rows.map(t=>({after:t.after,first72:t.first72,
    evaluation72:competition.valid.includes(t)?t.evaluation72:null}))).sorted;
  const showAll=all||!locked.length;
  const list=showAll?sorted:locked;
  const model=list.find(t=>t.id===id)??list[0];
  const history=entries.flatMap(t=>t.picks.filter(p=>p.id===model?.id));
  const item=history.find(t=>t.after===after)??history[0];
  return <section className="lp-board">
    <div className="lp-heading"><h2>ผลทำนายล่วงหน้า</h2><b>{competition.n} / 24 งวด</b></div>
    <div className="lp-track" aria-label={'ประเมินแล้ว '+competition.n+' งวด'}>{Array.from({length:24},(_,i)=><i key={i} className={i<competition.n?'done':''}/>)}</div>
    <p>นับเฉพาะเลขชุดแรกที่บันทึกก่อนวันออกรางวัลตามเวลาไทยและตรวจจาก GLO การตรงบางตำแหน่งไม่ถือว่าถูกรางวัลที่หนึ่ง</p>
    {data.journalError&&<p role="alert" className="lp-warn">{data.journalError}</p>}
    {!data.integrity?.ok&&<Backups data={data} setData={setData}/>}
    {model&&item&&<>
      <div className="rank-controls">
        <button className="alternative-button" disabled={!locked.length} aria-pressed={!showAll} onClick={()=>setAll(false)}>การแข่งขัน V7.2</button>
        <button className="alternative-button" aria-pressed={showAll} onClick={()=>setAll(true)}>ทุกสูตรที่บันทึก</button>
      </div>
      <div className="lp-columns"><div className="lp-ticket">
        <label>สูตร<select value={model.id} onChange={e=>setId(e.target.value)}>{list.map(t=><option key={t.id} value={t.id}>{firstNames[t.id]}</option>)}</select></label>
        <label>งวด<select value={item.after} onChange={e=>setAfter(e.target.value)}>{history.map(t=><option key={t.after} value={t.after}>{t.date?dateLabel(t.date):'ถัดจาก '+dateLabel(t.after)}</option>)}</select></label>
        <p>ชุดแรก · บันทึก {localTime(item.created)}</p>
        <Strip value={item.top[0]} actual={item.actual}/>
        <p>{item.late?'บันทึกช้า ไม่นับ':item.actual?'ผลจริง · ตรง '+item.hit+'/6 หลัก':'รอผล GLO'}</p>
        <Strip value={item.actual??'······'}/>
        <details className="comparison"><summary>ดูครบ 10 ชุด</summary>
          {item.top.map(n=><p key={n}>{n} · {item.actual?[...n].filter((v,i)=>v===item.actual[i]).length+' / 6':'รอผล'}</p>)}
        </details>
      </div><Trend model={model} dateLabel={dateLabel}/></div>
      <h3>อันดับตามผลงานจริง</h3>
      <p>เรียงตามสัดส่วนตรงครบ 6 หลัก ตามด้วย ≥4 และ ≥3 ตามลำดับ ผลเสมอใช้อันดับร่วม กดชื่อสูตรเพื่อดูกราฟ {showAll?'· แต่ละสูตรอาจมีจำนวนงวดต่างกัน':'· นับเฉพาะ 24 งวดแรกที่ตรวจครบเจ็ดสูตร'}</p>
      <div className="table-scroll"><table><thead><tr><th>อันดับ</th><th>สูตร</th><th>ตรวจแล้ว</th><th>ตรง ≥3</th><th>ตรง ≥4</th><th>ครบ 6</th></tr></thead>
        <tbody>{list.map(t=><tr key={t.id} className={t.id===model.id?'active-model':''}><td>{t.rank??'—'}</td><th><button className="text-button" onClick={()=>setId(t.id)}>{firstNames[t.id]}</button></th><td>{t.n}</td>
          {['three','four','six'].map(k=><td key={k}>{t.n?t[k]:'—'}</td>)}</tr>)}</tbody></table></div>
    </>}
    {!model&&data.integrity?.ok&&<p>รอผล GLO เพื่อบันทึกชุดล่วงหน้าครั้งแรก</p>}
    {data.integrity?.ok&&<Backups data={data} setData={setData}/>}
  </section>;
}
