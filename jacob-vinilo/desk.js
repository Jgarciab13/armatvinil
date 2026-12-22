/* Photo viewing never calls the music transport. */
(()=>{'use strict';
 const PHRASES=['Un recuerdo inolvidable','Qué día tan especial','Siempre juntos','Nuestra foto favorita','Con todo mi cariño','Un momento para guardar','Te quiero mucho','Una sonrisa que no se olvida','Guardado en el corazón','Qué bonito recuerdo','Para siempre en mi memoria','Un instante feliz','Nuestra historia continúa','Como si fuera ayer','Un abrazo en una foto','Los mejores momentos','Gracias por estar aquí','Una página de nuestra historia','Momentos que vale la pena recordar','Mi recuerdo preferido','Una foto, mil recuerdos','Felices para siempre','Lo que más quiero','Un pedacito de nuestra vida'];
 const OFFKEY='jacobvinilo.deskOffsets.v1',RANGE=46;
 const desk=document.createElement('section');desk.className='memory-desk';desk.setAttribute('aria-label','Fotos y dedicatoria sobre la mesa');desk.hidden=true;
 document.querySelector('.plinth-wrap').append(desk);
 const tidy=document.createElement('button');tidy.type='button';tidy.className='memory-tidy';tidy.hidden=true;tidy.textContent='Ordenar fotos';
 const viewer=document.createElement('div');viewer.className='photo-viewer';viewer.hidden=true;viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');viewer.setAttribute('aria-label','Foto de recuerdo');
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Cerrar foto y volver al reproductor');const image=document.createElement('img');image.alt='Foto de recuerdo';viewer.append(image,close);document.body.append(viewer);
 let focus=null,latest={photos:[],dedication:{},sender:'',show:true},motion=false;
 let offsets={};try{offsets=JSON.parse(localStorage.getItem(OFFKEY)||'{}')||{};}catch{offsets={};}
 let saveQueued=false;
 function queueSave(){if(saveQueued)return;saveQueued=true;setTimeout(()=>{saveQueued=false;try{localStorage.setItem(OFFKEY,JSON.stringify(offsets));}catch{}},500);}
 function hash(id){let h=0;const s=String(id||'');for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h);}
 function phraseFor(id){return PHRASES[hash(id)%PHRASES.length];}
 function updateTidyVisibility(){tidy.hidden=!Object.keys(offsets).some(id=>{const o=offsets[id];return o&&(Math.abs(o.x)>0.5||Math.abs(o.y)>0.5);});}
 function applyOffset(id){
  const button=desk.querySelector('[data-photo-id="'+CSS.escape(String(id))+'"]');if(!button)return;
  const o=offsets[id]||{x:0,y:0};button.style.setProperty('--px',o.x.toFixed(1)+'px');button.style.setProperty('--py',o.y.toFixed(1)+'px');
 }
 function tilt(x,y){if(!motion||document.hidden)return;x=Number(x);y=Number(y);if(!Number.isFinite(x)||!Number.isFinite(y))return;
  x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));
  desk.style.setProperty('--lean-x',(x*24).toFixed(2)+'px');desk.style.setProperty('--lean-y',(y*16).toFixed(2)+'px');desk.style.setProperty('--lean-r',(x*6).toFixed(2)+'deg');
  /* cada foto se desplaza más hacia el lado al que se inclina el teléfono, con
     una velocidad propia (según su id) para que queden desordenadas entre sí */
  let moved=false;
  (latest.photos||[]).forEach(photo=>{
   const id=typeof photo==='string'?photo:photo.id;if(!id)return;
   const speed=.55+(hash(id)%100)/140;
   const current=offsets[id]||{x:0,y:0};
   let nx=current.x+x*speed*2.1,ny=current.y+y*speed*1.6;
   nx=Math.max(-RANGE,Math.min(RANGE,nx));ny=Math.max(-RANGE,Math.min(RANGE,ny));
   if(nx!==current.x||ny!==current.y){offsets[id]={x:nx,y:ny};applyOffset(id);moved=true;}
  });
  if(moved){queueSave();updateTidyVisibility();}
 }
 function resetOffsets(){
  (latest.photos||[]).forEach(photo=>{const id=typeof photo==='string'?photo:photo.id;if(id)delete offsets[id];});
  desk.querySelectorAll('.memory-photo').forEach(button=>{button.style.setProperty('--px','0px');button.style.setProperty('--py','0px');});
  try{localStorage.setItem(OFFKEY,JSON.stringify(offsets));}catch{}
  updateTidyVisibility();
 }
 tidy.addEventListener('click',resetOffsets);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function syncMotion(){const enabled=latest.motion!==false&&latest.photos?.length>0&&!reduced.matches;
  if(motion===Boolean(enabled))return;motion=Boolean(enabled);
  if(window.ArmatNative?.deskMotion)ArmatNative.deskMotion(motion);
  if(!motion){desk.style.setProperty('--lean-x','0px');desk.style.setProperty('--lean-y','0px');desk.style.setProperty('--lean-r','0deg');}
 }
 async function requestMotion(){
  if(window.ArmatNative?.deskMotion)return true;
  try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')return await DeviceOrientationEvent.requestPermission()==='granted';return true;}catch{return false;}
 }
 window.addEventListener('deviceorientation',event=>{if(!window.ArmatNative?.deskMotion&&event.gamma!==null&&event.beta!==null)tilt(event.gamma/35,(event.beta-45)/60);});
 reduced.addEventListener('change',syncMotion);
 function dismiss(){viewer.hidden=true;image.removeAttribute('src');focus?.focus();}
 close.onclick=dismiss;viewer.onclick=event=>{if(event.target===viewer)dismiss();};document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!viewer.hidden){event.stopImmediatePropagation();dismiss();}},true);
 function showPhoto(src,button){focus=button;image.src=src;viewer.hidden=false;close.focus();}
 function render(info=latest){latest=info;desk.replaceChildren();
  (info.photos||[]).forEach((photo,i)=>{
   const src=typeof photo==='string'?photo:photo.src,id=typeof photo==='string'?'photo-'+i:(photo.id||'photo-'+i);
   const button=document.createElement('button');button.type='button';button.className='memory-photo';button.dataset.photoId=id;
   button.style.setProperty('--tilt',[-7,5,-3,8,-6,3][i%6]+'deg');button.setAttribute('aria-label','Ampliar foto '+(i+1));
   const img=document.createElement('img');img.src=src;img.alt='Recuerdo '+(i+1);
   const caption=document.createElement('span');caption.className='memory-caption';caption.textContent=phraseFor(id);
   button.append(img,caption);button.onclick=()=>showPhoto(src,button);desk.append(button);
   applyOffset(id);
  });
  desk.append(tidy);updateTidyVisibility();
  const d=info.dedication||{};
  if(info.show!==false&&d.message){const letter=document.createElement('article');letter.className='desk-letter';const title=document.createElement('strong');title.textContent=d.name?'Para ti, '+d.name:'Para ti';const text=document.createElement('p');text.textContent=d.message;const signature=document.createElement('footer');signature.textContent=info.sender?'Con cariño, '+info.sender:'Con cariño';const hide=document.createElement('button');hide.type='button';hide.className='desk-hide';hide.textContent='×';hide.setAttribute('aria-label','Quitar dedicatoria de la mesa');hide.onclick=()=>window.JacobGift?.setDeskDedication(false);letter.append(title,text,signature,hide);desk.append(letter);}
  desk.hidden=!(info.photos||[]).length&&!(info.show!==false&&d.message);
  syncMotion();
 }
 window.JacobDesk={render,showPhoto,tilt,requestMotion,refresh:()=>render()};
})();
