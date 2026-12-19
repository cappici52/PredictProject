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

const {draws,trees}=workerData;
const report=analyzeFirst(draws,draws.at(-1),trees,true);
parentPort.postMessage(report?{
  first64:journalSnapshot(report),first65:frozenForecast(report),first66:snapshot66(report),first67:snapshot67(report),first68:snapshot68(report),first69:snapshot69(report),first70:snapshot70(report),first71:snapshot71(report),first72:snapshot72(report)
}:{});
