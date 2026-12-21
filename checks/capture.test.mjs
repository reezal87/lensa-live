import {LocalVideo} from '../dist/local-video.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as capture from '../dist/capture.mjs';
import * as metrics from '../dist/metrics.mjs';
const env={secure:true,api:true,embedded:false,cameraPolicy:null,microphonePolicy:null};
assert.equal(capture.mediaConstraints('camera').audio,false);
assert.equal(capture.mediaConstraints('audio').video,false);
assert.ok(!('frameRate' in capture.mediaConstraints('both').video));
let calls=[];const fakeDevices={async getUserMedia(c){calls.push(c);if(calls.length===1)throw Object.assign(new Error(),{name:'OverconstrainedError'});return 'stream'}};
assert.equal(await capture.requestMedia(fakeDevices,'camera','environment'),'stream');assert.equal(calls.length,2);assert.ok(!calls[1].video.width);
let rejectedCalls=0;await assert.rejects(capture.requestMedia({async getUserMedia(){rejectedCalls++;throw Object.assign(new Error(),{name:'NotAllowedError'})}},'both','user'));assert.equal(rejectedCalls,1,'Permission denial must not trigger an automatic second prompt');
assert.equal(capture.captureMessage({name:'NotAllowedError'},'both',env).code,'NotAllowedError');
assert.equal(capture.captureMessage({},'both',{...env,cameraPolicy:false}).code,'MEDIA_POLICY_BLOCKED');
assert.equal(capture.captureMessage({},'both',{...env,secure:false}).code,'HTTPS_REQUIRED');
export function harness({mode='camera',playReject=false,denied=false,policyBlocked=false,fileMode=false}={}){
 const els=new Map(),raf=[],revoked=[];let requested=0;const track={stopped:false,stop(){this.stopped=true},onended:null};const media={getTracks:()=>[track],getVideoTracks:()=>[track],getAudioTracks:()=>[]};
 const draw={clearRect(){},drawImage(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},save(){},restore(){},setLineDash(){},arc(){},fill(){}};
 function element(id=''){return {id,hidden:false,disabled:false,checked:id==='show-face',value:id==='input-mode'?mode:id==='facing'?'environment':id==='source-mode'&&fileMode?'video':'',style:{},children:[],width:640,height:480,videoWidth:640,videoHeight:480,readyState:2,currentTime:0,duration:3,paused:true,seeking:false,ended:false,clientWidth:300,textContent:'',innerHTML:'',setAttribute(){},removeAttribute(){},addEventListener(){},append(){},replaceChildren(){},prepend(){},remove(){},pause(){this.paused=true},load(){if(this.src)queueMicrotask(()=>this.onloadedmetadata?.())},querySelector(sel){return get(id+sel)},getContext(kind){return kind==='2d'?draw:null},play(){this.paused=false;return fileMode?Promise.resolve():playReject?Promise.reject(Object.assign(new Error(),{name:'NotAllowedError'})):new Promise(()=>{})}}}
 const get=id=>{if(!els.has(id))els.set(id,element(id));return els.get(id)};
 const document={permissionsPolicy:policyBlocked?{allowsFeature:n=>n!=='camera'}:null,getElementById:get,querySelectorAll:()=>[],createElement:()=>element(),addEventListener(){},body:{append(){}}};
 const window={isSecureContext:true,addEventListener(){}};window.top=window.self=window;
 const navigator={mediaDevices:{async getUserMedia(){requested++;if(denied)throw Object.assign(new Error(),{name:'NotAllowedError'});return media}}};
 class TestLocalVideo extends LocalVideo{constructor(file){super(file,{document,urls:{createObjectURL:()=>'blob:local-test',revokeObjectURL:url=>revoked.push(url)},Audio:class{constructor(){this.state='suspended';this.sampleRate=16000;this.destination={}}createMediaElementSource(){return {connect(){},disconnect(){}}}createAnalyser(){return {connect(){},disconnect(){},getFloatTimeDomainData(b){for(let i=0;i<b.length;i++)b[i]=.1*Math.sin(2*Math.PI*132*i/16000)}}}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}close(){this.state='closed';return Promise.resolve()}}})}}
 const context={LocalVideo:TestLocalVideo,...capture,...metrics,window,document,navigator,URL,HTMLCanvasElement:{prototype:{}},performance:{now:()=>1000},requestAnimationFrame:cb=>(raf.push(cb),raf.length),cancelAnimationFrame(){},setTimeout:()=>1,clearTimeout(){},confirm:()=>true,console,devicePixelRatio:1};
 vm.createContext(context);
 let source=fs.readFileSync(new URL('../dist/app.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replaceAll('import.meta.url',JSON.stringify('https://example.test/lensa-live/app.mjs'));
 source+='\nloadFace='+ (fileMode?'async()=>null':'()=>new Promise(()=>{})')+';this.testing={start,pauseSession,endSession,chooseDeviceVideo,loop,elapsed,state:()=>state,rows:()=>rows,local:()=>localVideo};';
 vm.runInContext(source,context);return{context,els,get,raf,track,media,requested:()=>requested,revoked};
}
const app=harness();let finished=false;app.context.testing.start().then(()=>finished=true);await new Promise(setImmediate);assert.ok(finished,'Camera start must not await a pending model or video.play() promise');assert.equal(app.context.testing.state(),'running');assert.equal(app.get('camera').hidden,false);assert.equal(app.get('camera').muted,true);assert.equal(app.get('camera').playsInline,true);assert.equal(app.get('camera').srcObject,app.media);assert.ok(app.raf.length>0,'Preview render loop starts before model ready');
await app.context.testing.pauseSession();assert.equal(app.track.stopped,true);assert.equal(app.get('camera').srcObject,null);assert.equal(app.get('camera').hidden,true);
const fail=harness({mode:'both',denied:true});await fail.context.testing.start();assert.equal(fail.requested(),1);assert.equal(fail.context.testing.state(),'idle');assert.equal(fail.get('camera-help').hidden,false);assert.equal(fail.get('retry-camera-only').hidden,false);assert.match(fail.get('camera-diagnostic').textContent,/NotAllowedError/);
const blocked=harness({policyBlocked:true});await blocked.context.testing.start();assert.equal(blocked.requested(),0);assert.match(blocked.get('camera-diagnostic').textContent,/MEDIA_POLICY_BLOCKED/);
const play=harness({playReject:true});await play.context.testing.start();await new Promise(setImmediate);assert.equal(play.context.testing.state(),'running');assert.equal(play.track.stopped,false);assert.equal(play.get('resume-preview').hidden,false,'Autoplay denial offers manual play instead of stopping camera');
await play.context.testing.endSession();assert.equal(play.track.stopped,true);assert.equal(play.context.testing.state(),'idle');
console.log('Passed: camera-only input, relaxed constraints, denied permission, blocked policy, preview independent of analysis/autoplay, manual play recovery, pause/end track cleanup.');
