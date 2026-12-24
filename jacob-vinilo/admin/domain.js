export const SCHEMA=1;
const now=()=>new Date().toISOString();
const id=()=>crypto.randomUUID();
const fail=message=>{throw new Error(message);};
export function text(value,max=200){return String(value??'').trim().slice(0,max);}
export function phone(value){const result=String(value||'').replace(/[\s()+.-]/g,'');if(result&&!/^\d{7,15}$/.test(result))fail('Escribe un teléfono con código de país, por ejemplo +51927518590.');return result;}
export function deviceId(value){const result=String(value||'').trim().toLowerCase();if(!/^[a-f0-9]{32}$/.test(result))fail('El identificador del dispositivo debe tener 32 caracteres hexadecimales.');return result;}
export function amount(value){const raw=String(value).trim().replace(',','.');if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(raw))fail('Escribe un importe positivo con hasta dos decimales.');const [whole,cents='']=raw.split('.');const result=Number(whole)*100+Number(cents.padEnd(2,'0'));if(result<=0)fail('El importe debe ser mayor que cero.');return result;}
export function money(cents){return new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(cents/100);}
export function emptyState(appUrl){return {schema:SCHEMA,settings:{appUrl,defaultQuota:1},people:[],payments:[],devices:[],gifts:[],licenses:[],audit:[]};}
function find(state,table,key){const record=state[table].find(x=>x.id===key);if(!record)fail('El registro ya no está disponible.');return record;}
function log(state,action,entity){state.audit.unshift({id:id(),at:now(),action,entity});state.audit=state.audit.slice(0,2000);}
export function validateState(state){
 if(!state||state.schema!==SCHEMA||!state.settings)fail('La copia no pertenece a esta versión del administrador.');
 if(Object.keys(state).some(key=>!['schema','settings','people','payments','devices','gifts','licenses','audit'].includes(key)))fail('La copia contiene campos no compatibles.');
 appUrl(state.settings.appUrl);if(!Number.isInteger(state.settings.defaultQuota)||state.settings.defaultQuota<0||state.settings.defaultQuota>100)fail('La configuración del cupo no es compatible.');
 for(const name of ['people','payments','devices','gifts','licenses','audit'])if(!Array.isArray(state[name])||state[name].length>20000)fail('La copia contiene registros incompatibles.');
 const ids=new Set();for(const name of ['people','payments','devices','gifts','licenses','audit'])for(const row of state[name]){if(!row||typeof row.id!=='string'||row.id.length>100||ids.has(row.id))fail('La copia contiene identificadores repetidos.');if(Number.isNaN(new Date(name==='audit'?row.at:row.createdAt).valueOf()))fail('La copia contiene fechas no compatibles.');ids.add(row.id);}
 for(const p of state.people){if(!p.name||p.name.length>200||!['primary','secondary'].includes(p.role)||!['pending','active','suspended'].includes(p.status)||!Number.isInteger(p.quota)||p.quota<0||p.quota>100)fail('Hay un usuario no compatible.');if(p.role==='secondary'&&!state.people.some(parent=>parent.id===p.parentId&&parent.role==='primary'))fail('Hay un destinatario sin usuario primario.');}
 for(const p of state.payments){if(!state.people.some(person=>person.id===p.personId)||!Number.isInteger(p.cents)||p.cents<=0||!['pending','verified','rejected'].includes(p.status))fail('Hay un pago no compatible.');}
 for(const d of state.devices){deviceId(d.deviceId);if(!state.people.some(p=>p.id===d.personId))fail('Hay un dispositivo sin usuario.');}
 const hardware=new Set();for(const d of state.devices){if(hardware.has(d.deviceId))fail('Hay un dispositivo repetido.');hardware.add(d.deviceId);}
 for(const g of state.gifts)if(!/^[A-Za-z0-9_-]{11}$/.test(g.songId)||!state.people.some(p=>p.id===g.recipientId&&p.role==='secondary'&&p.parentId===g.primaryId)||!['draft','sent','cancelled'].includes(g.status)||typeof g.message!=='string'||g.message.length>5000||typeof g.sender!=='string'||g.sender.length>120||g.openAt&&Number.isNaN(new Date(g.openAt).valueOf()))fail('Hay un regalo no compatible.');
 for(const license of state.licenses)if(!state.devices.some(d=>d.id===license.deviceRecordId)||typeof license.code!=='string'||!/^JV1\.[A-Za-z0-9_-]{100,1800}$/.test(license.code))fail('Hay una autorización no compatible.');
 return state;
}
export function savePerson(state,input){
 const previous=input.id?find(state,'people',input.id):null;
 const role=input.role==='secondary'?'secondary':'primary';
 const name=text(input.name),contact=phone(input.phone),email=text(input.email,250);
 if(!name)fail('Escribe el nombre.');if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Revisa el correo electrónico.');
 let parentId=role==='secondary'?text(input.parentId):null;
 if(role==='secondary'){const parent=find(state,'people',parentId);if(parent.role!=='primary'||parent.status!=='active')fail('Elige un primario activo.');const used=state.people.filter(p=>p.id!==previous?.id&&p.parentId===parentId&&p.status!=='suspended').length;if(used>=parent.quota)fail('El primario ya utilizó sus regalos. Amplía primero su cupo.');}
 if(previous&&previous.role!==role&&(state.people.some(p=>p.parentId===previous.id)||state.gifts.some(g=>g.recipientId===previous.id)||state.devices.some(d=>d.personId===previous.id)))fail('Este usuario tiene registros asociados. Conserva su tipo o crea un registro nuevo.');
 const quota=role==='primary'?Number(input.quota??state.settings.defaultQuota):0;if(!Number.isInteger(quota)||quota<0||quota>100)fail('El cupo debe estar entre 0 y 100.');
 const used=previous?state.people.filter(p=>p.parentId===previous.id&&p.status!=='suspended').length:0;if(quota<used)fail('El cupo es menor que los regalos ya asignados.');
 const status=previous?.status||(role==='secondary'?'active':'pending');
 const row={id:previous?.id||id(),name,phone:contact,email,role,parentId,quota,status,notes:text(input.notes,2000),createdAt:previous?.createdAt||now(),updatedAt:now()};
 if(previous)Object.assign(previous,row);else state.people.push(row);log(state,previous?'Usuario actualizado':'Usuario registrado',name);return row;
}
export function authorizePerson(state,key,reason){const person=find(state,'people',key);reason=text(reason,500);if(reason.length<5)fail('Indica el motivo de la autorización manual.');person.status='active';person.authorization={method:'manual',reason,at:now()};log(state,'Autorización manual',person.name);}
export function suspendPerson(state,key){const person=find(state,'people',key);person.status='suspended';log(state,'Registro suspendido; códigos previos conservan su validez',person.name);}
export function addPayment(state,input){
 const person=find(state,'people',input.personId);if(person.role!=='primary')fail('Los pagos se registran a nombre de un primario.');
 const reference=text(input.reference,100);if(reference.length<4)fail('Escribe una referencia de operación de al menos cuatro caracteres.');
 if(state.payments.some(p=>p.reference.toLowerCase()===reference.toLowerCase()&&p.status!=='rejected'))fail('Ya existe un pago con esa referencia.');
 const row={id:id(),personId:person.id,cents:amount(input.amount),reference,method:'Yape',status:'pending',notes:text(input.notes,1000),createdAt:now()};state.payments.push(row);log(state,'Pago pendiente',person.name);return row;
}
export function reviewPayment(state,key,verified){const payment=find(state,'payments',key);if(payment.status!=='pending')fail('Este pago ya fue revisado.');payment.status=verified?'verified':'rejected';payment.reviewedAt=now();const person=find(state,'people',payment.personId);if(verified){person.status='active';person.authorization={method:'payment',paymentId:key,at:now()};}log(state,verified?'Pago verificado manualmente':'Pago rechazado',person.name);}
export function addDevice(state,input){const person=find(state,'people',input.personId),hardware=deviceId(input.deviceId);if(state.devices.some(d=>d.deviceId===hardware))fail('Ese dispositivo ya está registrado.');const row={id:id(),personId:person.id,deviceId:hardware,label:text(input.label,100)||'Teléfono',createdAt:now()};state.devices.push(row);log(state,'Dispositivo registrado',person.name);return row;}
export function canLicense(state,deviceKey){const record=find(state,'devices',deviceKey),person=find(state,'people',record.personId);if(person.role!=='primary'||person.status!=='active')fail('El dispositivo debe pertenecer a un primario activo. Verifica su pago o autorízalo manualmente.');return {device:record,person};}
export async function verifyCode(publicKey,hardware,code){try{deviceId(hardware);if(typeof code!=='string'||!/^JV1\.[A-Za-z0-9_-]{100,1800}$/.test(code))return false;const key=await crypto.subtle.importKey('spki',publicKey,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);const signature=Uint8Array.from(atob(code.slice(4).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,signature,new TextEncoder().encode('Jacob_Vinilo/full/'+hardware));}catch{return false;}}
export async function addLicense(state,deviceKey,code,publicKey){const {device,person}=canLicense(state,deviceKey);code=String(code||'').trim();if(!await verifyCode(publicKey,device.deviceId,code))fail('El código no corresponde a este dispositivo o no tiene la firma de Jacob_Vinilo.');if(state.licenses.some(l=>l.deviceRecordId===deviceKey))fail('Este dispositivo ya tiene un código guardado.');const row={id:id(),deviceRecordId:deviceKey,code,createdAt:now()};state.licenses.push(row);log(state,'Código de acceso completo guardado',person.name);return row;}
export function addGift(state,input){
 const recipient=find(state,'people',input.recipientId);if(recipient.role!=='secondary'||recipient.status!=='active')fail('Elige un destinatario secundario activo.');const primary=find(state,'people',recipient.parentId);if(primary.status!=='active')fail('El primario debe estar activo.');
 const songId=text(input.songId,100);const match=songId.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})(?:[?&#/]|$)/);const video=match?match[1]:songId;if(!/^[A-Za-z0-9_-]{11}$/.test(video))fail('Pega el enlace de una canción de YouTube o su identificador.');
 if(state.gifts.some(g=>g.recipientId===recipient.id&&g.status!=='cancelled'))fail('Este destinatario ya tiene un regalo. Cancélalo primero si deseas reemplazarlo.');
 const message=text(input.message,5000);if(!message)fail('Escribe la dedicatoria.');const sender=text(input.sender,120)||primary.name;
 let openAt='';if(input.schedule){openAt=text(input.openAt,32);if(!openAt||Number.isNaN(new Date(openAt).valueOf()))fail('Elige una fecha de apertura válida.');}
 const row={id:id(),recipientId:recipient.id,primaryId:primary.id,songId:video,message,sender,theme:input.theme==='classic'?'classic':'christmas',openAt,status:'draft',createdAt:now()};state.gifts.push(row);log(state,'Regalo preparado',recipient.name);return row;
}
export function setGiftStatus(state,key,status){const gift=find(state,'gifts',key);if(!['sent','cancelled'].includes(status)||gift.status==='cancelled')fail('No se puede cambiar ese regalo.');gift.status=status;log(state,status==='sent'?'Envío registrado manualmente':'Regalo cancelado en el registro',gift.id);}
export function appUrl(value){let url;try{url=new URL(value);}catch{fail('Escribe la dirección pública HTTPS del reproductor.');}if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)fail('La dirección debe ser HTTPS, sin parámetros ni credenciales.');return url.href.replace(/\/+$/,'')+'/';}
export function giftLink(state,key){const gift=find(state,'gifts',key);if(gift.status==='cancelled')fail('Este regalo está cancelado en el registro.');const recipient=find(state,'people',gift.recipientId),base=appUrl(state.settings.appUrl);const payload={d:[recipient.name,gift.message,gift.songId],k:[gift.songId],g:{theme:gift.theme,sender:gift.sender,scheduled:Boolean(gift.openAt),openAt:gift.openAt,effects:{snow:true,lights:true,bells:true}},w:base,invitationId:gift.id};const bytes=new TextEncoder().encode(JSON.stringify(payload));let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return base+'invitacion.html#c='+btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
export function csvRows(rows){const cell=value=>'"'+String(value??'').replace(/"/g,'""')+'"';return '\uFEFF'+rows.map(row=>row.map(value=>cell(/^[=+\-@\t\r]/.test(String(value??''))?"'"+value:value)).join(',')).join('\r\n');}
