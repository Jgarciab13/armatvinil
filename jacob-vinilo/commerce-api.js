import {createClient} from './supabase-client.js';
import {CHAT_CLOUD} from './cloud-config.js';
const client=createClient(CHAT_CLOUD.url,CHAT_CLOUD.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
export async function purchaseRpc(name,args){const {data,error}=await client.rpc(name,args);if(error){const result=new Error(error.code==='PGRST202'?'La tienda se está preparando. Contacta al vendedor por WhatsApp.':error.message||'No se pudo conectar. Revisa internet.');result.code=error.code;throw result;}return data;}
export async function redeemPurchase(code,device){const value=await purchaseRpc('jv_purchase_redeem',{p_code:code.trim().toUpperCase(),p_device:device});if(!value?.ok||value.device!==device)throw new Error('No se pudo activar este teléfono.');return value;}
export async function assistantAsk(message,history){const {data,error}=await client.functions.invoke('jv-assistant',{body:{message,history}});if(error)throw new Error('No se pudo conectar con el asistente. Revisa tu internet.');if(data?.error)throw new Error(data.error);return {reply:data?.reply||'',actions:Array.isArray(data?.actions)?data.actions:[]};}
export const token=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
