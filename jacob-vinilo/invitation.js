(async()=>{'use strict';const $=id=>document.getElementById(id);let card,focus,slug;
 try{
  slug=location.hash.match(/^#s=([A-Za-z0-9_-]{22})$/)?.[1];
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
 /* Para escuchar sin cortes primero hay que instalar la app; "Instalar y escuchar" lleva a descargar.html.
    Antes de irse, deja en el portapapeles una referencia corta del regalo: si la app recién instalada la
    encuentra en su primer arranque, el que recibe el regalo escucha su canción sin tener que buscar nada. */
 $('playSong').addEventListener('click',async()=>{
  $('playStatus').textContent='Instalando Jacob_Vinilo…';
  if(slug)try{await navigator.clipboard.writeText('JVGIFT1:'+slug);}catch{}
 });
})();