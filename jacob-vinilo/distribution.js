(()=>{'use strict';
 const native=typeof window.ArmatNative!=='undefined',access=window.JacobAccess;
 let site='';
 try{site=native&&ArmatNative.distributionStatus?JSON.parse(ArmatNative.distributionStatus()).website:localStorage.getItem('jacobvinilo.website')||'';}catch{}
 if(!site&&!native&&location.protocol==='https:'&&!location.hostname.endsWith('androidplatform.net'))site=new URL('./',location.href).href;
 window.JacobDistribution={website:()=>site};
 const section=document.createElement('section');section.className='fld access-box';section.dataset.settingsSection='advanced';section.innerHTML='<label>Tu reproductor</label><p id="accessState" class="note"></p><p class="note">Acceso completo: sin límite de listas ni dedicatorias.</p>';document.querySelector('.drawer-body').append(section);
 if(native){const recover=document.createElement('button');recover.type='button';recover.className='btn-line';recover.textContent='Abrir una dedicatoria';recover.onclick=()=>{const link=prompt('Pega el enlace de la dedicatoria que recibiste:');if(link)ArmatNative.openGift?.(link);};section.append(recover);}
 const activateDialog=document.createElement('dialog');activateDialog.className='app-dialog activation-dialog';activateDialog.id='activationDialog';activateDialog.innerHTML='<h2>Activa Jacob_Vinilo</h2><p>Compra tu acceso completo: tu teléfono se activa solo, apenas se confirme tu pago. No necesitas copiar ningún código.</p><button type="button" id="buyInlineOpen" class="dedication-entry">Comprar Jacob_Vinilo · S/ 30</button><div id="buyInlinePanel" hidden><form id="buyInlineForm"><label for="buyName">Tu nombre</label><input id="buyName" maxlength="120" autocomplete="name" required><label for="buyCountry">País y prefijo</label><select id="buyCountry" aria-label="País"></select><input id="buyPrefix" inputmode="numeric" placeholder="Prefijo, por ejemplo 52" aria-label="Otro prefijo" hidden><label for="buyPhone">Tu WhatsApp</label><input id="buyPhone" type="tel" placeholder="927 518 590" autocomplete="tel" required><p class="note">Tus datos se usan solo para gestionar esta compra.</p><button id="buyCreate" class="btn-line solid" type="submit">Continuar</button></form><p id="buyStatus" role="status" aria-live="polite"></p><form id="buyPaymentForm" hidden><label for="buyReference">Referencia o detalle de tu yapeo</label><input id="buyReference" maxlength="100" placeholder="Fecha, hora y referencia de la operación" required><label for="buyReceipt">Captura de tu Yape (obligatoria)</label><input id="buyReceipt" type="file" accept="image/*" required><button id="buySubmit" class="btn-line solid" type="submit">Ya hice mi Yape · enviar a revisión</button></form><button id="buyRefresh" class="btn-line" type="button" hidden>Actualizar estado</button></div><details id="codeDetails"><summary>¿Ya tienes un código?</summary><form id="activationForm"><label for="accessCode">Tu código</label><input id="accessCode" autocomplete="off" spellcheck="false" placeholder="JV2-…" required><button id="accessActivate" class="btn-line solid" type="submit">Activar mi música</button></form><p id="accessResult" role="status"></p></details><p class="note">¿Prefieres coordinar directamente?</p><a id="activationHelp" target="_blank" rel="noopener">Consultar mi compra por WhatsApp</a>';document.body.append(activateDialog);if(!native){const hint=document.createElement('p');hint.className='note';hint.textContent='En la web, la compra se vincula a este navegador. Si usarás Android, instala primero el APK y compra o activa allí.';activateDialog.append(hint);}
 // El plan gratis (con publicidad, tope diario de canciones y de ecualizador) ya deja usar la app:
 // este diálogo ahora se puede cerrar siempre, no bloquea la entrada a quien no ha comprado.
 const entry=document.createElement('button');entry.type='button';entry.className='dedication-entry';entry.id='dedicateSong';entry.textContent='♡ Dedicar una canción';
 // Ecualizador y Álbumes sugeridos suben junto a "Dedicar una canción", arriba del reproductor, como pidió el dueño.
 const eqBtn=document.getElementById('eqOpenBtn'),suggestBtn=document.getElementById('suggestOpenBtn'),quickRow=document.createElement('div');
 quickRow.className='quick-row';quickRow.append(entry);
 if(eqBtn&&suggestBtn){const stack=document.createElement('div');stack.className='eq-stack';stack.append(eqBtn,suggestBtn);quickRow.append(stack);}
 document.querySelector('.plinth-wrap').prepend(quickRow);
 entry.onclick=()=>{if(!access.get().full){openAccess();return;}if(!document.querySelector('#drawer').classList.contains('open'))document.querySelector('#gearBtn').click();document.querySelector('[data-settings="gift"]').click();document.getElementById('dedName').focus();};
 const web=document.createElement('section');web.className='fld';web.dataset.settingsSection='advanced';web.innerHTML='<label>Web de descarga y actualizaciones</label><div id="siteEditor"><label for="websiteUrl">Dirección pública HTTPS</label><input id="websiteUrl" type="url" placeholder="https://tu-web/" /><button class="btn-line" id="websiteSave" type="button">Guardar dirección web</button></div><p class="note" id="websiteStatus" role="status"></p><button class="btn-line" id="installNativeUpdate" type="button" hidden>Instalar actualización descargada</button><p class="note">La web se actualiza al pausar la música. En Android, se comprueban y descargan las actualizaciones desde esta web; el sistema solicita confirmar la instalación.</p>';
 document.querySelector('.drawer-body').append(web);
 const credits=document.createElement('section');credits.className='fld';credits.dataset.settingsSection='advanced';credits.innerHTML='<label>Créditos y derechos</label><p class="app-credits">Hecho por Jorge Eduardo Garcia Bayona, con IA.</p><p class="app-credits">© 2026 Jorge Eduardo Garcia Bayona. Jacob_Vinilo. Los derechos de autor de las canciones pertenecen a sus respectivos compositores y artistas.</p><p class="app-credits">Código distribuido bajo GPL-3.0 o posterior; se conservan los derechos y licencias de las bibliotecas y recursos de sus respectivos titulares. El acceso de la aplicación no vende derechos sobre las canciones.</p>';
 document.querySelector('.drawer-body').append(credits);
 const $=id=>document.getElementById(id);
 const upgrade=document.createElement('button');upgrade.type='button';upgrade.className='btn-line';upgrade.textContent='Quitar límites · Pro por S/ 30';upgrade.onclick=openAccess;section.append(upgrade);
 function paint(){
  const info=access.get();upgrade.hidden=Boolean(info.pro);
  $('accessState').textContent=info.pro?(info.owner?'Edición de dueño · uso completo':'Reproductor activado (Pro)')
   :'Plan gratis (con publicidad): '+(info.songsToday ?? 0)+'/'+(info.songsLimit ?? 5)+' canciones hoy · '+(info.eqToday ?? 0)+'/'+(info.eqLimit ?? 3)+' usos del ecualizador';
  $('siteEditor').hidden=!info.full;$('websiteUrl').value=site||'';$('websiteStatus').textContent=site?'Web de Jacob_Vinilo: '+site:'Configura tu web pública para compartir dedicatorias.';
  if((native?info.pro:info.full)&&activateDialog.open)activateDialog.close();
 }
 function openAccess(){if(!(native?access.get().pro:access.get().full)&&!activateDialog.open)activateDialog.showModal();}
 document.addEventListener('jacob-access-needed',openAccess);document.addEventListener('jacob-access-changed',paint);$('activationHelp').href=access.whatsapp();
 $('activationForm').onsubmit=async event=>{event.preventDefault();$('accessActivate').disabled=true;$('accessResult').textContent='Activando…';try{if(await access.activate($('accessCode').value)){paint();}else $('accessResult').textContent=window.__activationError||'Revisa el código de tu compra.';}finally{$('accessActivate').disabled=false;}};

 /* Compra con activación automática: sin código que copiar ni pegar. El vendedor solo confirma el
    Yape en el panel; apenas lo aprueba, este teléfono se activa solo (jv_purchase_review ya genera
    el código único por compra, y jv_purchase_redeem impide que el mismo código active un segundo
    teléfono, así que nada de esto duplica accesos). */
 let buyOrder=null,buyToken=null,buyTimer=null,buyPolling=false,buyDone=false,readBuyPhone=null;
 try{const saved=JSON.parse(localStorage.getItem('jacobvinilo.buy.v1')||'null');if(saved?.id&&saved?.token){buyOrder=saved.id;buyToken=saved.token;}}catch{}
 function buyDevice(){let id=localStorage.getItem('jacob-purchase-device');if(!/^[a-f0-9]{32}$/.test(id||'')){id=crypto.randomUUID().replace(/-/g,'');localStorage.setItem('jacob-purchase-device',id);}return id;}
 function buyMessage(text){$('buyStatus').textContent=text;}
 async function buyReceiptBase64(file){const image=await createImageBitmap(file);const scale=Math.min(1,1100/Math.max(image.width,image.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();let quality=.82,dataUrl=canvas.toDataURL('image/jpeg',quality);while(dataUrl.length>480000&&quality>.35){quality-=.12;dataUrl=canvas.toDataURL('image/jpeg',quality);}if(dataUrl.length>480000)throw new Error('La captura es muy pesada. Usa una foto más pequeña de tu Yape.');return dataUrl;}
 async function buyPaint(info){
  if(info.status==='approved'){
   if(access.get().full){buyMessage('¡Listo! Ya tienes tu música completa.');localStorage.removeItem('jacobvinilo.buy.v1');buyDone=true;return;}
   buyMessage('Pago aprobado. Activando tu música…');
   if(await access.activate(info.code)){localStorage.removeItem('jacobvinilo.buy.v1');buyMessage('¡Listo! Ya tienes tu música completa.');paint();buyDone=true;}
   else buyMessage(window.__activationError||'No se pudo activar todavía. Reintentando…');
   return;
  }
  if(info.status==='review')buyMessage('Recibimos tu aviso. Apenas el vendedor confirme tu pago, tu teléfono se activa solo: no hace falta que hagas nada más.');
  else if(info.status==='rejected'){$('buyPaymentForm').hidden=false;buyMessage('Revisa tu pago: '+(info.note||'contacta por WhatsApp.')+' Corrige y reenvía tu captura.');}
  else $('buyPaymentForm').hidden=false;
  $('buyRefresh').hidden=false;
 }
 async function buyRefresh(){if(!buyOrder||buyPolling||buyDone)return;clearTimeout(buyTimer);buyPolling=true;try{const {purchaseRpc}=await import('./commerce-api.js');await buyPaint(await purchaseRpc('jv_purchase_status',{p_id:buyOrder,p_token:buyToken}));}catch(error){buyMessage(error.message);}finally{buyPolling=false;if(!buyDone&&!document.hidden)buyTimer=setTimeout(buyRefresh,8000);}}
 $('buyInlineOpen').onclick=()=>{$('buyInlineOpen').hidden=true;$('buyInlinePanel').hidden=false;$('codeDetails').hidden=true;if(buyOrder)buyRefresh();};
 import('./countries.js').then(({setupPhone})=>{readBuyPhone=setupPhone($('buyCountry'),$('buyPhone'),$('buyPrefix'));});
 $('buyInlineForm').onsubmit=async event=>{event.preventDefault();$('buyCreate').disabled=true;buyMessage('Registrando tu solicitud…');try{const {purchaseRpc,token,hash}=await import('./commerce-api.js');const name=$('buyName').value.trim();if(name.length<1||name.length>120)throw new Error('Escribe tu nombre.');const {phone}=readBuyPhone();const id=crypto.randomUUID(),tok=token();await purchaseRpc('jv_purchase_create',{p_id:id,p_secret_hash:await hash(tok),p_device:buyDevice(),p_name:name,p_phone:phone});buyOrder=id;buyToken=tok;localStorage.setItem('jacobvinilo.buy.v1',JSON.stringify({id,token:tok}));$('buyInlineForm').hidden=true;await buyRefresh();}catch(error){buyMessage(error.message);}finally{$('buyCreate').disabled=false;}};
 $('buyPaymentForm').onsubmit=async event=>{event.preventDefault();if(!buyOrder)return;$('buySubmit').disabled=true;try{const {purchaseRpc}=await import('./commerce-api.js');const file=$('buyReceipt').files[0];if(!file)throw new Error('Adjunta la captura de tu Yape.');const receipt=await buyReceiptBase64(file);await buyPaint(await purchaseRpc('jv_purchase_submit',{p_id:buyOrder,p_token:buyToken,p_reference:$('buyReference').value.trim(),p_receipt:receipt}));}catch(error){buyMessage(error.message);}finally{$('buySubmit').disabled=false;}};
 $('buyRefresh').onclick=buyRefresh;
 if(buyOrder){$('buyInlineOpen').hidden=true;$('buyInlinePanel').hidden=false;$('buyInlineForm').hidden=true;$('codeDetails').hidden=true;buyRefresh();}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&buyOrder&&!buyDone&&!buyPolling)buyRefresh();});
 $('websiteSave').onclick=()=>{try{const url=new URL($('websiteUrl').value.trim());if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw 0;const value=url.href.replace(/\/+$/,'')+'/';if(native&&!ArmatNative.setWebsite(value))throw 0;site=value;if(!native)localStorage.setItem('jacobvinilo.website',site);paint();}catch{$('websiteStatus').textContent='Escribe la dirección HTTPS pública de tu web, sin parámetros.';}};
 $('installNativeUpdate').onclick=()=>ArmatNative.installUpdate();
 /* Solo para quien es Pro: compra, cortesía/semilla del dueño o el dueño. En la versión libre, la
    sección "Actualizaciones" de Ajustes (ver index.html) ya explica que es un beneficio de Pro y
    no debe tocarse aquí para no pisar ese mensaje. */
 if(native&&ArmatNative.checkUpdates&&access.get().pro){
  $('checkUpd').textContent='Buscar actualización en la web';$('autoUpd').closest('label').style.display='';
  $('checkUpd').addEventListener('click',event=>{event.stopImmediatePropagation();ArmatNative.checkUpdates(true);},true);
  function poll(){try{const info=JSON.parse(ArmatNative.distributionStatus());$('installNativeUpdate').hidden=!info.ready;if(info.website&&info.website!==site){site=info.website;paint();if($('autoUpd').checked&&!window.JacobGiftApp.isMusicPlaying())ArmatNative.checkUpdates(false);}if(info.message)$('updStatus').textContent=info.message;}catch{}}
  setInterval(poll,1500);poll();
  const auto=()=>{if($('autoUpd').checked&&!window.JacobGiftApp.isMusicPlaying())ArmatNative.checkUpdates(false);};auto();document.addEventListener('visibilitychange',()=>{if(!document.hidden)auto();});
 }
 const showSections=()=>{const selected=document.querySelector('[data-settings][aria-selected="true"]')?.dataset.settings;for(const box of [section,web,credits])box.hidden=selected!=='advanced';};
 $('shareCard')?.addEventListener('click',event=>{event.stopImmediatePropagation();if(!access.get().full){openAccess();return;}$('shareWa').click();},true);
 document.querySelectorAll('[data-settings]').forEach(button=>button.addEventListener('click',showSections));showSections();paint();
 // Ya no se abre el diálogo de compra solo. El plan gratis (con tope diario y publicidad) se usa
 // directo; quien quiera comprar lo hace desde "Dedicar una canción" o el aviso al llegar al tope.
})();
