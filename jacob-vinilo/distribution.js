(()=>{'use strict';
 const native=typeof window.ArmatNative!=='undefined',access=window.JacobAccess;
 let site='';
 try{site=native&&ArmatNative.distributionStatus?JSON.parse(ArmatNative.distributionStatus()).website:localStorage.getItem('jacobvinilo.website')||'';}catch{}
 if(!site&&!native&&location.protocol==='https:'&&!location.hostname.endsWith('androidplatform.net'))site=new URL('./',location.href).href;
 window.JacobDistribution={website:()=>site};
 const section=document.createElement('section');section.className='fld access-box';section.dataset.settingsSection='advanced';
 section.innerHTML='<label>Acceso a Jacob_Vinilo</label><p id="accessState" class="note"></p><div id="activationFields"><p class="note">Esta invitación incluye una canción. Para añadir tus canciones, compra el acceso o solicita autorización.</p><p class="note">Tu dispositivo: <code id="accessDevice"></code></p><button type="button" class="btn-line" id="accessContact">Comprar o pedir autorización por WhatsApp</button><label for="accessCode">Código de autorización</label><input type="text" id="accessCode" autocomplete="off" placeholder="JV1.…" /><button type="button" class="btn-line" id="accessActivate">Activar mi reproductor</button></div><p class="note" id="accessResult" role="status"></p>';
 document.querySelector('.drawer-body').append(section);
 const web=document.createElement('section');web.className='fld';web.dataset.settingsSection='advanced';web.innerHTML='<label>Web de descarga y actualizaciones</label><div id="siteEditor"><label for="websiteUrl">Dirección pública HTTPS</label><input id="websiteUrl" type="url" placeholder="https://tu-web/" /><button class="btn-line" id="websiteSave" type="button">Guardar dirección web</button></div><p class="note" id="websiteStatus" role="status"></p><button class="btn-line" id="installNativeUpdate" type="button" hidden>Instalar actualización descargada</button><p class="note">La web se actualiza al pausar la música. En Android, se comprueban y descargan las actualizaciones desde esta web; el sistema solicita confirmar la instalación.</p>';
 document.querySelector('.drawer-body').append(web);
 const credits=document.createElement('section');credits.className='fld';credits.dataset.settingsSection='advanced';credits.innerHTML='<label>Créditos y derechos</label><p class="app-credits">Hecho por Jorge Eduardo Garcia Bayona, con IA.</p><p class="app-credits">© 2026 Jorge Eduardo Garcia Bayona. Jacob_Vinilo. Los derechos de autor de las canciones pertenecen a sus respectivos compositores y artistas.</p><p class="app-credits">Código distribuido bajo GPL-3.0 o posterior; se conservan los derechos y licencias de las bibliotecas y recursos de sus respectivos titulares. El acceso de la aplicación no vende derechos sobre las canciones.</p>';
 document.querySelector('.drawer-body').append(credits);
 const $=id=>document.getElementById(id),banner=document.createElement('aside');banner.className='guest-banner';banner.hidden=true;banner.innerHTML='<strong>Una canción especialmente para ti</strong><div>Tu invitación permite escuchar la canción recibida. Puedes solicitar acceso para añadir tu música.</div><button type="button" id="guestSong">Escuchar mi canción</button> <button type="button" id="guestAuthorize">Solicitar acceso</button>';
 document.querySelector('.stage').before(banner);
 function paint(){const info=access.get();$('accessState').textContent=info.full?'Acceso completo autorizado.':'Acceso de invitado · una canción.';$('accessDevice').textContent=info.device||'—';$('activationFields').hidden=Boolean(info.full);$('siteEditor').hidden=!info.full;banner.hidden=Boolean(info.full);$('guestSong').disabled=!info.giftId;
  $('websiteUrl').value=site||'';$('websiteStatus').textContent=site?'Web configurada: '+site:'Aún no hay una web pública configurada. Puedes enviar la tarjeta como archivo; los enlaces de invitación y las actualizaciones necesitan publicar la web.';
 }
 function openAccess(){document.querySelector('#gearBtn').click();document.querySelector('[data-settings="advanced"]').click();section.scrollIntoView({block:'center',behavior:'smooth'});$('accessResult').textContent='Solicita autorización para usar tus propias canciones.';}
 $('guestSong').onclick=()=>window.JacobGiftApp.playSong();$('guestAuthorize').onclick=openAccess;
 document.addEventListener('jacob-access-needed',openAccess);document.addEventListener('jacob-access-changed',paint);
 $('accessContact').onclick=()=>{if(native)location.href=access.whatsapp();else window.open(access.whatsapp(),'_blank','noopener');};
 $('accessActivate').onclick=async()=>{$('accessResult').textContent=await access.activate($('accessCode').value)?'Acceso activado. Ya puedes añadir tus canciones.':'El código no es válido para este dispositivo.';paint();};
 $('websiteSave').onclick=()=>{try{const url=new URL($('websiteUrl').value.trim());if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw 0;const value=url.href.replace(/\/+$/,'')+'/';if(native&&!ArmatNative.setWebsite(value))throw 0;site=value;if(!native)localStorage.setItem('jacobvinilo.website',site);paint();}catch{$('websiteStatus').textContent='Escribe la dirección HTTPS pública de tu web, sin parámetros.';}};
 $('installNativeUpdate').onclick=()=>ArmatNative.installUpdate();
 if(native&&ArmatNative.checkUpdates){
  $('checkUpd').textContent='Buscar actualización en la web';$('autoUpd').closest('label').style.display='';
  $('checkUpd').addEventListener('click',event=>{event.stopImmediatePropagation();ArmatNative.checkUpdates(true);},true);
  function poll(){try{const info=JSON.parse(ArmatNative.distributionStatus());$('installNativeUpdate').hidden=!info.ready;if(info.website&&info.website!==site){site=info.website;paint();if($('autoUpd').checked&&!window.JacobGiftApp.isMusicPlaying())ArmatNative.checkUpdates(false);}if(info.message)$('updStatus').textContent=info.message;}catch{}}
  setInterval(poll,1500);poll();
  const auto=()=>{if($('autoUpd').checked&&!window.JacobGiftApp.isMusicPlaying())ArmatNative.checkUpdates(false);};auto();document.addEventListener('visibilitychange',()=>{if(!document.hidden)auto();});
 }
 const showSections=()=>{const selected=document.querySelector('[data-settings][aria-selected="true"]')?.dataset.settings;for(const box of [section,web,credits])box.hidden=selected!=='advanced';};
 async function sendCard(){
  try{const bundle=await window.JacobGift.createBundle(),json=JSON.stringify(bundle);
   if(native&&ArmatNative.sharePersonalCard){ArmatNative.sharePersonalCard(json);return;}
   const names=['invitacion.html','invitation.css','festive.css','festive.js','invitation.js'];
   const [template,css,effectsCss,effectsJs,script]=await Promise.all(names.map(async name=>{const response=await fetch(name);if(!response.ok)throw new Error('No se pudo leer la tarjeta.');return response.text();}));
   const encoded=btoa(unescape(encodeURIComponent(json))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
   const html=template.replace('<link rel="stylesheet" href="invitation.css">','<style>'+css+'</style>').replace('<link rel="stylesheet" href="festive.css">','<style>'+effectsCss+'</style>').replace('<script src="festive.js"></script>','<script>'+effectsJs+'</script>').replace('<script src="invitation.js"></script>','<script>window.__invitationEncoded='+JSON.stringify(encoded)+';window.__website='+JSON.stringify(site).replace(/</g,'\\u003c')+';\n'+script+'</script>');
   const url=URL.createObjectURL(new Blob([html],{type:'text/html'})),link=document.createElement('a');link.href=url;link.download='Tarjeta-Jacob_Vinilo.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   $('shareStatus').textContent='Tarjeta preparada con tus fotos. Para escuchar dentro de la página, publícala en HTTPS; el archivo también ofrece abrir esta canción en la app o YouTube.';
  }catch(error){$('shareStatus').textContent=error?.message||'No se pudo preparar la tarjeta.';}
 }
 if(!native||ArmatNative.sharePersonalCard){
  $('shareCard').addEventListener('click',event=>{event.stopImmediatePropagation();if(!access.get().full){access.explain();return;}sendCard();},true);
  for(const id of ['shareLink','shareWa'])$(id).addEventListener('click',event=>{if(!site){event.stopImmediatePropagation();$('shareStatus').textContent='Falta publicar y configurar la web. Puedes enviar ahora la tarjeta como archivo.';if(id==='shareWa')sendCard();}},true);
 }
 document.querySelectorAll('[data-settings]').forEach(button=>button.addEventListener('click',showSections));showSections();paint();
})();
