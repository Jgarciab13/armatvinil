(async()=>{'use strict';const $=id=>document.getElementById(id);let card,focus,slug,encoded,secret="";
 try{
  const reference=location.hash.match(/^#s=([A-Za-z0-9_-]{22})(?:&k=([A-Za-z0-9_-]{43}))?$/);slug=reference?.[1];secret=reference?.[2]||'';
  encoded=window.__invitationEncoded||location.hash.match(/^#c=([A-Za-z0-9_-]+)$/)?.[1];if(!slug&&(!encoded||encoded.length>12000000))throw 0;
  const data=slug?await(await import('./share-links.js')).readDedication(slug,secret):JSON.parse(decodeURIComponent(escape(atob(encoded.replace(/-/g,'+').replace(/_/g,'/')))));
  card=data.format==='jacob-vinilo-gift'?{d:[data.dedication.name,data.dedication.message,data.dedication.trackId],g:data.presentation,photos:data.photos}:data;
  if(!Array.isArray(card.d)||!card.d.every(v=>typeof v==='string')||!/^[A-Za-z0-9_-]{11}$/.test(card.d[2]||'')||card.d[0].length>200||card.d[1].length>5000)throw 0;
  $('recipient').textContent='Para ti, '+(card.d[0]||'alguien especial');$('letter').textContent=card.d[1];$('sender').textContent=card.g?.sender?'Con cariño, '+String(card.g.sender).slice(0,120):'Con cariño';$('songName').textContent=typeof card.s?.title==='string'?card.s.title.slice(0,300):'Una canción dedicada a ti';
  if(card.chat){$('dedicationChat').href='descargar.html';$('dedicationChat').textContent='Abrir el chat privado en Jacob_Vinilo';$('dedicationChat').hidden=false;}
  const hash=slug?'#s='+slug+(secret?'&k='+secret:''):'#c='+encoded;
  const handoff=await import('./gift-handoff.js');handoff.rememberGift(hash);
  const open=document.createElement('a');open.id='openGiftApp';open.className='purchase-link';open.textContent='Ya tengo la app · Abrir mi dedicatoria';open.href=handoff.appGiftLink(hash,new URL('descargar.html'+hash,location.href).href);$('playSong').after(open);
  if(!$('dedicationChat').hidden)$('dedicationChat').href=handoff.appGiftLink(hash,new URL('descargar.html'+hash,location.href).href);
  $('onlySong').hidden=false;$('songFallback').href='https://www.youtube.com/watch?v='+card.d[2];
  for(const src of (Array.isArray(card.photos)?card.photos:[]).slice(0,6)){
   if(typeof src!=='string'||src.length>1600000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src))continue;
   const button=document.createElement('button'),img=document.createElement('img');button.type='button';img.src=src;img.alt='Foto de recuerdo';const caption=document.createElement('small');caption.textContent=String(card.photoCaptions?.[$('photos').children.length]||'Un recuerdo para sonreír').slice(0,100);button.append(img,caption);button.setAttribute('aria-label','Ampliar foto de recuerdo');button.onclick=()=>{focus=button;$('invPhoto').querySelector('img').src=src;$('invPhoto').hidden=false;$('closePhoto').focus();};$('photos').append(button);
  }
 }catch{$('invalid').hidden=false;$('onlySong').hidden=true;}
 function close(){ $('invPhoto').hidden=true;$('invPhoto').querySelector('img').removeAttribute('src');focus?.focus();}
 $('closePhoto').onclick=close;$('invPhoto').onclick=e=>{if(e.target===$('invPhoto'))close();};document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
 /* Para escuchar sin cortes primero hay que instalar la app; "Instalar y escuchar" lleva a descargar.html.
    Antes de irse, deja en el portapapeles una referencia del regalo (el enlace corto si lo hay, o si no
    la invitación completa): si la app recién instalada la encuentra en su primer arranque, el que recibe
    el regalo escucha su canción sin tener que buscar nada.
    OJO: #playSong es un <a href="descargar.html">, así que el navegador ya empieza a navegar en cuanto se
    toca, en paralelo al "click". Antes esto corría la escritura del portapapeles contra esa navegación y
    muchas veces perdía la carrera (la app llegaba a instalarse con el portapapeles vacío, sin la canción).
    Por eso ahora se frena la navegación, se espera a que el portapapeles termine de escribirse, y recién
    ahí se continúa a descargar.html a mano. */
 $('playSong').addEventListener('click',event=>{
  event.preventDefault();
  $('playStatus').textContent='Instalando Jacob_Vinilo…';
  const go=()=>{location.href='descargar.html'+(slug?'#s='+slug+(secret?'&k='+secret:''):encoded?'#c='+encoded:'');};
  (async()=>{
   try{
    if(slug)await navigator.clipboard.writeText(secret?'JVGIFT3:'+slug+':'+secret:'JVGIFT1:'+slug);
    else if(encoded&&encoded.length<=10000)await navigator.clipboard.writeText('JVGIFT2:'+encoded);
   }catch{/* sin portapapeles (navegador sin permiso, http, etc.): se sigue igual a instalar */}
  })().finally(go);
 });
})();