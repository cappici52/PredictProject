import {parentPort,workerData} from 'node:worker_threads';
import {analyzeFirst} from '../src/first-prize.mjs';
import {journalSnapshot} from '../src/prize63.mjs';
import {frozenForecast} from '../src/recency65.mjs';
import {snapshot66} from '../src/audit66.mjs';
import {snapshot67} from '../src/digits67.mjs';
import {snapshot68} from '../src/ensemble68.mjs';
import {snapshot69} from '../src/stability69.mjs';
import {snapshot70} from '../src/research70.mjs';
import {snapshot71} from '../src/bias71.mjs';
import {snapshot72} from '../src/lag72.mjs';
import {audit74} from '../src/audit74.mjs';
import {snapshot75} from '../src/joint75.mjs';
import {snapshot76} from '../src/research76.mjs';
import {load76} from './load76.mjs';
import {snapshot78} from './model78.mjs';
import {create80} from '../src/fusion80.mjs';
import {create82} from '../src/lag82.mjs';

const {draws,trees}=workerData;
const first75=workerData.needs75?snapshot75(draws):undefined;
let first76;
if(workerData.needs76){
  try{first76=snapshot76(draws,await load76(draws));}
  catch(error){console.error('V7.6 unavailable:',error.message);}
}
let first78,first80;
const stack=new Map();
if(workerData.needs78||workerData.needs80){
  try{first78=await snapshot78(draws,(i,groups)=>stack.set(i,groups));}
  catch(error){console.error('V7.8 unavailable:',error.message);}
}
const fusion=workerData.needs80&&first78?create80(draws):null;
const lag82=workerData.needs82?create82(draws):null;
if(workerData.onlyRecent&&!fusion&&!lag82){
  parentPort.postMessage({first75,first76,first78});
}else{
const {report,first74}=draws.length>=72&&trees?.[draws.at(-1).date]
  ?audit74(draws,trees,true,(i,pool,v74)=>{
    fusion?.step(i,pool,v74,stack.get(i));
    lag82?.step(i,pool.v67);
  })
  :{report:analyzeFirst(draws,draws.at(-1),trees,true)};
if(fusion&&first74)first80=fusion.finish(report,first74,first78);
parentPort.postMessage(report?{
  first74,first75,first76,first78,first80,
  first81:first80?fusion.diagnostics():undefined,
  first82:first74?lag82?.finish(report.variants.v67.groups):undefined,
  first83:first74?lag82?.diagnostics():undefined,
  first64:journalSnapshot(report),first65:frozenForecast(report),first66:snapshot66(report),first67:snapshot67(report),first68:snapshot68(report),first69:snapshot69(report),first70:snapshot70(report),first71:snapshot71(report),first72:snapshot72(report)
}:{});
}
