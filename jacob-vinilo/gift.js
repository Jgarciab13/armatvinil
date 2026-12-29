/* Personal gifts are stored locally and exported explicitly by their owner. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),KEY='jacobvinilo.gift.v1',MAX=8*1024*1024;
 const native=typeof window.ArmatNative!=='undefined', app=window.JacobGiftApp;
 let gift={theme:'classic',openAt:'',sender:'',effects:{snow:true,lights:true,bells:true},photos:[],voice:null},dbPromise,renderToken=0;
 const activeUrls=new Set();
 try{gift={...gift,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{}
 if(!Array.isArray(gift.photos))gift.photos=[];
 const phrases=['Lo mejor es compartir contigo','Un recuerdo para sonreír','Tu sonrisa ilumina mis días','Aquí guardamos un momento feliz','Contigo, la vida suena mejor','Nuestro pequeño gran recuerdo','Qué bonito coincidir contigo','Este momento se queda conmigo','Las mejores historias se viven juntos','Una foto, mil motivos para quererte'];
 gift.photos.forEach((photo,i)=>{if(typeof photo.caption!=='string')photo.caption=phrases[(Array.from(photo.id||String(i)).reduce((a,c)=>a+c.charCodeAt(0),0))%phrases.length];});
 gift.effects={snow:true,lights:true,bells:true,...gift.effects};gift.sender=typeof gift.sender==='string'?gift.sender.slice(0,120):'';
 gift.scheduleEnabled=typeof gift.scheduleEnabled==='boolean'?gift.scheduleEnabled:Boolean(gift.openAt);
 function save(){localStorage.setItem(KEY,JSON.stringify(gift));applyTheme();}
 function notice(text){$('giftStatus').textContent=text;}
 function uid(){return crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2);}
 function database(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const request=indexedDB.open('jacobvinilo-gift-assets',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('assets');
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });return dbPromise;
 }
 async function putMany(items){
  const db=await database();await new Promise((resolve,reject)=>{
   const tx=db.transaction('assets','readwrite');for(const [key,blob] of items)tx.objectStore('assets').put(blob,key);
   tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||new Error('No se pudo guardar el regalo'));
  });
 }
 async function get(key){const db=await database();return new Promise((resolve,reject)=>{const req=db.transaction('assets').objectStore('assets').get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
 const dataUrl=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
 function fromData(value,kind){
  const pattern=kind==='photo'?/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/:/^data:audio\/[a-zA-Z0-9.+-]+;base64,([A-Za-z0-9+/=]+)$/;
  const match=typeof value==='string'&&value.match(pattern);if(!match)throw new Error('El regalo contiene un archivo no compatible.');
  const raw=atob(match[1]);if(raw.length>(kind==='photo'?1200000:2*1024*1024))throw new Error('El archivo del regalo es demasiado grande.');
  const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return new Blob([bytes],{type:value.slice(5,value.indexOf(';'))});
 }
 async function photoBlob(file){
  const image=await createImageBitmap(file);const scale=Math.min(1,760/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('No se pudo leer la foto.')),'image/jpeg',.8));
 }
 function objectUrl(blob){const url=URL.createObjectURL(blob);activeUrls.add(url);return url;}
 function clearUrls(){for(const url of activeUrls)URL.revokeObjectURL(url);activeUrls.clear();}
 function applyTheme(){
  document.body.classList.toggle('gift-christmas',gift.theme==='christmas');$('giftTheme').value=gift.theme==='christmas'?'christmas':'classic';$('giftDate').value=gift.openAt||'';$('giftSender').value=gift.sender;
  $('giftSchedule').checked=gift.scheduleEnabled;$('giftDate').hidden=!gift.scheduleEnabled;$('giftDateLabel').hidden=!gift.scheduleEnabled;
  ribbon.textContent='✦ Una Navidad para recordar'+(gift.sender.trim()?' · De '+gift.sender.trim():' · Para ti')+' ✦';
  for(const effect of ['snow','lights','bells'])$('giftEffect-'+effect).checked=gift.effects[effect]!==false;
  $('giftSignature').textContent=gift.sender.trim()?'Con cariño, '+gift.sender.trim():'Con cariño';
  $('giftDeskDedication').checked=gift.deskDedication!==false;
  $('giftDeskPhotos').checked=gift.deskPhotos!==false;$('giftDeskMotion').checked=gift.deskMotion!==false;
  $('giftBellToggle').hidden=gift.theme!=='christmas';$('giftBellToggle').textContent=gift.effects.bells?'Campanitas: activadas':'Campanitas: silenciadas';$('giftBellToggle').setAttribute('aria-pressed',String(gift.effects.bells!==false));
  if(festive){festive.update({...gift.effects});if(gift.theme!=='christmas')festive.close();else if(root.classList.contains('on'))festive.open();}
 }
 const ribbon=document.createElement('div');ribbon.className='christmas-ribbon';
 const editor=document.createElement('section');editor.className='fld gift-editor';editor.dataset.settingsSection='gift';
 editor.innerHTML=`<label>Tu dedicatoria</label>
 <label for="giftSender">Remitente · tu nombre</label><input type="text" id="giftSender" maxlength="120" autocomplete="name" placeholder="Tu nombre" />
 <p class="note">La canción y las fotos viajan en la misma dedicatoria. El chat, si lo adjuntas, se abre dentro de Jacob_Vinilo.</p><label for="giftTheme">Presentación</label><select id="giftTheme"><option value="christmas">Navidad</option><option value="classic">Clásica</option></select>
 <div class="gift-effect-settings"><label class="chk"><input type="checkbox" id="giftEffect-snow" checked /> Copos de nieve</label><label class="chk"><input type="checkbox" id="giftEffect-lights" checked /> Luces navideñas</label><label class="chk"><input type="checkbox" id="giftEffect-bells" checked /> Campanitas al abrir</label></div>
 
 <label class="chk"><input type="checkbox" id="giftSchedule" /> Programar apertura (opcional)</label>
 <label id="giftDateLabel" for="giftDate" hidden>Fecha y hora de apertura</label><input type="datetime-local" id="giftDate" hidden />
 <div class="gift-actions"><button class="btn-line" id="giftPreview" type="button">Ver dedicatoria</button></div>
 <label>Fotos sobre la mesa</label><p class="note">Añade hasta seis recuerdos. Se colocan como fotos vintage sobre la mesa; tócalas para ampliarlas sin pausar la música.</p>
 <label class="chk"><input type="checkbox" id="giftDeskDedication" checked /> Mostrar la dedicatoria en la mesa</label>
 <label class="chk"><input type="checkbox" id="giftDeskPhotos" checked /> Mostrar fotos en la mesa</label>
 <label class="chk"><input type="checkbox" id="giftDeskMotion" checked /> Mover las fotos al inclinar el celular</label>
 <button class="btn-line" id="giftPhotosPick" type="button">Añadir fotos</button><input id="giftPhotosInput" type="file" accept="image/*" multiple hidden />
 <div id="giftEditorPhotos" class="gift-editor-previews"></div>
 <label hidden>Mensaje de voz anterior</label><div class="gift-actions"><button class="btn-line" id="giftVoicePick" type="button">Subir grabación</button><button class="btn-line" id="giftVoiceClear" type="button">Quitar grabación</button></div>
 <input id="giftVoiceInput" type="file" accept="audio/*" hidden />
 <audio id="giftEditorVoice" controls preload="none" hidden></audio>
 <label hidden>Archivos anteriores</label><div class="gift-actions"><button class="btn-line" id="giftExport" type="button">Compartir regalo completo</button><button class="btn-line" id="giftImport" type="button">Abrir archivo de regalo</button></div>
 <input id="giftImportInput" type="file" accept=".jvgift,application/json,application/octet-stream" hidden />
 <p class="note" hidden>El archivo incluye tu carta, fotos y grabación. Quien lo reciba puede abrirlo desde esta sección, incluso sin internet. ${native?'Para la música sin red, guarda antes la canción completa desde Música.':'YouTube necesita conexión; los archivos de audio locales se pueden escuchar sin red.'}</p>
 <p class="note" id="giftStatus" role="status"></p>`;
 document.querySelector('.drawer-body').prepend(editor);
 editor.hidden=document.querySelector('[data-settings="gift"]').getAttribute('aria-selected')!=='true';
 const root=$('gift');root.innerHTML=`<div class="gift-card" role="dialog" aria-modal="true" aria-label="Dedicatoria">
 <button type="button" class="gift-close" id="giftClose" aria-label="Cerrar dedicatoria">×</button><button type="button" id="giftBellToggle" class="gift-bell-toggle" aria-pressed="true">Campanitas: activadas</button>
 <div class="gift-holly" aria-hidden="true">🎄 <span>Feliz Navidad</span> 🎄</div><div class="gift-ribbon-bow" aria-hidden="true">🎀</div>
 <div class="gift-eyebrow" id="giftEyebrow">Una dedicatoria para ti</div><div class="gift-parcel" id="giftParcel" aria-hidden="true">🎁</div>
 <h2>Para ti, <span id="giftName">—</span></h2><p class="gift-foot" id="giftWait" hidden></p>
 <button type="button" class="gift-btn" id="giftBtn">Ver dedicatoria</button>
 <div id="giftContents" hidden><img class="gift-record" src="marca.jpg" alt="Jacob_Vinilo" /><div class="gift-text" id="giftText"></div>
 <div class="gift-photos" id="giftGallery"></div><button type="button" class="gift-song" id="giftVoicePlay" hidden>Escuchar mensaje de voz</button><audio id="giftVoice" controls preload="none" hidden></audio>
 <button type="button" class="gift-song" id="giftSong">Reproducir</button><p class="gift-foot gift-signature" id="giftSignature">Con cariño</p><p class="gift-foot gift-brandmark">Creado con Jacob_Vinilo</p></div></div>`;
 const festive=window.JacobFestive.attach(root,{...gift.effects,isMusicPlaying:app.isMusicPlaying});
 const stopVoice=()=>{$('giftVoice').pause();$('giftEditorVoice').pause();festive.hush();};
 function close(){root.classList.remove('on');festive.close();stopVoice();sessionStorage.setItem('gift-done','1');}
 $('giftClose').onclick=close;root.addEventListener('click',event=>{if(event.target===root)close();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&root.classList.contains('on'))close();});
 $('giftVoice').addEventListener('play',()=>{festive.hush();app.pauseMusic();$('giftVoicePlay').textContent='Pausar mensaje de voz';});
 $('giftVoice').addEventListener('pause',()=>{$('giftVoicePlay').textContent='Escuchar mensaje de voz';});
 $('giftEditorVoice').addEventListener('play',app.pauseMusic);
 $('giftVoicePlay').onclick=()=>{const audio=$('giftVoice');if(audio.paused)audio.play().catch(error=>notice('No se pudo abrir esta grabación. Prueba otro formato de audio.'));else audio.pause();};
 async function renderAssets(){
  window.JacobDesk?.flush();
  const token=++renderToken;clearUrls();$('giftGallery').replaceChildren();$('giftEditorPhotos').replaceChildren();
  const deskPhotos=[];
  const pages=Math.max(1,Math.ceil(gift.photos.length/6));gift.photoPage=Math.max(0,Math.min(pages-1,Number(gift.photoPage)||0));
  let more=$('giftMorePhotos');if(!more){more=document.createElement('button');more.type='button';more.id='giftMorePhotos';more.className='btn-line';$('giftEditorPhotos').after(more);more.onclick=()=>{gift.photoPage=(gift.photoPage+1)%Math.max(1,Math.ceil(gift.photos.length/6));save();renderAssets().catch(showError);};}
  more.hidden=pages===1;more.textContent='Más fotos · grupo '+(gift.photoPage+1)+' de '+pages;
  for(const item of gift.photos.slice(gift.photoPage*6,gift.photoPage*6+6)){
   const blob=await get(item.id);if(token!==renderToken)return;if(!blob)continue;
   const src=objectUrl(blob),figure=document.createElement('figure'),image=document.createElement('img');image.src=src;image.alt='Foto de recuerdo';deskPhotos.push({id:item.id,src,caption:item.caption});
   const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Quitar foto de recuerdo');
   remove.onclick=()=>{gift.photos=gift.photos.filter(photo=>photo.id!==item.id);save();renderAssets().catch(showError);};
   const phrase=document.createElement('input');phrase.type='text';phrase.maxLength=100;phrase.value=item.caption;phrase.setAttribute('aria-label','Frase de la foto');phrase.onchange=()=>{item.caption=phrase.value.trim().slice(0,100);save();renderAssets().catch(showError);};
   figure.append(image,phrase,remove);$('giftEditorPhotos').append(figure);const view=image.cloneNode();view.tabIndex=0;view.setAttribute('role','button');view.setAttribute('aria-label','Ampliar foto de recuerdo');view.onclick=()=>window.JacobDesk?.showPhoto(src,view,item.caption);view.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')view.click();};$('giftGallery').append(view);
  }
  window.JacobDesk?.render({photos:gift.deskPhotos===false?[]:deskPhotos,dedication:app.getDedication(),sender:gift.sender.trim(),show:gift.deskDedication!==false,motion:gift.deskMotion!==false,positions:gift.positions||{},onPositions:positions=>{gift.positions=positions;localStorage.setItem(KEY,JSON.stringify(gift));}});
  const voice=gift.voice&&await get(gift.voice.id);if(token!==renderToken)return;
  $('giftVoicePlay').hidden=!voice;
  for(const id of ['giftVoice','giftEditorVoice']){const audio=$(id);audio.pause();audio.hidden=!voice;if(voice)audio.src=objectUrl(voice);else audio.removeAttribute('src');}
 }
 function showError(error){notice(error?.message||'No se pudo guardar el regalo. Vuelve a intentar.');}
 function captureForm(){app.saveDedication(app.readForm());gift.theme=$('giftTheme').value;gift.scheduleEnabled=$('giftSchedule').checked;gift.openAt=gift.scheduleEnabled?$('giftDate').value:'';gift.sender=$('giftSender').value.slice(0,120);save();}
 function open(preview=false){
  const d=app.getDedication();$('giftName').textContent=d.name||'alguien especial';$('giftText').textContent=d.message||'Preparé este rincón para compartir contigo mi música y nuestros recuerdos. Feliz Navidad.';
  $('giftEyebrow').textContent=gift.theme==='christmas'?'Esta Navidad hay algo para ti':'Hay algo para ti';
  $('giftContents').hidden=true;$('giftParcel').hidden=false;$('giftBtn').hidden=false;
  const when=gift.scheduleEnabled&&gift.openAt&&new Date(gift.openAt);const waiting=!preview&&when&&!isNaN(when)&&when>new Date();
  $('giftWait').hidden=!waiting;$('giftBtn').disabled=Boolean(waiting);
  $('giftWait').textContent=waiting?'Tu regalo abre el '+when.toLocaleString('es-PE',{dateStyle:'long',timeStyle:'short'}):'';
  $('giftBtn').textContent=preview?'Ver dedicatoria':'Ver dedicatoria';$('giftSong').hidden=!app.getTrack();
  root.classList.add('on');applyTheme();$('giftClose').focus();renderAssets().catch(showError);
 }
 $('giftBtn').onclick=()=>{$('giftContents').hidden=false;$('giftBtn').hidden=true;$('giftParcel').hidden=true;if(gift.theme==='christmas')festive.ring();sessionStorage.setItem('gift-done','1');};
 $('giftSong').onclick=()=>{stopVoice();app.playSong();close();};
 $('giftTheme').onchange=()=>{gift.theme=$('giftTheme').value;save();};$('giftDate').onchange=()=>{gift.openAt=$('giftDate').value;save();};
 $('giftSchedule').onchange=()=>{gift.scheduleEnabled=$('giftSchedule').checked;if(!gift.scheduleEnabled)gift.openAt='';save();};

 $('giftSender').oninput=()=>{gift.sender=$('giftSender').value.slice(0,120);save();};
 $('giftDeskDedication').onchange=()=>{gift.deskDedication=$('giftDeskDedication').checked;save();renderAssets().catch(showError);};
 $('giftDeskPhotos').onchange=()=>{gift.deskPhotos=$('giftDeskPhotos').checked;save();renderAssets().catch(showError);};
 $('giftDeskMotion').onchange=async()=>{gift.deskMotion=$('giftDeskMotion').checked;save();if(gift.deskMotion)await window.JacobDesk?.requestMotion();renderAssets().catch(showError);};
 for(const effect of ['snow','lights','bells'])$('giftEffect-'+effect).onchange=event=>{gift.effects[effect]=event.target.checked;save();};
 $('giftBellToggle').onclick=()=>{gift.effects.bells=!gift.effects.bells;save();if(gift.effects.bells)festive.ring();};
 $('giftPreview').onclick=()=>{captureForm();open(true);};
 $('giftPhotosPick').onclick=()=>$('giftPhotosInput').click();
 $('giftPhotosInput').onchange=async event=>{
  try{
   const slots=Math.max(0,6-gift.photos.length);if(!slots)throw new Error('Ya tienes seis fotos. Quita alguna para añadir otra.');
   const files=Array.from(event.target.files||[]).slice(0,slots),items=[],metadata=[];
   const start=Math.floor(Math.random()*phrases.length);for(const [i,file] of files.entries()){const id=uid();items.push([id,await photoBlob(file)]);metadata.push({id,caption:phrases[(start+i)%phrases.length]});}
   await putMany(items);gift.photos.push(...metadata);save();await renderAssets();notice(files.length+' fotos guardadas.');
  }catch(error){showError(error);}finally{event.target.value='';}
 };
 $('giftVoicePick').onclick=()=>$('giftVoiceInput').click();
 $('giftVoiceInput').onchange=async event=>{
  try{
   const file=event.target.files?.[0];if(!file)return;
   if(file.size>2*1024*1024)throw new Error('La grabación supera 2 MB. Usa un mensaje más corto o comprimido.');
   if(!file.type.startsWith('audio/')&&!/\.(mp3|m4a|aac|ogg|opus|wav|webm|flac|3gp)$/i.test(file.name))throw new Error('Elige una grabación de audio.');
   const blob=file.type.startsWith('audio/')?file:new Blob([file],{type:'audio/mpeg'}),id=uid();
   await putMany([[id,blob]]);gift.voice={id,name:file.name};save();await renderAssets();notice('Tu voz quedó guardada en este dispositivo.');
  }catch(error){showError(error);}finally{event.target.value='';}
 };
 $('giftVoiceClear').onclick=()=>{gift.voice=null;save();renderAssets().catch(showError);notice('Grabación quitada.');};
 async function createBundle(){
  if(!window.JacobAccess?.canDedicate())throw new Error("La dedicatoria recibida no permite enviar regalos.");
  captureForm();const d=app.getDedication();if(!d.name||!d.message)throw new Error('Escribe para quién es y guarda una dedicatoria antes de compartir.');
  const photos=[],photoCaptions=[];for(const item of gift.photos){const blob=await get(item.id);if(blob){photos.push(await dataUrl(blob));photoCaptions.push(item.caption||'Un recuerdo para sonreír');}}
  const voice=gift.voice&&await get(gift.voice.id);
  const bundle={format:'jacob-vinilo-gift',version:1,dedication:d,presentation:getPresentation(),photos,photoCaptions,voice:voice?await dataUrl(voice):null,chat:window.JacobChat?.forGift()||null};
  const json=JSON.stringify(bundle);if(new Blob([json]).size>MAX)throw new Error('El regalo supera 8 MB. Usa menos fotos o una grabación más corta.');
  return bundle;
 }
 async function exportGift(){
  const bundle=await createBundle(),json=JSON.stringify(bundle);
  if(native&&ArmatNative.shareGiftBundle)ArmatNative.shareGiftBundle(json);
  else{const url=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='Regalo-personal.jvgift';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  notice('Regalo preparado. Envíalo y pide que lo abran desde Regalo → Abrir archivo de regalo.');
  return bundle;
 }
 $('giftExport').onclick=()=>exportGift().catch(showError);$('giftImport').onclick=()=>$('giftImportInput').click();
 $('giftImportInput').onchange=async event=>{
  try{
   const file=event.target.files?.[0];if(!file)return;if(file.size>MAX)throw new Error('Este regalo supera el tamaño permitido.');
   const bundle=JSON.parse(await file.text()),d=bundle.dedication;
   if(bundle.format!=='jacob-vinilo-gift'||bundle.version!==1||!d||typeof d.name!=='string'||typeof d.message!=='string'||d.name.length>200||d.message.length>5000)throw new Error('No es un archivo de regalo compatible.');
   if(!Array.isArray(bundle.photos)||bundle.photos.length>6)throw new Error('El álbum del regalo no es válido.');
   const items=[],photos=[];for(const [i,data] of bundle.photos.entries()){const id=uid();items.push([id,fromData(data,'photo')]);photos.push({id,caption:typeof bundle.photoCaptions?.[i]==='string'?bundle.photoCaptions[i].slice(0,100):phrases[i%phrases.length]});}
   let voice=null;if(bundle.voice){const id=uid();items.push([id,fromData(bundle.voice,'voice')]);voice={id,name:'Mensaje de voz'};}
   await putMany(items);
   const presentation=readPresentation(bundle.presentation);
   if(bundle.chat){if(window.JacobChat)window.JacobChat.receive(bundle.chat);else window.__giftChat=bundle.chat;}
   gift={...presentation,photos,voice};
   save();window.JacobAccess?.receive(d.trackId);app.saveDedication(d);await renderAssets();notice('Dedicatoria guardada en este dispositivo.');
  }catch(error){showError(error);}finally{event.target.value='';}
 };
 function getPresentation(){return {theme:gift.theme,openAt:gift.scheduleEnabled?gift.openAt:'',scheduled:Boolean(gift.scheduleEnabled),sender:gift.sender.trim(),deskDedication:gift.deskDedication!==false,deskPhotos:gift.deskPhotos!==false,deskMotion:gift.deskMotion!==false,effects:{...gift.effects}};}
 function readPresentation(p={}){
  if(p==null||typeof p!=='object')p={};
  if(p.sender!==undefined&&(typeof p.sender!=='string'||p.sender.length>120))throw new Error('El remitente no es válido.');
  const scheduleEnabled=p.scheduled===undefined?Boolean(p.openAt):p.scheduled===true;
  return {theme:p.theme==='classic'?'classic':'christmas',scheduleEnabled,openAt:scheduleEnabled&&typeof p.openAt==='string'?p.openAt.slice(0,32):'',sender:typeof p.sender==='string'?p.sender.trim():'',senderPhone:/^[1-9][0-9]{7,14}$/.test(p.senderPhone||'')?p.senderPhone:'',deskDedication:p.deskDedication!==false,deskPhotos:p.deskPhotos!==false,deskMotion:p.deskMotion!==false,effects:{snow:p.effects?.snow!==false,lights:p.effects?.lights!==false,bells:p.effects?.bells!==false}};
 }
 function applyPresentation(p){gift={...gift,...readPresentation(p)};save();}
 gift.theme='classic';gift.scheduleEnabled=false;applyTheme();renderAssets().catch(showError);
 for(const id of ['giftTheme','giftSchedule','giftDate','giftExport','giftImport','giftVoicePick','giftVoiceClear']){const item=$(id);if(item)item.hidden=true;}document.querySelector('.gift-effect-settings').hidden=true;for(const id of ['giftExport','giftImport','giftVoicePick','giftVoiceClear'])$(id).closest('.gift-actions').hidden=true;for(const label of editor.querySelectorAll('label'))if(['giftTheme','giftDate'].includes(label.htmlFor)||label.querySelector('#giftSchedule'))label.hidden=true;
 async function shareMedia(){
  const {sharePhoto}=await import('./dedication-media.js');const photos=[],photoCaptions=[];
  const start=(Number(gift.photoPage)||0)*6;
  for(const item of gift.photos.slice(start,start+6)){const blob=await get(item.id);if(!blob)throw new Error('Una foto no se encuentra en este teléfono. Vuelve a añadirla.');photos.push(await dataUrl(await sharePhoto(blob)));photoCaptions.push(item.caption||'Un recuerdo para sonreír');}
  return {photos,photoCaptions};
 }
 async function receivePhotos(data,captions=[],delivery=''){
  if(!Array.isArray(data)||data.length>6)throw new Error('El álbum recibido no es válido.');if(!data.length)return;
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(delivery||data.join('')))),v=>v.toString(16).padStart(2,'0')).join('');
  const incoming=[],items=[];for(const [i,value] of data.entries()){const id='dedication:'+digest+':'+i;items.push([id,fromData(value,'photo')]);incoming.push({id,caption:typeof captions[i]==='string'?captions[i].slice(0,100):phrases[i%phrases.length]});}
  await putMany(items);const ids=new Set(incoming.map(p=>p.id));gift.photos=[...incoming,...gift.photos.filter(p=>!ids.has(p.id))];gift.photoPage=0;save();await renderAssets();notice('La canción y '+data.length+' fotos quedaron guardadas en este teléfono.');
 }
 window.JacobGift={open,exportGift,createBundle,shareMedia,receivePhotos,getPresentation,applyPresentation,setDeskDedication:show=>{gift.deskDedication=Boolean(show);save();renderAssets().catch(showError);},onPlayback:on=>{if(on)festive.hush();}};
 document.addEventListener('jacob-dedication-changed',()=>renderAssets().catch(showError));
 if(window.__jacobGiftPresentation){try{applyPresentation(window.__jacobGiftPresentation);}catch(error){showError(error);}delete window.__jacobGiftPresentation;}
 if(window.__pendingJacobGift)window.__pendingJacobGift=false;
 if(window.__showIncomingGift)window.__showIncomingGift=false;
})();
