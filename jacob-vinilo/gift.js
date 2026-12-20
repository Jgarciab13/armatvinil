/* Personal gifts are stored locally and exported explicitly by their owner. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),KEY='jacobvinilo.gift.v1',MAX=8*1024*1024;
 const native=typeof window.ArmatNative!=='undefined', app=window.JacobGiftApp;
 let gift={theme:'christmas',openAt:'',photos:[],voice:null},dbPromise,renderToken=0;
 const activeUrls=new Set();
 try{gift={...gift,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{}
 if(!Array.isArray(gift.photos))gift.photos=[];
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
 function applyTheme(){document.body.classList.toggle('gift-christmas',gift.theme==='christmas');$('giftTheme').value=gift.theme==='christmas'?'christmas':'classic';$('giftDate').value=gift.openAt||'';}
 const ribbon=document.createElement('div');ribbon.className='christmas-ribbon';ribbon.textContent='✦ Una Navidad para recordar · De Jacob, para ti ✦';document.querySelector('.bar').after(ribbon);
 const editor=document.createElement('section');editor.className='fld gift-editor';editor.dataset.settingsSection='gift';
 editor.innerHTML=`<label>Tu regalo de Navidad</label>
 <label for="giftTheme">Presentación</label><select id="giftTheme"><option value="christmas">Navidad</option><option value="classic">Clásica</option></select>
 <label for="giftDate">Fecha de apertura (opcional)</label><input type="datetime-local" id="giftDate" />
 <div class="gift-actions"><button class="btn-line" id="giftPreview" type="button">Vista previa del regalo</button></div>
 <label>Álbum de recuerdos</label><p class="note">La foto de Jacob acompaña el regalo. Puedes añadir hasta seis fotos más.</p>
 <button class="btn-line" id="giftPhotosPick" type="button">Añadir fotos</button><input id="giftPhotosInput" type="file" accept="image/*" multiple hidden />
 <div id="giftEditorPhotos" class="gift-editor-previews"></div>
 <label>Un mensaje con tu voz</label><div class="gift-actions"><button class="btn-line" id="giftVoicePick" type="button">Subir grabación</button><button class="btn-line" id="giftVoiceClear" type="button">Quitar grabación</button></div>
 <input id="giftVoiceInput" type="file" accept="audio/*" hidden /><p class="note">Graba tu mensaje con la grabadora del celular y añádelo aquí. Máximo 2 MB.</p>
 <audio id="giftEditorVoice" controls preload="none" hidden></audio>
 <label>Enviar o recibir un regalo completo</label><div class="gift-actions"><button class="btn-line" id="giftExport" type="button">Compartir regalo completo</button><button class="btn-line" id="giftImport" type="button">Abrir archivo de regalo</button></div>
 <input id="giftImportInput" type="file" accept=".jvgift,application/json,application/octet-stream" hidden />
 <p class="note">El archivo incluye tu carta, fotos y grabación. Quien lo reciba puede abrirlo desde esta sección, incluso sin internet. La canción de YouTube necesita conexión.</p>
 <p class="note" id="giftStatus" role="status"></p>`;
 document.querySelector('.drawer-body').prepend(editor);
 editor.hidden=document.querySelector('[data-settings="gift"]').getAttribute('aria-selected')!=='true';
 const root=$('gift');root.innerHTML=`<div class="gift-card" role="dialog" aria-modal="true" aria-label="Regalo personal">
 <button type="button" class="gift-close" id="giftClose" aria-label="Cerrar regalo">×</button>
 <div class="gift-eyebrow" id="giftEyebrow">Un regalo especial</div><div class="gift-parcel" id="giftParcel" aria-hidden="true">🎁</div>
 <h2>Para ti, <span id="giftName">—</span></h2><p class="gift-foot" id="giftWait" hidden></p>
 <button type="button" class="gift-btn" id="giftBtn">Abrir mi regalo</button>
 <div id="giftContents" hidden><img class="gift-record" src="icono-512.png" alt="Jacob" /><div class="gift-text" id="giftText"></div>
 <div class="gift-photos" id="giftGallery"></div><button type="button" class="gift-song" id="giftVoicePlay" hidden>Escuchar mensaje de voz</button><audio id="giftVoice" controls preload="none" hidden></audio>
 <button type="button" class="gift-song" id="giftSong">Escuchar la canción de mi regalo</button><p class="gift-foot">Con cariño, Jacob</p></div></div>`;
 const stopVoice=()=>{$('giftVoice').pause();$('giftEditorVoice').pause();};
 function close(){root.classList.remove('on');stopVoice();sessionStorage.setItem('gift-done','1');}
 $('giftClose').onclick=close;root.addEventListener('click',event=>{if(event.target===root)close();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&root.classList.contains('on'))close();});
 $('giftVoice').addEventListener('play',()=>{app.pauseMusic();$('giftVoicePlay').textContent='Pausar mensaje de voz';});
 $('giftVoice').addEventListener('pause',()=>{$('giftVoicePlay').textContent='Escuchar mensaje de voz';});
 $('giftEditorVoice').addEventListener('play',app.pauseMusic);
 $('giftVoicePlay').onclick=()=>{const audio=$('giftVoice');if(audio.paused)audio.play().catch(error=>notice('No se pudo abrir esta grabación. Prueba otro formato de audio.'));else audio.pause();};
 async function renderAssets(){
  const token=++renderToken;clearUrls();$('giftGallery').replaceChildren();$('giftEditorPhotos').replaceChildren();
  for(const item of gift.photos.slice(0,6)){
   const blob=await get(item.id);if(token!==renderToken)return;if(!blob)continue;
   const src=objectUrl(blob),figure=document.createElement('figure'),image=document.createElement('img');image.src=src;image.alt='Foto de recuerdo';
   const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Quitar foto de recuerdo');
   remove.onclick=()=>{gift.photos=gift.photos.filter(photo=>photo.id!==item.id);save();renderAssets().catch(showError);};
   figure.append(image,remove);$('giftEditorPhotos').append(figure);const view=image.cloneNode();$('giftGallery').append(view);
  }
  const voice=gift.voice&&await get(gift.voice.id);if(token!==renderToken)return;
  $('giftVoicePlay').hidden=!voice;
  for(const id of ['giftVoice','giftEditorVoice']){const audio=$(id);audio.pause();audio.hidden=!voice;if(voice)audio.src=objectUrl(voice);else audio.removeAttribute('src');}
 }
 function showError(error){notice(error?.message||'No se pudo guardar el regalo. Vuelve a intentar.');}
 function captureForm(){app.saveDedication(app.readForm());gift.theme=$('giftTheme').value;gift.openAt=$('giftDate').value;save();}
 function open(preview=false){
  const d=app.getDedication();$('giftName').textContent=d.name||'alguien especial';$('giftText').textContent=d.message||'Preparé este rincón para compartir contigo mi música y nuestros recuerdos. Feliz Navidad.';
  $('giftEyebrow').textContent=gift.theme==='christmas'?'Esta Navidad hay algo para ti':'Hay algo para ti';
  $('giftContents').hidden=true;$('giftParcel').hidden=false;$('giftBtn').hidden=false;
  const when=gift.openAt&&new Date(gift.openAt);const waiting=!preview&&when&&!isNaN(when)&&when>new Date();
  $('giftWait').hidden=!waiting;$('giftBtn').disabled=Boolean(waiting);
  $('giftWait').textContent=waiting?'Tu regalo abre el '+when.toLocaleString('es-PE',{dateStyle:'long',timeStyle:'short'}):'';
  $('giftBtn').textContent=preview?'Abrir vista previa':'Abrir mi regalo';$('giftSong').hidden=!app.getTrack();
  root.classList.add('on');$('giftClose').focus();renderAssets().catch(showError);
 }
 $('giftBtn').onclick=()=>{$('giftContents').hidden=false;$('giftBtn').hidden=true;$('giftParcel').hidden=true;sessionStorage.setItem('gift-done','1');};
 $('giftSong').onclick=()=>{stopVoice();app.playSong();close();};
 $('giftTheme').onchange=()=>{gift.theme=$('giftTheme').value;save();};$('giftDate').onchange=()=>{gift.openAt=$('giftDate').value;save();};
 $('giftPreview').onclick=()=>{captureForm();open(true);};
 $('giftPhotosPick').onclick=()=>$('giftPhotosInput').click();
 $('giftPhotosInput').onchange=async event=>{
  try{
   const slots=Math.max(0,6-gift.photos.length);if(!slots)throw new Error('Ya tienes seis fotos. Quita alguna para añadir otra.');
   const files=Array.from(event.target.files||[]).slice(0,slots),items=[],metadata=[];
   for(const file of files){const id=uid();items.push([id,await photoBlob(file)]);metadata.push({id});}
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
 async function exportGift(){
  captureForm();const d=app.getDedication();if(!d.name||!d.message)throw new Error('Escribe para quién es y guarda una dedicatoria antes de compartir.');
  const photos=[];for(const item of gift.photos){const blob=await get(item.id);if(blob)photos.push(await dataUrl(blob));}
  const voice=gift.voice&&await get(gift.voice.id);
  const bundle={format:'jacob-vinilo-gift',version:1,dedication:d,presentation:{theme:gift.theme,openAt:gift.openAt},photos,voice:voice?await dataUrl(voice):null};
  const json=JSON.stringify(bundle);if(new Blob([json]).size>MAX)throw new Error('El regalo supera 8 MB. Usa menos fotos o una grabación más corta.');
  if(native&&ArmatNative.shareGiftBundle)ArmatNative.shareGiftBundle(json);
  else{const url=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='Regalo-de-Jacob.jvgift';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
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
   const items=[],photos=[];for(const data of bundle.photos){const id=uid();items.push([id,fromData(data,'photo')]);photos.push({id});}
   let voice=null;if(bundle.voice){const id=uid();items.push([id,fromData(bundle.voice,'voice')]);voice={id,name:'Mensaje de voz'};}
   await putMany(items);
   gift={theme:bundle.presentation?.theme==='classic'?'classic':'christmas',openAt:typeof bundle.presentation?.openAt==='string'?bundle.presentation.openAt.slice(0,32):'',photos,voice};
   save();app.saveDedication(d);await renderAssets();notice('Regalo abierto y guardado en este dispositivo.');open();
  }catch(error){showError(error);}finally{event.target.value='';}
 };
 applyTheme();renderAssets().catch(showError);
 window.JacobGift={open,exportGift};
 if(window.__pendingJacobGift){window.__pendingJacobGift=false;open();}
})();
