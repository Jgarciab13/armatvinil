(()=>{'use strict';
 const native=typeof window.ArmatNative!=='undefined',bar=document.getElementById('upd');if(!bar)return;
 const spacing=()=>document.body.style.setProperty('--update-notice-space',bar.classList.contains('on')?(bar.offsetHeight+24)+'px':'0px');
 const style=document.createElement('style');style.textContent='body{padding-top:var(--update-notice-space,0px)}#upd span{flex:1}#upd button{flex:none}';document.head.append(style);
 new ResizeObserver(spacing).observe(bar);new MutationObserver(spacing).observe(bar,{attributes:true,attributeFilter:['class']});
 if(!native)return;
 let info={},dismissed='';
 const label=bar.querySelector('span'),button=document.getElementById('updBtn'),auto=document.getElementById('autoUpd');
 function act(){
  if(info.manual){const site=window.JacobDistribution?.website();if(site&&/^https:\/\//.test(site))window.open(site+'descargar.html','_blank','noopener');return;}
  if(info.ready){ArmatNative.installUpdate();return;}
  if(!info.busy)ArmatNative.checkUpdates(true);
 }
 window.JacobNativeUpdates={act};
 document.getElementById('updX').addEventListener('click',()=>{dismissed=info.version||'';bar.classList.remove('on');});
 function poll(){
  try{
   info=JSON.parse(ArmatNative.distributionStatus());
   document.getElementById('installNativeUpdate').hidden=!info.ready;
   document.getElementById('installUpd').hidden=!info.ready;
   document.getElementById('updStatus').hidden=false;
   if(info.message)document.getElementById('updStatus').textContent=info.message;
   if(info.available||info.ready){
    label.textContent=info.manual?'Nueva versión '+info.version+' · Revisa las opciones de instalación.':info.ready?'Hay una actualización · Versión '+info.version+' lista para instalar.':'Hay una actualización · Descargando versión '+info.version+'…';
    button.textContent=info.manual?'Ver opciones':info.ready?'Instalar':'Descargando…';button.disabled=Boolean(info.busy&&!info.ready&&!info.manual);
    if(dismissed!==info.version)bar.classList.add('on');
   }else bar.classList.remove('on');
  }catch{}
 }
 function check(){
  if(document.hidden||!auto?.checked||window.JacobGiftApp?.isMusicPlaying?.())return;
  ArmatNative.checkUpdates?.(false);
 }
 auto?.addEventListener('change',check);document.addEventListener('visibilitychange',()=>{if(!document.hidden){check();poll();}});
 document.getElementById('checkUpd').addEventListener('click',()=>{dismissed='';});
 setInterval(poll,1500);setInterval(check,30000);poll();check();
})();
