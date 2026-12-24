const ITERATIONS=600000,MAX=8*1024*1024;
const enc=new TextEncoder(),dec=new TextDecoder();
function b64(bytes){let str='';for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(str);}
function bytes(value){if(typeof value!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw new Error('La copia está dañada.');return Uint8Array.from(atob(value),c=>c.charCodeAt(0));}
async function derive(password,salt){const source=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},source,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
export function validateEnvelope(value){if(!value||value.format!=='jacob-admin-vault'||value.version!==1||value.cipher!=='AES-GCM-256'||value.kdf!=='PBKDF2-SHA256'||value.iterations!==ITERATIONS||JSON.stringify(value).length>MAX*1.5||bytes(value.salt).length!==16||bytes(value.iv).length!==12||bytes(value.data).length<16)throw new Error('No es una copia de seguridad compatible.');return value;}
export class VaultSession{
 constructor(){this.key=null;this.salt=null;}
 async create(password){if(typeof password!=='string'||password.length<12)throw new Error('Usa una contraseña de al menos 12 caracteres.');this.salt=crypto.getRandomValues(new Uint8Array(16));this.key=await derive(password,this.salt);return this;}
 async unlock(password,envelope){validateEnvelope(envelope);const salt=bytes(envelope.salt),key=await derive(password,salt);let value;try{const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(envelope.iv),additionalData:enc.encode('Jacob_Vinilo/admin/v1')},key,bytes(envelope.data));if(clear.byteLength>MAX)throw new Error();value=JSON.parse(dec.decode(clear));}catch{throw new Error('La contraseña no corresponde a esta bóveda o la copia está dañada.');}this.key=key;this.salt=salt;return value;}
 async seal(value){if(!this.key)throw new Error('La bóveda está bloqueada.');const clear=enc.encode(JSON.stringify(value));if(clear.length>MAX)throw new Error('La bóveda supera 8 MB. Exporta un respaldo y reduce el historial.');const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('Jacob_Vinilo/admin/v1')},this.key,clear);return {format:'jacob-admin-vault',version:1,cipher:'AES-GCM-256',kdf:'PBKDF2-SHA256',iterations:ITERATIONS,salt:b64(this.salt),iv:b64(iv),data:b64(new Uint8Array(data))};}
 lock(){this.key=null;this.salt=null;}
}
function db(){return new Promise((resolve,reject)=>{const request=indexedDB.open('jacob-vinilo-admin',1);request.onupgradeneeded=()=>request.result.createObjectStore('vaults');request.onerror=()=>reject(request.error);request.onsuccess=()=>resolve(request.result);});}
async function transact(mode,action){const database=await db();try{return await new Promise((resolve,reject)=>{const tx=database.transaction('vaults',mode);let result;try{action(tx.objectStore('vaults'),value=>result=value,tx);}catch(e){tx.abort();reject(e);return;}tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||new Error('Otro panel cambió los datos. Bloquea y vuelve a abrir la bóveda.'));});}finally{database.close();}}
export const localStore={
 async read(){return transact('readonly',(store,done)=>{const req=store.get('local');req.onsuccess=()=>done(req.result||null);});},
 async save(envelope,revision){validateEnvelope(envelope);return transact('readwrite',(store,done,tx)=>{const req=store.get('local');req.onsuccess=()=>{if((req.result?.revision||0)!==revision){tx.abort();return;}const row={envelope,revision:revision+1,updatedAt:new Date().toISOString()};store.put(row,'local');done(row);};});}
};
