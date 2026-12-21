import * as ort from './assets/auth/ort.wasm.min.mjs';
import {MODEL,probabilities,tensorPixels} from './auth-core.mjs';
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths=new URL('./assets/auth/',import.meta.url).href;
let session=null;
self.onmessage=async({data})=>{const {id,type}=data;try{
 if(type==='load'){session??=await ort.InferenceSession.create(new URL('./assets/auth/model_quantized.onnx',import.meta.url).href,{executionProviders:['wasm'],graphOptimizationLevel:'all'});if(session.inputNames.length!==1)throw Error('Unexpected model interface');self.postMessage({id,ok:true,loaded:true});return}
 if(!session)throw Error('Model not loaded');const pixels=tensorPixels(new Uint8ClampedArray(data.pixels),MODEL.size);const input=new ort.Tensor('float32',pixels,[1,3,224,224]);let output;try{output=await session.run({[session.inputNames[0]]:input});const scores=probabilities(output[session.outputNames[0]].data);self.postMessage({id,ok:true,scores})}finally{input.dispose();if(output)for(const t of Object.values(output))t.dispose()}
 }catch(e){self.postMessage({id,ok:false,error:String(e.message||e).slice(0,220)})}};
