/* Botón "Prepara tus canciones" + asistente de IA que ayuda a quien recibió un regalo a
   agregar su propia música. Aparece cuando access.get().onboarding es verdadero (se activa
   al recibir un regalo) y se puede cerrar manualmente. Responde en texto y, si el dueño del
   teléfono no lo silencia, también lo lee en voz alta (TTS nativo en Android; Web Speech en
   la web/PWA). */
(()=>{'use strict';
 const native=typeof window.ArmatNative!=='undefined';
 const access=window.JacobAccess;
 if(!access)return;
 let history=[],voiceOn=true,open=false;
 const banner=document.createElement('div');
 banner.id='onboardingBanner';banner.hidden=true;
 banner.innerHTML='<button type="button" id="onboardingOpen" class="onboarding-chip">🎵 Prepara tus canciones</button><button type="button" id="onboardingClose" aria-label="Ocultar">×</button>';
 document.body.append(banner);
 const dialog=document.createElement('dialog');
 dialog.id='assistantDialog';dialog.className='app-dialog assistant-dialog';
 dialog.innerHTML='<div class="assistant-head"><h2>Asistente Jacob_Vinilo</h2><button type="button" id="assistantVoiceToggle" aria-pressed="true" title="Silenciar voz">🔊</button><button type="button" id="assistantClose" aria-label="Cerrar">×</button></div>'
  +'<p class="note">Te ayudo con tu música: dime algo como "busca Vuelve de Don Omar y agrégala a mi lista" o "crea una lista con canciones románticas de los 90", y lo hago yo por ti.</p>'
  +'<div id="assistantChips" class="assistant-chips">'
  +'<button type="button" class="btn-line" data-q="Busca la canción Vuelve de Don Omar y agrégala a mi lista">🔎 Buscar y agregar una canción</button>'
  +'<button type="button" class="btn-line" data-q="Crea una lista llamada Románticas 90 y agrega canciones románticas de los 90">🎼 Crear una lista automática</button>'
  +'<button type="button" class="btn-line" data-q="¿Cómo agrego canciones guardadas en mi celular?">📱 Canciones de mi celular</button>'
  +'</div>'
  +'<ul id="assistantMessages" class="assistant-messages" role="log" aria-live="polite"></ul>'
  +'<form id="assistantForm" class="assistant-form"><textarea id="assistantInput" maxlength="500" placeholder="Escribe tu pregunta…" aria-label="Tu pregunta"></textarea><button type="submit" id="assistantSend" class="btn-line solid">Enviar</button></form>'
  +'<p id="assistantStatus" class="note" role="status" aria-live="polite"></p>';
 document.body.append(dialog);
 const $=id=>dialog.querySelector('#'+id);
 function paintBanner(){const info=access.get();banner.hidden=!info.onboarding;}
 function speak(text){
  if(!voiceOn)return;
  if(native&&window.ArmatNative.speak)window.ArmatNative.speak(text);
  else if('speechSynthesis' in window){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='es-PE';speechSynthesis.speak(u);}catch{}}
 }
 function stopSpeaking(){if(native&&window.ArmatNative.stopSpeaking)window.ArmatNative.stopSpeaking();else if('speechSynthesis' in window)try{speechSynthesis.cancel();}catch{}}
 function addBubble(role,text){
  const li=document.createElement('li');li.className='assistant-bubble '+(role==='user'?'from-user':'from-assistant');li.textContent=text;
  $('assistantMessages').append(li);$('assistantMessages').scrollTop=$('assistantMessages').scrollHeight;
 }
 /* Ejecuta en segundo plano lo que el asistente decidió hacer (buscar y agregar una canción,
    o crear una lista y llenarla), sin bloquear el chat; al terminar confirma en texto y voz. */
 async function runActions(actions){
  const tasks=window.JacobMusicActions;
  for(const action of actions||[]){
   if(!tasks)break;
   try{
    if(action.name==='buscar_y_agregar_cancion'){
     const input=action.input||{};
     $('assistantStatus').textContent='Buscando "'+(input.busqueda||'')+'"…';
     const r=await tasks.searchAndAdd(input.busqueda,input.album);
     const msg=r.ok?('✅ Agregué "'+r.title+'" a "'+r.album+'".'):('No pude: '+(r.error||'intenta con otro nombre.'));
     addBubble('assistant',msg);history.push({role:'assistant',text:msg});speak(msg);
    }else if(action.name==='crear_lista_con_canciones'){
     const input=action.input||{};
     $('assistantStatus').textContent='Armando la lista "'+(input.nombre||'')+'"…';
     const r=await tasks.createPlaylist(input.nombre,input.busquedas);
     const msg=r.ok?('✅ Creé "'+r.album+'" con '+r.added+' canciones.'+(r.failed?' ('+r.failed+' no las encontré.)':'')):('No pude armar la lista: '+(r.error||''));
     addBubble('assistant',msg);history.push({role:'assistant',text:msg});speak(msg);
    }
   }catch(error){
    const msg='No pude completar esa tarea. Intenta de nuevo.';
    addBubble('assistant',msg);history.push({role:'assistant',text:msg});speak(msg);
   }
  }
  $('assistantStatus').textContent='';
 }
 async function ask(text){
  text=text.trim();if(!text)return;
  addBubble('user',text);history.push({role:'user',text});
  $('assistantInput').value='';$('assistantStatus').textContent='Pensando…';$('assistantSend').disabled=true;
  try{
   const {assistantAsk}=await import('./commerce-api.js');
   const {reply,actions}=await assistantAsk(text,history.slice(0,-1));
   if(reply){addBubble('assistant',reply);history.push({role:'assistant',text:reply});speak(reply);}
   $('assistantStatus').textContent='';
   $('assistantSend').disabled=false;
   if(Array.isArray(actions)&&actions.length)await runActions(actions);
   return;
  }catch(error){$('assistantStatus').textContent=error.message||'No se pudo responder. Intenta de nuevo.';}
  finally{$('assistantSend').disabled=false;}
 }
 banner.querySelector('#onboardingOpen').addEventListener('click',()=>{
  open=true;try{dialog.showModal();}catch{dialog.show();}
  if(!history.length)addBubble('assistant','¡Hola! Acabas de recibir tu regalo 🎁 — ahora puedes agregar tus propias canciones. ¿En qué te ayudo?');
  $('assistantInput').focus();
 });
 banner.querySelector('#onboardingClose').addEventListener('click',e=>{e.stopPropagation();access.dismissOnboarding();paintBanner();});
 $('assistantClose').addEventListener('click',()=>{dialog.close();stopSpeaking();});
 dialog.addEventListener('close',()=>{open=false;stopSpeaking();});
 $('assistantVoiceToggle').addEventListener('click',()=>{voiceOn=!voiceOn;$('assistantVoiceToggle').textContent=voiceOn?'🔊':'🔇';$('assistantVoiceToggle').setAttribute('aria-pressed',String(voiceOn));if(!voiceOn)stopSpeaking();});
 $('assistantChips').addEventListener('click',e=>{const q=e.target.closest('button')?.dataset.q;if(q)ask(q);});
 $('assistantForm').addEventListener('submit',e=>{e.preventDefault();ask($('assistantInput').value);});
 document.addEventListener('jacob-access-changed',paintBanner);
 paintBanner();
})();
