import {headphoneRecordingPreset,type VoiceEffects} from './recordingSync';

type Profile={music:number;voice:number;smart:boolean;offsetDb:number;smartLatency:boolean;mastering:boolean;boostDb:number;echo:number|null;reverb:number|null};
type Profiles={headphones:Profile;speaker:Profile};
const range=(x:number,min=0,max=100)=>Number.isInteger(x)&&x>=min&&x<=max;
function valid(p:Profile){
 return p&&range(p.music)&&range(p.voice)&&range(p.offsetDb,-6,6)&&range(p.boostDb,0,12)
 &&[p.echo,p.reverb].every(x=>x===null||range(x))
 &&[p.smart,p.mastering,p.smartLatency].every(x=>typeof x==='boolean');
}
export async function readProfiles(origin:string|null){
 if(!origin)return null;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1200);
 try{
  const response=await fetch(origin+'/v1/recording-profiles',{cache:'no-store',credentials:'omit',signal:controller.signal});
  if(!response.ok)return null;
  const data:Profiles=await response.json();
  return valid(data.headphones)&&valid(data.speaker)?data:null;
 }catch{return null}finally{clearTimeout(timer)}
}
export function videoPreset(data:Profiles|null,headphones:boolean,effects:VoiceEffects){
 if(!data)return headphoneRecordingPreset(headphones,effects);
 const p=headphones?data.headphones:data.speaker;
 return {levels:{music:p.music,voice:p.voice},smart:{enabled:p.smart,offsetDb:p.offsetDb},
 effects:{boostDb:p.boostDb,echo:p.echo??effects.echo,reverb:p.reverb??effects.reverb},
 mastering:p.mastering,smartLatency:!headphones&&p.smartLatency};
}
