import {useId,useState} from 'react';
import {Button} from './components/design-system';
import {t,getLanguage} from '../../i18n.mjs';
const awardLabels:Record<string,string>={'first-song':'Первое исполнение','ten-songs':'10 разных песен','fifty-songs':'50 разных песен','ten-active-days':'10 активных дней'};
type View={enabled:boolean;goal:number;activeDays:number;songs:number;earned:string[]};
export function DefaultPracticeCard({view,onEnable,onReset,onGoal,blocked=false}:{view:View;onEnable:()=>void;onReset:()=>void;onGoal:(goal:number)=>void;blocked?:boolean}){
 const heading=useId(),goalId=useId(),[confirm,setConfirm]=useState(false);
 const n=new Intl.NumberFormat(getLanguage());
 return <section className="ds-practice" aria-labelledby={heading}>
  <h2 id={heading}>{t('Мой прогресс')}</h2>
  <p className="metadata">{t('Пока раздел видят только администраторы.')}</p>
  <p className="metadata">{t('Хранится только на этом устройстве. История запусков не учитывается.')}</p>
  {!view.enabled?<Button variant="secondary" onClick={onEnable}>{t('Включить прогресс')}</Button>:<>
   <div className="ds-practice-stat"><span>{t('Активные дни на этой неделе')}</span><strong>{n.format(view.activeDays)} / {n.format(view.goal)}</strong></div>
   <progress aria-label={t('Активные дни на этой неделе')} max={view.goal} value={Math.min(view.activeDays,view.goal)}/>
   <div className="ds-practice-stat"><span>{t('Разные песни за 90 дней')}</span><strong>{n.format(view.songs)}</strong></div>
   <div className="ds-practice-stat"><label htmlFor={goalId}>{t('Цель на неделю, дней')}</label><select id={goalId} value={view.goal} onChange={e=>onGoal(Number(e.target.value))}>{[1,2,3,4,5,6,7].map(day=><option key={day} value={day}>{n.format(day)}</option>)}</select></div>
   {view.earned.length>0&&<><p className="ds-practice-awards">{t('Достижения')}</p><ul>{view.earned.map(id=><li key={id}>{t(awardLabels[id]??id)}</li>)}</ul></>}
   {confirm?<div className="ds-practice-actions"><Button variant="secondary" onClick={()=>{onReset();setConfirm(false)}}>{t('Удалить локальный прогресс')}</Button><Button variant="secondary" onClick={()=>setConfirm(false)}>{t('Отмена')}</Button></div>:<Button variant="secondary" onClick={()=>setConfirm(true)}>{t('Отключить прогресс')}</Button>}
  </>}
  {blocked&&<p className="metadata" role="status">{t('Не удалось сохранить локальный прогресс.')}</p>}
 </section>;
}
