import {giftHash,rememberGift,recalledGift,appGiftLink,giftToken} from './gift-handoff.js';
const hash=rememberGift(giftHash(location.hash))||recalledGift();
if(hash){
 const box=document.createElement('section');box.className='buy-card';box.id='resumeGift';
 const heading=document.createElement('h2');heading.textContent='Tu dedicatoria te espera';
 const guide=document.createElement('p');guide.textContent='1. Descarga e instala la app. 2. Vuelve a esta página. 3. Pulsa «Abrir mi dedicatoria». No necesitas comprar para usar el plan gratuito.';
 const open=document.createElement('a');open.className='purchase-link';open.id='openInstalledGift';open.textContent='Ya instalé · Abrir mi dedicatoria';open.href=appGiftLink(hash,new URL('descargar.html'+hash,location.href).href);
 const status=document.createElement('p');status.setAttribute('role','status');
 const copy=document.createElement('button');copy.type='button';copy.textContent='Copiar enlace para recuperarla';
 copy.onclick=async()=>{const url=new URL('invitacion.html'+hash,location.href).href;try{await navigator.clipboard.writeText(url);status.textContent='Enlace copiado. En la app: Ajustes → Más → Abrir una dedicatoria.';}catch{window.prompt('Copia este enlace y ábrelo desde la app:',url);}};
 box.append(heading,guide,open,copy,status);document.getElementById('apkLink').closest('.invite-actions').before(box);
 document.getElementById('apkLink').addEventListener('click',()=>{navigator.clipboard?.writeText(giftToken(hash)).catch(()=>{});});
}
