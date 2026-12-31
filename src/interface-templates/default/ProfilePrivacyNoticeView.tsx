import {GuestVisitPreference} from './components/GuestVisitPreference';
import {Button} from './components/design-system';
import {t as trUi} from '../../i18n.mjs';
import type {ProfilePrivacyNoticeViewModel} from '../../ProfilePrivacyNotice';

export function renderDefaultProfilePrivacyNotice({guestVisit,signedIn,choice,busy,error,change,retry}:ProfilePrivacyNoticeViewModel){
 return <>
  {guestVisit?.visible&&<GuestVisitPreference {...guestVisit}/>}
  {signedIn&&<section className="personal-analytics-card" data-no-analytics aria-label={trUi('Персональная статистика')}>
   <label style={{display:'flex',alignItems:'center',gap:12,minHeight:44}}>
    <input type="checkbox" checked={choice==='on'} aria-checked={choice==='partial'?'mixed':choice==='on'} ref={el=>{if(el)el.indeterminate=choice==='partial'}} disabled={busy||choice===null} onChange={e=>void change(e.target.checked)} aria-describedby="personal-analytics-description" />
    <strong>{trUi('Персональная статистика')}</strong>
   </label>
   <p className="metadata" id="personal-analytics-description">{trUi('Разрешить хранить историю поисков, прослушиваний, исполнений, записи видео, посещений и действий в профиле для улучшения сервиса. При отключении эта дополнительная история удаляется из основного хранилища. Общие показатели, основные функции и заказы сохраняются.')} {trUi('Обычное разрешение действует 60 дней.')}</p>
   {choice==='partial'&&<><p className="metadata">{trUi('Разрешение включено частично. Можно включить все перечисленные категории или отключить их.')}</p><Button variant="secondary" disabled={busy} onClick={()=>void change(false)}>{trUi('Отключить и удалить историю аналитики')}</Button></>}
   {choice===null&&!error&&<p role="status" className="metadata">{trUi('Загрузка')}</p>}
   {error&&<><p role="status" className="metadata">{trUi('Настройка аналитики пока недоступна')}</p><Button variant="secondary" onClick={retry}>{trUi('Повторить')}</Button></>}
  </section>}
 </>;
}
