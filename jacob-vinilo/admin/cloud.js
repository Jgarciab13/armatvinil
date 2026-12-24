import {createClient} from './vendor/supabase.js';
import {validateEnvelope} from './vault.js';
export function validateConnection(url,key){
 let parsed;try{parsed=new URL(url);}catch{throw new Error('Revisa la URL de Supabase.');}
 if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash||parsed.pathname!=='/')throw new Error('Usa la URL HTTPS del proyecto de Supabase, sin rutas ni credenciales.');
 key=String(key||'').trim();if(key.startsWith('sb_secret_'))throw new Error('Usa la clave publicable, nunca una clave secreta.');
 if(key.startsWith('eyJ')){try{const payload=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(payload.role!=='anon')throw new Error();}catch{throw new Error('La clave antigua debe ser anon. No se permite service_role.');}}
 else if(!/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key))throw new Error('Pega la clave publicable de Supabase.');
 return {url:parsed.origin,key};
}
export async function connectCloud(url,key,email,password){
 const values=validateConnection(url,key);
 const client=createClient(values.url,values.key,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
 try{
  const {error}=await client.auth.signInWithPassword({email,password});if(error)throw new Error('No se pudo iniciar sesión. Revisa tu correo y contraseña.');
  const permission=await client.rpc('jv_admin_is_authorized');if(permission.error||permission.data!==true)throw new Error('La cuenta no está autorizada como administrador. Completa supabase/02-administrador.sql.');
  return {
   async createChat(room){const {error}=await client.rpc('jv_chat_create',{p_id:room.id,p_title:room.title,p_sender_hash:room.senderHash,p_recipient_hash:room.recipientHash,p_sender_phone:room.senderPhone||'',p_recipient_phone:room.recipientPhone||''});if(error)throw new Error(error.code==='PGRST202'?'Instala supabase/03-chat.sql para habilitar el chat.':'No se pudo crear el chat: '+error.message);},
   async chatStatus(id,active=null){const {data,error}=await client.rpc('jv_chat_status',{p_room:id,p_active:active});if(error)throw new Error('No se pudo consultar el chat.');return data;},
   async configGet(key){const {data,error}=await client.rpc('jv_config_get',{p_key:key});if(error)return null;return data;},
   async configSet(key,value){const {error}=await client.rpc('jv_config_set',{p_key:key,p_value:String(value)});if(error)throw new Error(error.code==='PGRST202'?'Instala supabase/06-chat-mejoras.sql para administrar la configuración.':'No se pudo guardar la configuración: '+error.message);},
   async read(){const {data,error}=await client.from('jv_admin_vaults').select('envelope,revision,updated_at').eq('id','main').maybeSingle();if(error)throw new Error('No se pudo leer la bóveda. Revisa la conexión y la instalación de la base de datos.');return data?{...data,revision:Number(data.revision)}:null;},
   async save(envelope,revision){validateEnvelope(envelope);const {data,error}=await client.rpc('jv_admin_save_vault',{p_expected_revision:revision,p_envelope:envelope});if(error){if(error.code==='40001')throw new Error('Otro administrador guardó cambios. Esta acción no se guardó. Bloquea y vuelve a abrir para cargar la versión actual.');throw new Error('No se pudo guardar en la nube. Los cambios no se han confirmado.');}const row=Array.isArray(data)?data[0]:data;if(!row)throw new Error('El servidor no confirmó el guardado.');return {...row,revision:Number(row.revision)};},
   async close(){await client.auth.signOut({scope:'local'});}
  };
 }catch(error){await client.auth.signOut({scope:'local'});throw error;}
}
