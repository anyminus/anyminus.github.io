import {profilePrivacyNoticeViews} from './interface-templates/registries/ProfilePrivacyNotice';
import {useInterfaceTemplateId,resolveInterfaceView} from './interface-templates/selection';
import {useEffect,useRef,useState} from 'react';
import {api} from './catalog';
import {visitConsentChanged} from './analytics';

type Choice='off'|'partial'|'on';
type State={token:string;choice:Choice|null;busy:boolean;error:boolean};
function readChoice(value:unknown):Choice{
 if(!value||typeof value!=='object')throw Error('invalid consent response');
 const v=value as Record<string,unknown>;
 const scopes=[v.enabled,v.visitsEnabled,v.journeyEnabled];
 if(!scopes.every(x=>typeof x==='boolean'))throw Error('invalid consent response');
 return scopes.every(x=>x===true)?'on':scopes.some(x=>x===true)?'partial':'off';
}
function useProfilePrivacyNoticeController({getToken,guestVisit}:{getToken?:()=>string|null;guestVisit?:{visible:boolean;allowed:boolean;failed:boolean;setAllowed:(allowed:boolean)=>void}}){
 const token=getToken?.()??null;
 const [state,setState]=useState<State|null>(null);
 const [refresh,setRefresh]=useState(0);
 const scope=useRef<{token:string;controller:AbortController;busy:boolean}|null>(null);
 useEffect(()=>{
  setState(null);
  if(!token)return;
  const controller=new AbortController(),current={token,controller,busy:false};
  scope.current=current;
  void api.productConsent(token,undefined,AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])).then(x=>{
   if(scope.current===current&&!controller.signal.aborted)setState({token,choice:readChoice(x),busy:false,error:false});
  }).catch(()=>{if(scope.current===current&&!controller.signal.aborted)setState({token,choice:null,busy:false,error:true})});
  return ()=>{controller.abort();if(scope.current===current)scope.current=null};
 },[token,refresh]);
 async function change(enabled:boolean){
  const current=scope.current;
  if(!token||!state||state.token!==token||state.choice===null||!current||current.token!==token||current.busy||getToken?.()!==token)return;
  current.busy=true;
  const before=state.choice;
  setState({token,choice:before,busy:true,error:false});
  try{
   const result=await api.productPersonalAnalyticsConsent(token,enabled,AbortSignal.any([current.controller.signal,AbortSignal.timeout(10000)]));
   const choice=readChoice(result);
   if(choice!==(enabled?'on':'off'))throw Error('consent not confirmed');
   if(scope.current!==current||getToken?.()!==token)return;
   setState({token,choice,busy:false,error:false});
   window.dispatchEvent(new Event(visitConsentChanged));
  }catch{
   if(scope.current!==current||getToken?.()!==token)return;
   // A timed-out POST may have succeeded. Refresh the effective server state
   // before allowing another explicit change; never retry the write automatically.
   window.dispatchEvent(new Event(visitConsentChanged));
   setState({token,choice:null,busy:false,error:true});
  }finally{current.busy=false}
 }
 const visibleState=state?.token===token?state:null;
 return {guestVisit,signedIn:!!token,choice:visibleState?.choice??null,busy:!!visibleState?.busy,error:!!visibleState?.error,change,retry:()=>setRefresh(x=>x+1)};
}
export type ProfilePrivacyNoticeViewModel=ReturnType<typeof useProfilePrivacyNoticeController>;
export function ProfilePrivacyNotice(props:Parameters<typeof useProfilePrivacyNoticeController>[0]){
 const templateId=useInterfaceTemplateId();
 const model=useProfilePrivacyNoticeController(props);
 return resolveInterfaceView(templateId,profilePrivacyNoticeViews)(model);
}
