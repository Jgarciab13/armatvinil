(()=>{'use strict';
 const native=typeof window.ArmatNative!=='undefined',section=document.createElement('section');section.id='songVideoSection';section.className='song-video-section';
 const style=document.createElement('style');style.textContent='.song-video-section{width:min(900px,94%);margin:24px auto;padding:16px;box-sizing:border-box;border:1px solid #9f875a;border-radius:14px;background:#1b2028;color:#fff3d9}.song-video-section h2{font:22px Georgia,serif;margin:0 0 12px}.song-video-section p{font:16px/1.5 system-ui;color:#eee0c4}.song-video-section button{padding:12px 18px;font:600 16px system-ui;background:#f7dfaa;color:#251c10;border:1px solid #ab8144;border-radius:8px}.video-anchor{width:100%;aspect-ratio:16/9;background:#050506;margin:12px 0;border-radius:9px;overflow:hidden}.song-video-section .monitor{display:block;width:100%}.song-video-section .monitor.is-empty{display:none}';document.head.append(style);
 section.innerHTML='<h2>Video de la canción</h2>';
 document.querySelector('main.stage').after(section);
 if(!native){const monitor=document.getElementById('monitor');section.append(monitor);return;}
 const button=document.createElement('button'),anchor=document.createElement('div'),status=document.createElement('p');button.type='button';button.id='videoToggle';anchor.className='video-anchor';anchor.id='videoAnchor';status.id='songVideoStatus';status.setAttribute('role','status');
 let enabled=localStorage.getItem('jacobvinilo.video')!=='off',retry=false,error=false;button.textContent=enabled?'Ocultar video':'Mostrar video';status.textContent='El video se muestra sin sonido. El audio sigue al bloquear el teléfono.';section.append(button,anchor,status);anchor.hidden=!enabled;
 window.JacobVideo={status(value){status.textContent=value.text||'';error=Boolean(value.error);button.textContent=error?'Reintentar video':enabled?'Ocultar video':'Mostrar video';}};
 function sync(){
  try{
   const state=JSON.parse(ArmatNative.status()),r=anchor.getBoundingClientRect(),ad=document.getElementById('adBanner'),notice=document.getElementById('upd');
   const top=notice?.classList.contains('on')?notice.getBoundingClientRect().bottom+5:0,bottom=ad?.classList.contains('show')?ad.getBoundingClientRect().top:innerHeight;
   const visible=enabled&&!document.hidden&&!document.querySelector('dialog[open]')&&!document.getElementById('drawer')?.classList.contains('open')&&r.bottom>top&&r.top<bottom&&!state.loading&&Number(state.duration)>0;
   ArmatNative.videoPreview?.(JSON.stringify({visible,id:state.id||'',position:Math.round((Number(state.position)||0)*1000),playing:Boolean(state.playing),viewport:innerWidth,left:r.left,top:r.top,width:r.width,height:r.height,clipTop:Math.max(0,top-r.top),clipBottom:Math.min(r.height,bottom-r.top),retry}));retry=false;
  }catch{}
 }
 button.onclick=()=>{if(error){retry=true;error=false;enabled=true;}else enabled=!enabled;localStorage.setItem('jacobvinilo.video',enabled?'on':'off');anchor.hidden=!enabled;button.textContent=enabled?'Ocultar video':'Mostrar video';sync();};
 let lastScroll=0;window.addEventListener('scroll',()=>{const now=performance.now();if(now-lastScroll>120){lastScroll=now;sync();}},{passive:true});window.addEventListener('resize',sync);document.addEventListener('visibilitychange',sync);setInterval(sync,750);sync();
})();
