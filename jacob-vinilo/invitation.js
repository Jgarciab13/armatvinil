(async()=>{'use strict';const $=id=>document.getElementById(id);let card,yt,focus;
 try{
  const slug=location.hash.match(/^#s=([A-Za-z0-9_-]{22})$/)?.[1];
  const encoded=window.__invitationEncoded||location.hash.match(/^#c=([A-Za-z0-9_-]+)$/)?.[1];if(!slug&&(!encoded||encoded.length>12000000))throw 0;
  const data=slug?await(await import('./share-links.js')).readDedication(slug):JSON.parse(decodeURIComponent(escape(atob(encoded.replace(/-/g,'+').replace(/_/g,'/')))));
  card=data.format==='jacob-vinilo-gift'?{d:[data.dedication.name,data.dedication.message,data.dedication.trackId],g:data.presentation,photos:data.photos}:data;
  if(!Array.isArray(card.d)||!card.d.every(v=>typeof v==='string')||!/^[A-Za-z0-9_-]{11}$/.test(card.d[2]||'')||card.d[0].length>200||card.d[1].length>5000)throw 0;
  $('recipient').textContent='Para ti, '+(card.d[0]||'alguien especial');$('letter').textContent=card.d[1];$('sender').textContent=card.g?.sender?'Con cariño, '+String(card.g.sender).slice(0,120):'Con cariño';$('songName').textContent=typeof card.s?.title==='string'?card.s.title.slice(0,300):'Una canción dedicada a ti';
  if(card.g?.sender){$('dedicationChat').href='descargar.html';$('dedicationChat').textContent='Instala la app para escribirle en tu chat privado';$('dedicationChat').hidden=false;}
  $('onlySong').hidden=false;$('songFallback').href='https://www.youtube.com/watch?v='+card.d[2];
  for(const src of (Array.isArray(card.photos)?card.photos:[]).slice(0,6)){
   if(typeof src!=='string'||src.length>1600000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src))continue;
   const button=document.createElement('button'),img=document.createElement('img');button.type='button';img.src=src;img.alt='Foto de recuerdo';button.append(img);button.setAttribute('aria-label','Ampliar foto de recuerdo');button.onclick=()=>{focus=button;$('invPhoto').querySelector('img').src=src;$('invPhoto').hidden=false;$('closePhoto').focus();};$('photos').append(button);
  }
 }catch{$('invalid').hidden=false;$('onlySong').hidden=true;}
 function close(){ $('invPhoto').hidden=true;$('invPhoto').querySelector('img').removeAttribute('src');focus?.focus();}
 $('closePhoto').onclick=close;$('invPhoto').onclick=e=>{if(e.target===$('invPhoto'))close();};document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
 function status(value){document.body.classList.toggle('playing',value===1);$('playSong').textContent=value===1?'Pausar':'Reproducir';$('playStatus').textContent=value===1?'Sonando tu dedicatoria':value===3?'Cargando tu canción…':'Una canción elegida especialmente para ti.';}
 $('playSong').onclick=()=>{
  if(!card)return;if(yt){if(yt.getPlayerState?.()===1)yt.pauseVideo();else yt.playVideo();return;}
  if(location.protocol==='file:'||location.protocol==='content:'){$('playStatus').textContent='Abre el enlace de la miniweb para escuchar aquí, o usa el enlace de esta canción en YouTube.';return;}
  $('playStatus').textContent='Cargando tu canción…';const host=document.createElement('div');host.id='singleVideo';$('video').append(host);
  const mount=()=>{if(yt)return;yt=new YT.Player('singleVideo',{host:'https://www.youtube-nocookie.com',videoId:card.d[2],playerVars:{autoplay:1,controls:1,rel:0,playsinline:1,origin:location.origin},events:{onReady:event=>event.target.playVideo(),onStateChange:event=>status(event.data),onError:()=>{status(2);$('playStatus').textContent='YouTube no permitió reproducir aquí. Usa el enlace de esta canción.';}}});};
  if(window.YT?.Player)mount();else{window.onYouTubeIframeAPIReady=mount;const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>{$('playStatus').textContent='No se pudo conectar. Revisa internet o usa el enlace de esta canción.';};document.head.append(script);}
 };
})();