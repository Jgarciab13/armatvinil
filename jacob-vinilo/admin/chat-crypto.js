export const encode64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)));
export const decode64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
export const newRoomKey=()=>encode64(crypto.getRandomValues(new Uint8Array(32)));
function aad(room,id,role){return new TextEncoder().encode('Jacob_Vinilo/chat/v1/'+room+'/'+id+'/'+role);}
async function key(value){const bytes=decode64(value);if(bytes.length!==32)throw new Error('La clave de chat no es válida.');return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);}
export async function sealMessage(rawKey,room,id,role,text){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(room,id,role)},await key(rawKey),new TextEncoder().encode(text));return {iv:encode64(iv),payload:encode64(data)};}
export async function openMessage(rawKey,room,message){const result=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(message.iv),additionalData:aad(room,message.message_id,message.sender)},await key(rawKey),decode64(message.payload));return new TextDecoder().decode(result);}
