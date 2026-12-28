const MAX_PHOTOS=6,MAX_PHOTO_BYTES=96*1024,MAX_BODY=1600000,AAD=new TextEncoder().encode('Jacob_Vinilo/dedication/v2');
function encode(bytes){let text='';for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(text).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function decode(value,max){if(typeof value!=='string'||value.length>max||!/^[A-Za-z0-9_-]+$/.test(value))throw new Error('La dedicatoria no es compatible.');const text=atob(value.replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(text,c=>c.charCodeAt(0));}
export async function sharePhoto(blob){
 const image=await createImageBitmap(blob);try{
  let width=image.width,height=image.height;
  for(let attempt=0;attempt<5;attempt++){
   const scale=Math.min(1,(760-attempt*110)/Math.max(width,height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   const result=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.78-attempt*.07));if(result&&result.size<=MAX_PHOTO_BYTES)return result;
  }
  throw new Error('Una foto no pudo prepararse. Prueba con una imagen más pequeña.');
 }finally{image.close();}
}
export function validateMedia(payload){
 if(!payload||typeof payload!=='object'||!Array.isArray(payload.d)||payload.d.length!==3||payload.d.some(v=>typeof v!=='string')||payload.d[0].length>200||payload.d[1].length>5000||!/^[A-Za-z0-9_-]{11}$/.test(payload.d[2]))throw new Error('La dedicatoria no es válida.');
 if(payload.photos!==undefined&&(!Array.isArray(payload.photos)||payload.photos.length>MAX_PHOTOS))throw new Error('El álbum no es compatible.');
 for(const photo of payload.photos||[])if(typeof photo!=='string'||photo.length>180000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo))throw new Error('Una foto de la dedicatoria no es compatible.');
 return payload;
}
export async function sealDedication(payload){
 validateMedia(payload);const bytes=new TextEncoder().encode(JSON.stringify(payload));if(bytes.length>1150000)throw new Error('La dedicatoria pesa demasiado. Prueba con menos fotos.');
 const secret=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt']);
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},key,bytes);
 return {key:encode(secret),envelope:{format:'jacob-dedication-encrypted-v2',iv:encode(iv),body:encode(new Uint8Array(body))}};
}
export async function openDedication(envelope,secret){
 if(envelope?.format!=='jacob-dedication-encrypted-v2')return validateMedia(envelope);
 if(!secret)throw new Error('Falta parte del enlace. Pide que te reenvíen la dedicatoria completa.');
 try{
  const raw=decode(secret,43),iv=decode(envelope.iv,16);if(raw.length!==32||iv.length!==12)throw 0;
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:AAD},key,decode(envelope.body,MAX_BODY));
  return validateMedia(JSON.parse(new TextDecoder().decode(clear)));
 }catch{throw new Error('No se pudo abrir la dedicatoria. Usa el enlace completo que te enviaron.');}
}
