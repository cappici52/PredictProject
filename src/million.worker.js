import {fullRanking} from './rank64.mjs';

self.onmessage=({data:{groups,positions}})=>{
  try {
    const {order}=fullRanking(groups);
    const five=positions.map(row=>row.map((_,i)=>i).sort((a,b)=>row[b]-row[a]||a-b).slice(0,5));
    const pool=[];
    function expand(p,n) {
      if(p===6) {pool.push(n);return;}
      for(const digit of five[p]) expand(p+1,n*10+digit);
    }
    expand(0,0);
    const inverse=new Uint32Array(order.length);
    order.forEach((number,i)=>{inverse[number]=i+1;});
    pool.sort((a,b)=>inverse[a]-inverse[b]);
    self.postMessage({order,inverse,pool,five},[order.buffer,inverse.buffer]);
  } catch { self.postMessage({error:true}); }
};
