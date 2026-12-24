/* The desk never sends commands to the audio player. */
(()=>{'use strict';
 const desk=document.createElement('section');desk.className='memory-desk';desk.setAttribute('aria-label','Tus fotos y tu dedicatoria');desk.hidden=true;document.querySelector('.plinth-wrap').append(desk);
 const viewer=document.createElement('div');viewer.className='photo-viewer';viewer.hidden=true;viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');viewer.setAttribute('aria-label','Foto de recuerdo');
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Cerrar foto y volver al reproductor');const image=document.createElement('img'),caption=document.createElement('p');image.alt='Foto de recuerdo';viewer.append(image,caption,close);document.body.append(viewer);
 let focus=null,latest={photos:[],dedication:{},show:true},motion=false,area=null,cards=[],positions={},lastTilt=0,lastSaved=0,saveTimer;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function limits(card){return {x:Math.max(8,(area.clientWidth-card.offsetWidth)/2-8),y:Math.max(8,(area.clientHeight-card.offsetHeight)/2-8)};}
 function paint(card){const p=positions[card.dataset.photo],l=limits(card);card.style.transform=`translate(calc(-50% + ${(p.x*l.x).toFixed(2)}px),calc(-50% + ${(p.y*l.y).toFixed(2)}px)) rotate(${p.angle.toFixed(2)}deg)`;}
 function remember(){clearTimeout(saveTimer);if(!cards.length)return;lastSaved=performance.now();latest.onPositions?.(JSON.parse(JSON.stringify(positions)));}
 function changed(){if(performance.now()-lastSaved>1000)remember();else{clearTimeout(saveTimer);saveTimer=setTimeout(remember,450);}}
 function arrange(){if(!area)return;const cols=Math.min(cards.length,area.clientWidth<360?3:4),rows=Math.ceil(cards.length/cols);area.style.height=(rows*(cards[0]?.offsetHeight+22)+20)+'px';
  cards.forEach((card,i)=>{const l=limits(card),inRow=Math.min(cols,cards.length-Math.floor(i/cols)*cols),col=i%cols,row=Math.floor(i/cols);positions[card.dataset.photo]={x:clamp(((col-(inRow-1)/2)*(card.offsetWidth+12))/l.x,-1,1),y:clamp(((row-(rows-1)/2)*(card.offsetHeight+16))/l.y,-1,1),angle:[-5,4,-2,6,-4,2][i%6]};paint(card);});remember();
 }
 function tilt(x,y){if(!motion||document.hidden||!area)return;x=Number(x);y=Number(y);if(!Number.isFinite(x)||!Number.isFinite(y))return;const now=performance.now(),dt=lastTilt?clamp((now-lastTilt)/1000,.02,.18):.1;lastTilt=now;x=Math.abs(x)<.08?0:clamp(x,-1,1);y=Math.abs(y)<.12?0:clamp(y,-1,1);if(!x&&!y)return;
  cards.forEach((card,i)=>{const p=positions[card.dataset.photo],l=limits(card),weight=.8+i*.12;p.x=clamp(p.x+x*430*dt*weight/l.x,-1,1);p.y=clamp(p.y+y*320*dt*weight/l.y,-1,1);p.angle=clamp(p.angle+x*12*dt*(i%2?1:-1),-22,22);paint(card);});changed();
 }
 function syncMotion(){const enabled=latest.motion!==false&&cards.length>0&&!reduced.matches;if(motion===Boolean(enabled))return;motion=Boolean(enabled);lastTilt=0;if(window.ArmatNative?.deskMotion)ArmatNative.deskMotion(motion);}
 async function requestMotion(){if(window.ArmatNative?.deskMotion)return true;try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')return await DeviceOrientationEvent.requestPermission()==='granted';return true;}catch{return false;}}
 window.addEventListener('deviceorientation',e=>{if(!window.ArmatNative?.deskMotion&&e.gamma!==null&&e.beta!==null)tilt(e.gamma/30,(e.beta-70)/75);});reduced.addEventListener('change',syncMotion);document.addEventListener('visibilitychange',()=>{if(document.hidden)remember();});window.addEventListener('pagehide',remember);
 function dismiss(){viewer.hidden=true;image.removeAttribute('src');caption.textContent='';focus?.focus();}
 close.onclick=dismiss;viewer.onclick=e=>{if(e.target===viewer)dismiss();};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!viewer.hidden){e.stopImmediatePropagation();dismiss();}},true);
 function showPhoto(src,button,phrase=''){focus=button;image.src=src;caption.textContent=phrase;viewer.hidden=false;close.focus();}
 function render(info=latest){clearTimeout(saveTimer);latest=info;desk.replaceChildren();cards=[];positions={};area=null;
  const photos=(info.photos||[]).map((item,i)=>typeof item==='string'?{id:String(i),src:item,caption:''}:item);
  if(photos.length){const tools=document.createElement('div');tools.className='desk-tools';const label=document.createElement('span');label.textContent='Tus recuerdos';const tidy=document.createElement('button');tidy.type='button';tidy.id='deskArrange';tidy.textContent='Ordenar fotos';tidy.onclick=arrange;tools.append(label,tidy);desk.append(tools);area=document.createElement('div');area.className='desk-photo-area';desk.append(area);
   photos.forEach((photo,i)=>{const card=document.createElement('button');card.type='button';card.className='memory-photo';card.dataset.photo=photo.id;card.setAttribute('aria-label','Ampliar foto '+(i+1));const img=document.createElement('img');img.src=photo.src;img.alt='Recuerdo '+(i+1);const phrase=document.createElement('span');phrase.className='memory-caption';phrase.textContent=photo.caption||'Un recuerdo para sonreír';card.append(img,phrase);area.append(card);cards.push(card);
    const saved=info.positions?.[photo.id];positions[photo.id]=saved&&[saved.x,saved.y,saved.angle].every(Number.isFinite)?{x:clamp(saved.x,-1,1),y:clamp(saved.y,-1,1),angle:clamp(saved.angle,-22,22)}:null;
    let drag=null,moved=false;card.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,start:positions[photo.id]&&{...positions[photo.id]}};moved=false;card.setPointerCapture(e.pointerId);};
    card.onpointermove=e=>{if(!drag?.start)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>6)moved=true;if(!moved)return;const l=limits(card);positions[photo.id]={...drag.start,x:clamp(drag.start.x+dx/l.x,-1,1),y:clamp(drag.start.y+dy/l.y,-1,1)};card.style.zIndex='5';paint(card);};
    card.onpointerup=()=>{if(moved)changed();drag=null;card.style.zIndex='';};card.onpointercancel=()=>{drag=null;};card.onclick=()=>{if(moved){moved=false;return;}showPhoto(photo.src,card,photo.caption);};
   });
  }
  const d=info.dedication||{};if(info.show!==false&&d.message){const letter=document.createElement('article');letter.className='desk-letter';const title=document.createElement('strong');title.textContent=d.name?'Para ti, '+d.name:'Para ti';const text=document.createElement('p');text.textContent=d.message;const signature=document.createElement('footer');signature.textContent=info.sender?'Con cariño, '+info.sender:'Con cariño';const hide=document.createElement('button');hide.type='button';hide.className='desk-hide';hide.textContent='×';hide.setAttribute('aria-label','Quitar dedicatoria de la mesa');hide.onclick=()=>window.JacobGift?.setDeskDedication(false);letter.append(title,text,signature,hide);desk.append(letter);}
  desk.hidden=!desk.children.length;
  if(cards.length){const cols=Math.min(cards.length,area.clientWidth<360?3:4),rows=Math.ceil(cards.length/cols);area.style.height=(rows*(cards[0].offsetHeight+22)+20)+'px';if(cards.some(c=>!positions[c.dataset.photo]))arrange();else cards.forEach(paint);}
  syncMotion();
 }
 window.addEventListener('resize',()=>{if(area)cards.forEach(paint);});window.JacobDesk={render,showPhoto,tilt,requestMotion,arrange,flush:remember,refresh:()=>render(),closePhoto:dismiss,isPhotoOpen:()=>!viewer.hidden};
})();
