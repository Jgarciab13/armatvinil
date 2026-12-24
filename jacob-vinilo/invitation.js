(()=>{'use strict';const $=id=>document.getElementById(id);let card,encoded,yt,focus;
 try{
  encoded=window.__invitationEncoded||location.hash.match(/^#c=([A-Za-z0-9_-]+)$/)?.[1];if(!encoded||encoded.length>12000000)throw 0;
  const data=JSON.parse(decodeURIComponent(escape(atob(encoded.replace(/-/g,'+').replace(/_/g,'/')))));
  card=data.format==='jacob-vinilo-gift'?{d:[data.dedication.name,data.dedication.message,data.dedication.trackId],g:data.presentation,photos:data.photos,chat:data.chat}:data;
  if(!Array.isArray(card.d)||!card.d.every(v=>typeof v==='string')||!/^[A-Za-z0-9_-]{11}$/.test(card.d[2]||'')||card.d[0].length>200||card.d[1].length>5000)throw 0;
  $('recipient').textContent='Para ti, '+(card.d[0]||'alguien especial');$('letter').textContent=card.d[1];$('sender').textContent=card.g?.sender?'Con cariño, '+card.g.sender:'Con cariño';
  $('onlySong').hidden=false;$('songFallback').href='https://www.youtube.com/watch?v='+card.d[2];
  const publicSite=window.__website||(location.protocol==='https:'?new URL('./',location.href).href:'');
  const compact={d:card.d,g:card.g,t:card.t||'vinyl',m:card.m||'classic',k:[card.d[2]],w:publicSite};
  if(card.chat){compact.chat=card.chat;const link=document.createElement('a');link.className='button';link.textContent='Abrir nuestro chat';link.href=publicSite+'chat.html#c='+btoa(unescape(encodeURIComponent(JSON.stringify(card.chat)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');$('onlySong').append(link);}
  const appPayload=btoa(unescape(encodeURIComponent(JSON.stringify(compact)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  $('openApp').href='jacobvinilo://invitation?c='+appPayload;
  for(const src of (Array.isArray(card.photos)?card.photos:[]).slice(0,6)){
   if(typeof src!=='string'||src.length>1600000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src))continue;
   const button=document.createElement('button'),img=document.createElement('img');button.type='button';img.src=src;img.alt='Foto de recuerdo';button.append(img);button.setAttribute('aria-label','Ampliar foto de recuerdo');button.onclick=()=>{focus=button;$('invPhoto').querySelector('img').src=src;$('invPhoto').hidden=false;$('closePhoto').focus();};$('photos').append(button);
  }
  const christmas=card.g?.theme==='christmas';document.body.classList.toggle('christmas',christmas);if(christmas){document.querySelector('.eyebrow').textContent='🎄 FELIZ NAVIDAD 🎄';const effects=JacobFestive.attach($('invitation'),{...card.g.effects,isMusicPlaying:()=>Boolean(yt&&yt.getPlayerState?.()===1)});effects.open();}
 }catch{$('invalid').hidden=false;$('onlySong').hidden=true;$('openApp').hidden=true;}
 const site=window.__website||((location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')?new URL('./',location.href).href:'');
 if(site)$('downloadApp').href=new URL('descargar.html',site).href;else{$('downloadApp').textContent='Pedir enlace de descarga';$('downloadApp').href='https://wa.me/51942149336?text='+encodeURIComponent('Hola, quiero el enlace para descargar Jacob_Vinilo.');}
 $('askAccess').href='https://wa.me/51942149336?text='+encodeURIComponent('Hola, quiero comprar o pedir autorización para añadir mis canciones a Jacob_Vinilo.');
 function close(){ $('invPhoto').hidden=true;$('invPhoto').querySelector('img').removeAttribute('src');focus?.focus();}
 $('closePhoto').onclick=close;$('invPhoto').onclick=e=>{if(e.target===$('invPhoto'))close();};document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
 $('playSong').onclick=()=>{
  if(!card)return;if(yt){yt.playVideo();return;}
  if(location.protocol==='file:'||location.protocol==='content:'){$('playStatus').textContent='Para escuchar dentro de esta pantalla abre la tarjeta desde la web pública. También puedes usar Abrir en la app o el enlace de esta canción en YouTube.';return;}
  $('playStatus').textContent='Cargando tu canción…';const host=document.createElement('div');host.id='singleVideo';$('video').append(host);
  const mount=()=>{if(yt)return;yt=new YT.Player('singleVideo',{host:'https://www.youtube-nocookie.com',videoId:card.d[2],playerVars:{autoplay:1,controls:1,rel:0,playsinline:1,origin:location.origin},events:{onReady:event=>{event.target.playVideo();$('playStatus').textContent='Tu canción está lista.';},onStateChange:event=>{if(event.data===0){$('playStatus').textContent='Puedes volver a escuchar tu canción.';$('playSong').textContent='Volver a reproducir';}},onError:()=>{$('playStatus').textContent='YouTube no permitió reproducir aquí. Abre esta canción con el enlace de abajo.';}}});};
  if(window.YT?.Player)mount();else{window.onYouTubeIframeAPIReady=mount;const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>{$('playStatus').textContent='No se pudo conectar. Revisa internet o usa el enlace de esta canción.';};document.head.append(script);}
 };
})();
