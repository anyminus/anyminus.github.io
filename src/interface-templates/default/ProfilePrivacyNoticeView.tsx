import {GuestVisitPreference} from './components/GuestVisitPreference';
import {Button} from './components/design-system';
import {t as trUi} from '../../i18n.mjs';
import type {ProfilePrivacyNoticeViewModel} from '../../ProfilePrivacyNotice';

export function renderDefaultProfilePrivacyNotice({guestVisit,enabled,busy,error,disable}:ProfilePrivacyNoticeViewModel){
 return <>
  {guestVisit?.visible&&<GuestVisitPreference {...guestVisit}/>}
  {enabled&&<>
   <Button variant="secondary" disabled={busy} onClick={()=>void disable()}>{trUi('Отключить и удалить историю аналитики')}</Button>
   {error&&<p role="status" className="metadata">{trUi('Настройка аналитики пока недоступна')}</p>}
  </>}
 </>;
}
