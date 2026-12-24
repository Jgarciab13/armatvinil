import {purchaseRpc,token,hash} from './commerce-api.js';
const $=id=>document.getElementById(id),KEY='jacobvinilo.purchase.v1',SITE='https://jgarciab13.github.io/armatvinil/jacob-vinilo/';let order=null,polling=false,timer;
try{order=JSON.parse(localStorage.getItem(KEY)||'null');}catch{}
function save(){localStorage.setItem(KEY,JSON.stringify(order));}
function device(){let id=localStorage.getItem('jacob-purchase-device');if(!/^[a-f0-9]{32}$/.test(id||'')){id=crypto.randomUUID().replace(/-/g,'');localStorage.setItem('jacob-purchase-device',id);}return id;}
function message(text){$('purchaseStatus').textContent=text;}
function whatsapp(){return 'https://wa.me/51942149336?text='+encodeURIComponent('Hola, quiero Jacob_Vinilo completo por S/ 30. '+(order?'Mi pedido es '+order.id.slice(0,8)+'. ':'')+'Pagaré por Yape al 942149336.');}
function paint(info){const approved=info.status==='approved';$('buyerForm').hidden=true;$('purchaseProgress').hidden=false;$('paymentForm').hidden=approved;$('purchaseInstall').hidden=!approved;$('purchaseCodeOpen').hidden=!approved;$('purchaseRefresh').hidden=false;$('purchaseWa').href=whatsapp();
 if(approved){order.code=info.code;save();message('Pago aprobado. Tu acceso completo está listo: instala la app y activa el código en tu teléfono.');$('purchaseCode').value=info.code||'';}
 else if(info.status==='review')message('Recibimos tu aviso. El vendedor revisará el ingreso en Yape. Cuando lo apruebe, aquí aparecerán la instalación y tu código único.');
 else if(info.status==='rejected')message('Revisa el pago con el vendedor: '+(info.note||'contacta por WhatsApp.'));
 else message('Yapea S/ 30 al 942149336. Después completa la referencia del pago para que el vendedor lo revise.');
}
async function refresh(){if(!order||polling)return;clearTimeout(timer);polling=true;try{paint(await purchaseRpc('jv_purchase_status',{p_id:order.id,p_token:order.token}));}catch(error){message(error.message);}finally{polling=false;if(!document.hidden)timer=setTimeout(refresh,10000);}}
$('buyOpen').onclick=()=>{$('purchasePanel').hidden=false;$('purchasePanel').scrollIntoView({behavior:'smooth',block:'start'});if(order)refresh();else $('buyerName').focus();};
$('buyerForm').onsubmit=async event=>{event.preventDefault();const button=$('purchaseCreate');button.disabled=true;message('Preparando tu compra…');try{const name=$('buyerName').value.trim(),phone=$('buyerPhone').value.replace(/\D/g,'');if(name.length<1||name.length>120||!/^\d{9,15}$/.test(phone))throw new Error('Completa tu nombre y WhatsApp con código de país.');const candidate={id:crypto.randomUUID(),token:token()};await purchaseRpc('jv_purchase_create',{p_id:candidate.id,p_secret_hash:await hash(candidate.token),p_device:device(),p_name:name,p_phone:phone});order=candidate;save();await refresh();}catch(error){message(error.message);}finally{button.disabled=false;}};
$('paymentForm').onsubmit=async event=>{event.preventDefault();if(!order)return;$('purchaseSubmit').disabled=true;try{const info=await purchaseRpc('jv_purchase_submit',{p_id:order.id,p_token:order.token,p_reference:$('purchaseReference').value.trim()});paint(info);}catch(error){message(error.message);}finally{$('purchaseSubmit').disabled=false;}};
$('purchaseRefresh').onclick=refresh;$('purchaseCodeOpen').onclick=()=>{$('purchaseCodeArea').hidden=false;};$('purchaseCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('purchaseCode').value);message('Código copiado. Pégalo al abrir la app en el teléfono donde la usarás.');}catch{$('purchaseCode').select();message('Selecciona y copia el código.');}};
$('purchaseWa').href=whatsapp();$('purchaseInstall').href=SITE+'descargar.html';
fetch(new URL('latest.json',location.href),{cache:'no-store'}).then(r=>r.json()).then(info=>{if(/^Jacob_Vinilo-\d+(?:\.\d+){1,2}\.apk$/.test(info.apk||''))$('purchaseInstall').href=new URL(info.apk,new URL('./',location.href)).href;}).catch(()=>{});
document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden&&order)refresh();});window.addEventListener('online',refresh);if(order){$('purchasePanel').hidden=false;refresh();}
