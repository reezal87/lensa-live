export const finite=Number.isFinite;
export const median=a=>quantile(a,.5);
export function quantile(a,q){const x=a.filter(finite).sort((a,b)=>a-b);if(!x.length)return null;const p=(x.length-1)*q,i=Math.floor(p);return x[i]+(x[Math.ceil(p)]-x[i])*(p-i)}
export function iqr(a){const lo=quantile(a,.25),hi=quantile(a,.75);return lo===null?null:hi-lo}
export function rmsDb(data){let s=0;for(const x of data)s+=x*x;const rms=Math.sqrt(s/data.length);return {rms,db:rms>0?20*Math.log10(rms):null}}
export function pitchAC(input,sampleRate){
 const step=Math.max(1,Math.floor(sampleRate/16000)),n=Math.floor(input.length/step),x=new Float32Array(n);let mean=0;
 for(let i=0;i<n;i++){let v=0;for(let j=0;j<step;j++)v+=input[i*step+j];x[i]=v/step;mean+=x[i]}
 mean/=n;let energy=0;for(let i=0;i<n;i++){x[i]-=mean;energy+=x[i]*x[i]};if(energy/n<1e-7)return {hz:null,strength:0};
 const sr=sampleRate/step,min=Math.floor(sr/450),max=Math.min(Math.ceil(sr/65),Math.floor(n/2)),cor=new Float32Array(max+1);let best=0,lag=0;
 for(let t=min;t<=max;t++){let sum=0,a=0,b=0;for(let j=0;j<n-t;j++){sum+=x[j]*x[j+t];a+=x[j]*x[j];b+=x[j+t]*x[j+t]};cor[t]=sum/Math.sqrt(a*b||1)}
 // First strong local peak suppresses integer-multiple octave errors.
 for(let t=min+1;t<max;t++)if(cor[t]>cor[t-1]&&cor[t]>=cor[t+1]&&cor[t]>.65){if(cor[t]>best){best=cor[t];lag=t}if(best>.90)break}
 if(!lag||best<.65)return {hz:null,strength:best};const l=cor[lag-1],c=cor[lag],r=cor[lag+1],den=l-2*c+r,offset=Math.abs(den)>1e-8?.5*(l-r)/den:0;
 return {hz:sr/(lag+Math.max(-.5,Math.min(.5,offset))),strength:best};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function faceMeasures(points,width,height){
 const p=points.map(v=>({x:v.x*width,y:v.y*height}));
 const ear=ids=>{const[a,b,c,d,e,f]=ids.map(i=>p[i]);return(distance(b,f)+distance(c,e))/(2*distance(a,d))};
 const left=ear([33,160,158,133,153,144]),right=ear([362,385,387,263,373,380]);
 const ec1={x:(p[33].x+p[133].x)/2,y:(p[33].y+p[133].y)/2},ec2={x:(p[362].x+p[263].x)/2,y:(p[362].y+p[263].y)/2};
 const iris=irisOffsets(p,left,right);
 return {earLeft:left,earRight:right,ear:(left+right)/2,lip:distance(p[13],p[14])/distance(p[61],p[291]),roll:Math.atan2(ec2.y-ec1.y,ec2.x-ec1.x)*180/Math.PI,...iris};
}
// Eye-relative geometry only. Not a calibrated gaze estimate or pupil measurement.
export function irisOffsets(p,earA,earB){
 const missing={irisX:null,irisY:null};if(p.length<478||!finite(earA)||!finite(earB)||earA<.12||earB<.12)return missing;
 const eye=(i,a,b)=>{let A=p[a],B=p[b],I=p[i];if(![A,B,I].every(v=>v&&finite(v.x)&&finite(v.y)))return null;if(A.x>B.x)[A,B]=[B,A];const dx=B.x-A.x,dy=B.y-A.y,d2=dx*dx+dy*dy;if(d2<1)return null;const x=I.x-(A.x+B.x)/2,y=I.y-(A.y+B.y)/2,u=(x*dx+y*dy)/d2,v=(-x*dy+y*dx)/d2;if(Math.abs(u)>.6||Math.abs(v)>.35)return null;return {x:u*100,y:v*100}};
 const a=eye(468,33,133),b=eye(473,362,263);return a&&b?{irisX:(a.x+b.x)/2,irisY:(a.y+b.y)/2}:missing;
}
export function deviation(current,baseline){
 if(baseline.length<30)return null;
 const specs=[['ear',.02],['lip',.04],['roll',1]],z=[];
 for(const [key,floor]of specs){const samples=baseline.map(v=>v[key]).filter(finite),m=median(samples);if(!finite(current[key])||m===null)continue;const mad=median(samples.map(x=>Math.abs(x-m)));z.push(Math.abs(current[key]-m)/Math.max(1.4826*mad,floor))}
 return z.length?10*Math.min(median(z)/3,1):null;
}
export function scores(rows,current,faceBase){
 const window=rows.filter(r=>r.t>=current.t-5),voices=window.filter(r=>finite(r.hz)),audio=window.filter(r=>finite(r.db));
 const fullVoice=rows.filter(r=>finite(r.hz)),fullAudio=rows.filter(r=>finite(r.db));
 let vocal=null,continuity=null,editorial=null;
 if(current.t>=15&&audio.length>=10){continuity=10*audio.filter(r=>r.audioActive).length/audio.length;
  if(voices.length>=5&&voices.length/audio.length>=.2&&fullVoice.length>=15){const baseHz=median(fullVoice.map(r=>r.hz));const semi=a=>a.map(r=>12*Math.log2(r.hz/baseHz));const p=iqr(semi(voices))/Math.max(iqr(semi(fullVoice))||0,.1),d=iqr(audio.map(r=>r.db))/Math.max(iqr(fullAudio.map(r=>r.db))||0,.1);vocal=10/(1+.5*(p+d));editorial=.6*continuity+.4*vocal}}
 return {editorial,vocal,continuity,deviation:current.t>=15?deviation(current,faceBase):null};
}
export function csv(rows,meta={}){const keys=['t','subjectEpoch','hz','pitchStrength','db','audioActive','ear','earLeft','earRight','lip','roll','shoulderTilt','blinks','editorial','vocal','continuity','deviation','irisX','irisY'];const labels=['time_s','target_segment','pitch_hz','autocorrelation_strength','level_dbfs','estimated_audio_activity','ear','ear_left','ear_right','lip_opening_ratio','head_tilt_2d_degrees','shoulder_tilt_2d_degrees','cumulative_blink_candidates','editorial_confidence_0_10','vocal_stability_0_10','audio_continuity_0_10','geometry_deviation_0_10','iris_horizontal_eye_width_percent','iris_vertical_eye_width_percent'];const context=[meta.source==='device-video'?'device-video':'live',meta.source==='device-video'?'video-position-seconds':'active-session-seconds',meta.source==='device-video'?(meta.completed?'completed':'partial'):'not-applicable'];return '\uFEFF'+[...labels,'source','time_reference','video_playback_status'].join(',')+'\n'+rows.map(r=>[...keys.map(k=>typeof r[k]==='boolean'?Number(r[k]):finite(r[k])?Number(r[k].toFixed(5)):''),...context].join(',')).join('\n')}
