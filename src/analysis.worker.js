import { analyze } from './engine.mjs';
import { forecast } from './forecast.mjs';
import { analyzeTwo } from './two-v3.mjs';
import { analyzeV4 } from './v4.mjs';
self.onmessage = ({data}) => {
  try {
    const result=analyze(data.draws,data.context);
    result.forecast=forecast(data.draws,data.context,data.years);
    result.v3=analyzeTwo(data.draws,data.context);
    result.v4=analyzeV4(data.archive,data.context,data.horizon);
    self.postMessage({result});
  }
  catch(error) { self.postMessage({error:error.message}); }
};
