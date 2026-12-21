export const VIDEO_LIMITS={bytes:250*1024*1024,seconds:30*60};
export function validateVideoFile(file){
 if(!file||!Number.isFinite(file.size)||file.size<=0)throw new Error('Choose a non-empty video file.');
 if(file.size>VIDEO_LIMITS.bytes)throw new Error('This version accepts videos up to 250 MB. Choose a smaller clip.');
 if(!(file.type?.startsWith('video/')||(!file.type&&/\.(mp4|mov|m4v|webm|ogv)$/i.test(file.name||''))))throw new Error('Choose a video file such as MP4, MOV or WebM. Codec support depends on your browser.');
}
export function validateVideoMetadata(video){
 if(!Number.isFinite(video.duration)||video.duration<=0)throw new Error('The browser could not read a finite video duration. Try exporting the clip as MP4 (H.264/AAC).');
 if(video.duration>VIDEO_LIMITS.seconds)throw new Error('This version accepts videos up to 30 minutes. Choose a shorter clip.');
 if(!(video.videoWidth>0&&video.videoHeight>0))throw new Error('No playable video track was found. Choose a video supported by this browser.');
}
// Blob URLs reference the selected file without reading the whole video into a JS buffer.
// Each selection gets a new media element: a MediaElementAudioSourceNode cannot be
// attached twice to the same element, even after its first AudioContext is closed.
export class LocalVideo {
 constructor(file,{document:doc=globalThis.document,urls=URL,Audio=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
  validateVideoFile(file);this.urls=urls;this.Audio=Audio;this.info={bytes:file.size,type:file.type||'unknown'};this.ready=false;this.completed=false;this.disposed=false;this.audioError=null;
  const v=this.video=doc.createElement('video');v.className='local-video';v.preload='metadata';v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.setAttribute('aria-label','Selected device video');v.controls=false;v.loop=false;v.muted=false;v.volume=1;v.playbackRate=1;
  this.url=urls.createObjectURL(file);v.src=this.url;
 }
 load(){return new Promise((resolve,reject)=>{
  this.rejectLoad=reject;const v=this.video;const clear=()=>{clearTimeout(this.timer);v.onloadedmetadata=null};
  v.onloadedmetadata=()=>{clear();try{validateVideoMetadata(v);this.info={...this.info,durationSeconds:v.duration,width:v.videoWidth,height:v.videoHeight};this.ready=true;this.rejectLoad=null;resolve(this)}catch(e){reject(e)}};
  v.onerror=()=>{clear();reject(new Error('This browser could not decode the video. Try an MP4 file using H.264 video and AAC audio.'))};
  this.timer=setTimeout(()=>{clear();reject(new Error('Video metadata timed out. Download the video to your device first, then choose it again.'))},20000);v.load();
 })}
 enableAudio(){
  if(this.disposed)return Promise.reject(new Error('Video session has ended.'));
  try{
   if(!this.context){if(!this.Audio)throw new Error('Web Audio unavailable');const c=this.context=new this.Audio();this.source=c.createMediaElementSource(this.video);this.analyser=c.createAnalyser();this.analyser.fftSize=4096;this.analyser.smoothingTimeConstant=0;this.source.connect(this.analyser);this.analyser.connect(c.destination)}
   this.audioError=null;return this.context.resume().catch(e=>{this.audioError=e;throw e});
  }catch(e){this.audioError=e;return Promise.reject(e)}
 }
 pause(){this.video.pause();return this.context?.suspend().catch(()=>{})}
 dispose(){
  if(this.disposed)return;this.disposed=true;this.ready=false;clearTimeout(this.timer);this.rejectLoad?.(new Error('Video selection cancelled.'));this.rejectLoad=null;
  const v=this.video;v.onloadedmetadata=v.onerror=v.onended=v.onpause=v.onwaiting=v.onplaying=v.onseeking=v.onratechange=null;v.pause();v.removeAttribute('src');v.load();v.remove();
  try{this.source?.disconnect();this.analyser?.disconnect()}catch{}
  this.context?.close().catch(()=>{});this.context=this.source=this.analyser=null;
  if(this.url)this.urls.revokeObjectURL(this.url);this.url=null;
 }
}
