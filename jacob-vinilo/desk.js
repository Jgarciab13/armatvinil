/* The desk never sends commands to the audio player. */
(()=>{'use strict';
 const desk=document.createElement('section');desk.className='memory-desk';desk.setAttribute('aria-label','Tus fotos y tu dedicatoria');desk.hidden=true;document.querySelector('.plinth-wrap').append(desk);
 const viewer=document.createElement('div');viewer.className='photo-viewer';viewer.hidden=true;viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');viewer.setAttribute('aria-label','Foto de recuerdo');
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Cerrar foto y volver al reproductor');const image=document.createElement('img'),caption=document.createElement('p');image.alt='Foto de recuerdo';viewer.append(image,caption,close);document.body.append(viewer);
 let focus=null,latest={photos:[],dedication:{},show:true},motion=false,area=null,cards=[],positions={},velocities={},targets={},zTop=1,dragId=null,raf=0,lastFrame=0,lastSaved=0,saveTimer;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const FRICTION=2.6,RESTITUTION=.45,GRAVITY=520,SETTLE_SPRING=16;
 function footprint(card,angle=22){const rad=Math.abs(angle)*Math.PI/180;return {w:card.offsetWidth*Math.cos(rad)+card.offsetHeight*Math.sin(rad),h:card.offsetHeight*Math.cos(rad)+card.offsetWidth*Math.sin(rad)};}
 function limits(card){const f=footprint(card);return {x:Math.max(1,(area.clientWidth-f.w)/2-6),y:Math.max(1,(area.clientHeight-f.h)/2-6)};}
 function paint(card){const p=positions[card.dataset.photo];if(!p)return;const l=limits(card);card.style.transform=`translate(calc(-50% + ${(p.x*l.x).toFixed(2)}px),calc(-50% + ${(p.y*l.y).toFixed(2)}px)) rotate(${p.angle.toFixed(2)}deg)`;}
 function bring(card){card.style.zIndex=String(++zTop);}
 function remember(){clearTimeout(saveTimer);if(!cards.length)return;lastSaved=performance.now();latest.onPositions?.(JSON.parse(JSON.stringify(positions)));}
 function changed(){if(performance.now()-lastSaved>1000)remember();else{clearTimeout(saveTimer);saveTimer=setTimeout(remember,450);}}
 function layout(){const gap=14,fw=Math.max(...cards.map(c=>footprint(c).w)),fh=Math.max(...cards.map(c=>footprint(c).h)),cols=Math.max(1,Math.min(cards.length,Math.floor((area.clientWidth-16+gap)/(fw+gap)))),rows=Math.ceil(cards.length/cols);return {cols,rows,fw,fh,gap};}
 /* La mesa tiene un tamaño fijo (ver CSS); las fotos pueden montarse entre sí dentro de ese espacio.
    Ordenar (automático al llegar una foto nueva, o manual con el botón) no las teletransporta: cada
    foto recibe un destino y cae/se desliza hasta su lugar con la misma física de gravedad y fricción
    que usa el resto de la mesa (ver stepPhysics), incluso mientras se está "montando". */
 function arrange(){
  if(!area||!cards.length)return;const {cols,fw,fh,gap}=layout();
  cards.forEach((card,i)=>{const id=card.dataset.photo,l=limits(card),row=Math.floor(i/cols),col=i%cols,inRow=Math.min(cols,cards.length-row*cols);
   const target={x:clamp((col-(inRow-1)/2)*(fw+gap)/2/l.x,-1,1),y:clamp((row-.5)*(fh+gap)/2/l.y,-1,1),angle:[-6,5,-3,7,-5,3][i%6]};
   if(!positions[id]){
    positions[id]={x:clamp(target.x+(Math.random()*.5-.25),-1,1),y:-1,angle:Math.random()*360-180};
    velocities[id]={x:(Math.random()*2-1)*30,y:40};
   }else if(!velocities[id])velocities[id]={x:0,y:0};
   targets[id]=target;bring(card);paint(card);
  });
  wake();
 }
 function stepPhysics(now){
  raf=0;if(!cards.length){return;}
  const dt=lastFrame?clamp((now-lastFrame)/1000,.001,.05):.016;lastFrame=now;
  let moving=false;
  cards.forEach(card=>{
   const id=card.dataset.photo;if(id===dragId)return;
   const p=positions[id],v=velocities[id];if(!p||!v)return;
   const l=limits(card),target=targets[id];
   if(target){
    v.x+=(target.x-p.x)*SETTLE_SPRING*l.x*dt;v.y+=(target.y-p.y)*SETTLE_SPRING*l.y*dt;
    p.angle+=(target.angle-p.angle)*Math.min(1,8*dt);
   }
   v.x+=motion?tiltAccel.x*dt:0;v.y+=motion?tiltAccel.y*dt:0;
   const decay=Math.exp(-FRICTION*dt);v.x*=decay;v.y*=decay;
   let nx=p.x+(v.x*dt)/Math.max(40,l.x),ny=p.y+(v.y*dt)/Math.max(40,l.y);
   if(nx>1){nx=1;v.x=-v.x*RESTITUTION;}else if(nx<-1){nx=-1;v.x=-v.x*RESTITUTION;}
   if(ny>1){ny=1;v.y=-v.y*RESTITUTION;}else if(ny<-1){ny=-1;v.y=-v.y*RESTITUTION;}
   p.x=nx;p.y=ny;
   if(target&&Math.abs(v.x)<3&&Math.abs(v.y)<3&&Math.abs(target.x-p.x)<.01&&Math.abs(target.y-p.y)<.01){
    p.x=target.x;p.y=target.y;p.angle=target.angle;v.x=0;v.y=0;delete targets[id];
   }
   paint(card);
   if(Math.abs(v.x)>2||Math.abs(v.y)>2||targets[id])moving=true;
  });
  if(moving||motion)raf=requestAnimationFrame(stepPhysics);else{lastFrame=0;changed();}
 }
 function wake(){if(!raf)raf=requestAnimationFrame(stepPhysics);}
 let tiltAccel={x:0,y:0},lastTilt=0;
 const portraitQuery=matchMedia('(orientation: portrait)');
 function tilt(x,y){if(!area)return;x=Number(x);y=Number(y);if(!Number.isFinite(x)||!Number.isFinite(y))return;
  x=Math.abs(x)<.04?0:clamp(x,-1,1);y=Math.abs(y)<.06?0:clamp(y,-1,1);
  /* Con el celular en vertical, las fotos solo se mueven de lado a lado (no de arriba a abajo). */
  if(portraitQuery.matches)y=0;
  tiltAccel={x:x*GRAVITY,y:y*GRAVITY};if(!motion)return;lastTilt=performance.now();wake();
 }
 function syncMotion(){const enabled=latest.motion!==false&&cards.length>0&&!reduced.matches;if(motion===Boolean(enabled))return;motion=Boolean(enabled);if(!motion)tiltAccel={x:0,y:0};else wake();if(window.ArmatNative?.deskMotion)ArmatNative.deskMotion(motion);}
 async function requestMotion(){if(window.ArmatNative?.deskMotion)return true;try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')return await DeviceOrientationEvent.requestPermission()==='granted';return true;}catch{return false;}}
 window.addEventListener('deviceorientation',e=>{if(!window.ArmatNative?.deskMotion&&e.gamma!==null&&e.beta!==null)tilt(e.gamma/30,(e.beta-70)/75);});reduced.addEventListener('change',syncMotion);document.addEventListener('visibilitychange',()=>{if(document.hidden)remember();});window.addEventListener('pagehide',remember);
 function dismiss(){viewer.hidden=true;image.removeAttribute('src');caption.textContent='';focus?.focus();}
 close.onclick=dismiss;viewer.onclick=e=>{if(e.target===viewer)dismiss();};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!viewer.hidden){e.stopImmediatePropagation();dismiss();}},true);
 function showPhoto(src,button,phrase=''){focus=button;image.src=src;caption.textContent=phrase;viewer.hidden=false;close.focus();}
 function render(info=latest){clearTimeout(saveTimer);latest=info;desk.replaceChildren();cards=[];positions={};velocities={};targets={};area=null;
  const photos=(info.photos||[]).map((item,i)=>typeof item==='string'?{id:String(i),src:item,caption:''}:item);
  if(photos.length){const tools=document.createElement('div');tools.className='desk-tools';const label=document.createElement('span');label.textContent='Tus recuerdos';const tidy=document.createElement('button');tidy.type='button';tidy.id='deskArrange';tidy.textContent='Ordenar fotos';tidy.onclick=arrange;tools.append(label,tidy);desk.append(tools);area=document.createElement('div');area.className='desk-photo-area';desk.append(area);
   photos.forEach((photo,i)=>{const card=document.createElement('button');card.type='button';card.className='memory-photo';card.dataset.photo=photo.id;card.style.zIndex=String(++zTop);card.setAttribute('aria-label','Ampliar foto '+(i+1));const img=document.createElement('img');img.src=photo.src;img.alt='Recuerdo '+(i+1);const phrase=document.createElement('span');phrase.className='memory-caption';phrase.textContent=photo.caption||'Un recuerdo para sonreír';card.append(img,phrase);area.append(card);cards.push(card);
    const saved=info.positions?.[photo.id];positions[photo.id]=saved&&[saved.x,saved.y,saved.angle].every(Number.isFinite)?{x:clamp(saved.x,-1,1),y:clamp(saved.y,-1,1),angle:clamp(saved.angle,-28,28)}:null;velocities[photo.id]={x:0,y:0};
    let drag=null,moved=false,last=null;
    card.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,start:positions[photo.id]&&{...positions[photo.id]}};moved=false;dragId=photo.id;delete targets[photo.id];velocities[photo.id]={x:0,y:0};last={x:e.clientX,y:e.clientY,t:performance.now()};bring(card);card.setPointerCapture(e.pointerId);};
    card.onpointermove=e=>{if(!drag?.start)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>6)moved=true;if(!moved)return;const l=limits(card);
     positions[photo.id]={...drag.start,x:clamp(drag.start.x+dx/l.x,-1,1),y:clamp(drag.start.y+dy/l.y,-1,1)};paint(card);
     const now=performance.now(),dt=Math.max(.001,(now-last.t)/1000);velocities[photo.id]={x:(e.clientX-last.x)/dt*2.2,y:(e.clientY-last.y)/dt*2.2};last={x:e.clientX,y:e.clientY,t:now};
    };
    card.onpointerup=()=>{if(moved){changed();wake();}drag=null;dragId=null;};card.onpointercancel=()=>{drag=null;dragId=null;};
    card.onclick=()=>{if(moved){moved=false;return;}showPhoto(photo.src,card,photo.caption);};
   });
  }
  const d=info.dedication||{};if(info.show!==false&&d.message){const letter=document.createElement('article');letter.className='desk-letter';const title=document.createElement('strong');title.textContent=d.name?'Para ti, '+d.name:'Para ti';const text=document.createElement('p');text.textContent=d.message;const signature=document.createElement('footer');signature.textContent=info.sender?'Con cariño, '+info.sender:'Con cariño';const hide=document.createElement('button');hide.type='button';hide.className='desk-hide';hide.textContent='×';hide.setAttribute('aria-label','Quitar dedicatoria de la mesa');hide.onclick=()=>window.JacobGift?.setDeskDedication(false);letter.append(title,text,signature,hide);desk.append(letter);}
  desk.hidden=!desk.children.length;
  /* Las fotos nuevas (sin posición guardada) siempre caen/se deslizan a su sitio con física real.
     Las que ya tenías colocadas a mano se respetan (no se "reordenan" solas en cada apertura),
     pero el motor de física arranca igual (ver syncMotion más abajo), así que responden al
     inclinar el celular y al arrastrarlas desde el primer instante. */
  if(cards.length){if(cards.some(c=>!positions[c.dataset.photo]))arrange();else cards.forEach(paint);}
  syncMotion();
 }
 window.addEventListener('resize',()=>{if(area)cards.forEach(paint);});
 window.JacobDesk={render,showPhoto,tilt,requestMotion,arrange,flush:remember,refresh:()=>render(),closePhoto:dismiss,isPhotoOpen:()=>!viewer.hidden};
})();
