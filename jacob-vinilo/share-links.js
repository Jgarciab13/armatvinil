import {purchaseRpc} from './commerce-api.js';
const SITE='https://jgarciab13.github.io/armatvinil/jacob-vinilo/';
export async function createDedicationLink(payload){
 if(!navigator.onLine)throw new Error('Conecta internet para crear tu enlace corto.');
 const device=window.JacobAccess?.get().device;if(!/^[a-f0-9]{32}$/.test(device||''))throw new Error('Vuelve a abrir la app para compartir.');
 const safe={d:payload.d,s:payload.s,g:{sender:payload.g?.sender||'',senderPhone:payload.g?.senderPhone||''},t:payload.t};
 const serialized=JSON.stringify(safe),key='jacobvinilo.last-short-link';let saved;try{saved=JSON.parse(localStorage.getItem(key)||'null');}catch{}
 if(saved?.payload===serialized)return saved.url;
 try{const slug=await purchaseRpc('jv_dedication_create',{p_device:device,p_payload:safe});if(!/^[A-Za-z0-9_-]{22}$/.test(slug))throw new Error();const url=SITE+'invitacion.html#s='+slug;localStorage.setItem(key,JSON.stringify({payload:serialized,url}));return url;}catch{throw new Error('No se pudo crear el enlace corto. Revisa internet y vuelve a compartir.');}
}
export async function readDedication(slug){return purchaseRpc('jv_dedication_read',{p_slug:slug});}
