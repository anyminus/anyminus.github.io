import {profilePrivacyNoticeViews} from './interface-templates/registries/ProfilePrivacyNotice';
import {useInterfaceTemplateId,resolveInterfaceView} from './interface-templates/selection';
import {useEffect,useState} from 'react';
import {api} from './catalog';
import {visitConsentChanged} from './analytics';

function useProfilePrivacyNoticeController({getToken,guestVisit}:{getToken?:()=>string|null;guestVisit?:{visible:boolean;allowed:boolean;failed:boolean;setAllowed:(allowed:boolean)=>void}}){
 const token=getToken?.()??null;
 const [state,setState]=useState<{token:string;busy:boolean;error:boolean}|null>(null);
 useEffect(()=>{
  setState(null);
  if(!token)return;
  const c=new AbortController();
  void api.productConsent(token,undefined,c.signal).then(x=>{
   if(!c.signal.aborted&&x?.enabled===true)setState({token,busy:false,error:false});
  }).catch(()=>{});
  return ()=>c.abort();
 },[token]);
 async function disable(){
  if(!token||!state||state.token!==token||state.busy||getToken?.()!==token)return;
  setState({token,busy:true,error:false});
  try{
   const result=await api.productConsent(token,false,AbortSignal.timeout(10000));
   if(result?.enabled!==false)throw Error();
   setState(current=>current?.token===token?null:current);
   window.dispatchEvent(new Event(visitConsentChanged));
  }catch{
   setState(current=>current?.token===token?{token,busy:false,error:true}:current);
  }
 }
 return {guestVisit,enabled:!!state&&state.token===token,busy:state?.busy,error:state?.error,disable};
}
export type ProfilePrivacyNoticeViewModel=ReturnType<typeof useProfilePrivacyNoticeController>;
export function ProfilePrivacyNotice(props:Parameters<typeof useProfilePrivacyNoticeController>[0]){
 const templateId=useInterfaceTemplateId();
 const model=useProfilePrivacyNoticeController(props);
 return resolveInterfaceView(templateId,profilePrivacyNoticeViews)(model);
}
