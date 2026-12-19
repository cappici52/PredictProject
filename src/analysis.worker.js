import { analyze } from './engine.mjs';
import { forecast } from './forecast.mjs';
self.onmessage = ({data}) => {
  try {
    const result=analyze(data.draws,data.context);
    result.forecast=forecast(data.draws,data.context,data.years);
    self.postMessage({result});
  }
  catch(error) { self.postMessage({error:error.message}); }
};
