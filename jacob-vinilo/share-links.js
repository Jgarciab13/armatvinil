import {purchaseRpc} from './commerce-api.js';
import {sealDedication,openDedication} from './dedication-media.js';
const SITE='https://jgarciab13.github.io/armatvinil/jacob-vinilo/';
export async function createDedicationLink(payload){
 if(!window.JacobAccess?.canDedicate())throw new Error("La dedicatoria recibida no permite enviar regalos.");
 if(!navigator.onLine)throw new Error('Conecta internet para enviar la canción y las fotos.');
 const device=window.JacobAccess?.get().device;if(!/^[a-f0-9]{32}$/.test(device||''))throw new Error('Vuelve a abrir la app para compartir.');
 const serialized=JSON.stringify(payload),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(serialized))),v=>v.toString(16).padStart(2,'0')).join('');
 const cache='jacobvinilo.last-media-link';let saved;try{saved=JSON.parse(localStorage.getItem(cache)||'null');}catch{}
 if(saved?.digest===digest)return saved.url;
 const {key,envelope}=await sealDedication(payload);
 try{const slug=await purchaseRpc('jv_dedication_create',{p_device:device,p_payload:envelope});if(!/^[A-Za-z0-9_-]{22}$/.test(slug))throw new Error();const url=SITE+'invitacion.html#s='+slug+'&k='+key;localStorage.setItem(cache,JSON.stringify({digest,url}));return url;}
 catch{throw new Error('No se pudo enviar la dedicatoria con sus fotos. Revisa internet y la actualización del servicio de dedicatorias.');}
}
export async function readDedication(slug,key=''){return openDedication(await purchaseRpc('jv_dedication_read',{p_slug:slug}),key);}
