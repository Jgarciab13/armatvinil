/* Prueba gratuita de 30 minutos (administrable desde el panel) para quien instala sin un código
   activado. Rige la web/PWA a través de access.js; el APK nativo compilado necesita su propio
   cambio en el proyecto Android, fuera de este repositorio web. */
import {purchaseRpc} from './commerce-api.js';
(()=>{
 const access=window.JacobAccess;if(!access)return;
 const banner=document.createElement('p');banner.id='trialBanner';banner.className='trial-banner';banner.hidden=true;banner.setAttribute('role','status');document.body.prepend(banner);
 let warned=false;
 async function refreshMinutes(){
  try{const value=await purchaseRpc('jv_config_get',{p_key:'trial_minutes'});const n=Number(value);if(Number.isFinite(n)&&n>0)localStorage.setItem('jacobvinilo.trial-minutes',String(Math.min(n,10080)));}
  catch{/* se usa el valor ya guardado en este teléfono, o 30 minutos por defecto */}
 }
 function paint(){
  const info=access.trialInfo();
  if(!info.inTrial){banner.hidden=true;return;}
  if(info.expired){
   banner.hidden=true;
   if(!warned){
    warned=true;window.JacobGiftApp?.pauseMusic();access.explain();
    const result=document.getElementById('accessResult');
    if(result)result.textContent='Tu prueba gratuita terminó. Activa tu música completa, ininterrumpida e ilimitada, sin conexión, con un pago único de S/ 30.';
   }
   return;
  }
  warned=false;banner.hidden=false;banner.textContent='Prueba gratuita: te quedan '+info.minutesLeft+' min. Después, un pago único de S/ 30 activa tu música completa, sin interrupciones y sin conexión.';
 }
 document.addEventListener('jacob-access-changed',paint);
 refreshMinutes().then(paint);paint();
 setInterval(paint,15000);setInterval(refreshMinutes,10*60000);
})();
