/* Photo viewing never calls the music transport. */
(()=>{'use strict';
 const desk=document.createElement('section');desk.className='memory-desk';desk.setAttribute('aria-label','Fotos y dedicatoria sobre la mesa');desk.hidden=true;
 document.querySelector('.plinth-wrap').append(desk);
 const viewer=document.createElement('div');viewer.className='photo-viewer';viewer.hidden=true;viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');viewer.setAttribute('aria-label','Foto de recuerdo');
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Cerrar foto y volver al reproductor');const image=document.createElement('img');image.alt='Foto de recuerdo';viewer.append(image,close);document.body.append(viewer);
 let focus=null,latest={photos:[],dedication:{},sender:'',show:true},motion=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function tilt(x,y){if(!motion||document.hidden)return;x=Number(x);y=Number(y);if(!Number.isFinite(x)||!Number.isFinite(y))return;
  desk.style.setProperty('--lean-x',(Math.max(-1,Math.min(1,x))*24).toFixed(2)+'px');desk.style.setProperty('--lean-y',(Math.max(-1,Math.min(1,y))*16).toFixed(2)+'px');desk.style.setProperty('--lean-r',(Math.max(-1,Math.min(1,x))*6).toFixed(2)+'deg');
 }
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
  (info.photos||[]).forEach((src,i)=>{const button=document.createElement('button');button.type='button';button.className='memory-photo';button.style.setProperty('--tilt',[-7,5,-3,8,-6,3][i%6]+'deg');button.setAttribute('aria-label','Ampliar foto '+(i+1));const img=document.createElement('img');img.src=src;img.alt='Recuerdo '+(i+1);button.append(img);button.onclick=()=>showPhoto(src,button);desk.append(button);});
  const d=info.dedication||{};
  if(info.show!==false&&d.message){const letter=document.createElement('article');letter.className='desk-letter';const title=document.createElement('strong');title.textContent=d.name?'Para ti, '+d.name:'Para ti';const text=document.createElement('p');text.textContent=d.message;const signature=document.createElement('footer');signature.textContent=info.sender?'Con cariño, '+info.sender:'Con cariño';const hide=document.createElement('button');hide.type='button';hide.className='desk-hide';hide.textContent='×';hide.setAttribute('aria-label','Quitar dedicatoria de la mesa');hide.onclick=()=>window.JacobGift?.setDeskDedication(false);letter.append(title,text,signature,hide);desk.append(letter);}
  desk.hidden=!desk.children.length;
  syncMotion();
 }
 window.JacobDesk={render,showPhoto,tilt,requestMotion,refresh:()=>render()};
})();
