import {adDestination} from './ad-destination.js?v=publicidad-235';
import {prepareBanner,uploadBanner} from './banner-upload.js?v=20261228-2';
import {generateAiSkinFromPhoto,uploadSkinAsset,buildSkinPreviewWidget} from './skin-studio.js?v=skins-242';
import {renderInsights,clearInsights} from './analytics.js';import {countryName} from './countries.js';
import {createClient} from './vendor/supabase.js';import {CONFIG} from './config.js';
const $=id=>document.getElementById(id),client=createClient(CONFIG.supabaseUrl,CONFIG.publishableKey,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});let rows=[],signedIn=false,busy=false,loading=false,saveAction=null,lastActivity=Date.now(),generation=0,appPrice={priceCents:3000,currencySymbol:'S/'},remoteSkins=[];
const text=(tag,value,className)=>{const e=document.createElement(tag);e.textContent=String(value??'');if(className)e.className=className;return e;},money=value=>new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(Number(value||0)/100),when=value=>value?new Date(value).toLocaleString('es-PE'):'—';
function notice(message){$('salesNotice').textContent=message;}
async function rpc(name,args={}){
  let data,error;
  try{({data,error}=await client.rpc(name,args));}
  catch(networkError){throw new Error('No se pudo conectar con el servidor. Revisa tu conexión a internet y vuelve a intentar: tus datos no se perdieron.');}
  if(error){if(error.code==='PGRST202')throw new Error('Falta instalar una migración de supabase/ en tu proyecto (función "'+name+'" no encontrada). Revisa cuál te falta en orden: 01, 02, 03, 04, 05, 06, 07, 08.');if(error.code==='23505')throw new Error('Esa referencia de Yape ya fue usada en otra compra aprobada.');throw new Error(error.message||'No se pudo conectar.');}
  return data;
}
async function refresh(){if(!signedIn||loading)return;loading=true;const request=generation;try{const data=await rpc('jv_purchases_admin');if(!signedIn||request!==generation)return;rows=data;if(!Array.isArray(rows))throw new Error('Respuesta no compatible');render();try{const stats=await rpc('jv_business_stats');if(!signedIn||request!==generation)return;renderInsights(stats);}catch{$('businessStatus').textContent='Para activar las estadísticas, instala supabase/05-mejoras.sql.';}try{const a=await rpc('jv_ad_admin');if(!signedIn||request!==generation)return;renderAd(a);}catch{$('adStatus').textContent='Instala supabase/09-publicidad.sql para activar la publicidad.';}try{const c=await rpc('jv_config_public');if(!signedIn||request!==generation)return;renderPrice(c);}catch{renderPrice(appPrice);$('priceStatus').textContent='Instala supabase/12-skins-y-precio.sql en Supabase para guardar cambios de precio en la nube.';}try{const sk=await rpc('jv_skins_admin');if(!signedIn||request!==generation)return;remoteSkins=Array.isArray(sk)?sk:[];renderSkins();}catch{remoteSkins=[];renderSkins('Instala supabase/12-skins-y-precio.sql en Supabase para publicar nuevas skins desde aquí.');}notice('Actualizado · '+new Date().toLocaleTimeString('es-PE'));}catch(error){if(signedIn&&request===generation)notice(error.message);}finally{loading=false;}}
function renderAd(a){if(a&&a.active&&a.imageUrl){$('adStatus').textContent='Activo · '+(a.caption||'sin texto')+(a.linkUrl?' · '+a.linkUrl:' · sin enlace');$('adPreviewImg').src=a.imageUrl;$('adPreviewImg').hidden=false;}else{$('adStatus').textContent=a&&a.imageUrl?'Guardado pero desactivado: no se muestra en la app.':'Todavía no hay un anuncio configurado.';$('adPreviewImg').hidden=true;}}
$('adOpen').onclick=async()=>{
 let current={active:false,imageUrl:'',linkUrl:'',caption:''};try{current=await rpc('jv_ad_admin');}catch(error){notice(error.message);}
 const upload=document.createElement('div'),label=text('label','Subir imagen desde mi dispositivo'),picker=document.createElement('input');
 picker.type='file';picker.accept='image/*,.heic,.heif,.tif,.tiff,.avif,.svg,.bmp,.ico';picker.id='adImageFile';label.htmlFor=picker.id;
 const hint=text('p','JPG, PNG, WebP, GIF, BMP, SVG, AVIF, HEIC/HEIF y TIFF. Se convierten automáticamente. Recomendado: 1200 × 240. Los archivos animados usan una imagen fija.','hint'),preview=document.createElement('img');
 preview.className='ad-upload-preview';preview.alt='Vista previa del banner elegido';preview.hidden=true;upload.append(label,picker,hint,preview);
 const urlField=field('O pega una URL de imagen HTTPS','imageUrl',current.imageUrl||'',{max:2000,optional:true}),urlInput=urlField.querySelector('input');
 let blob=null,processing=null,localUrl='',uploadedUrl='',selection=0,imageError='';
 picker.onchange=()=>{
  const file=picker.files?.[0];if(!file)return;const request=++selection;uploadedUrl='';blob=null;imageError='';preview.hidden=true;$('salesEditorError').textContent='';$('salesEditorSave').disabled=true;$('salesEditorSave').textContent='Convirtiendo imagen…';
  processing=prepareBanner(file).then(value=>{if(request!==selection)return;blob=value;urlInput.value='';if(localUrl)URL.revokeObjectURL(localUrl);localUrl=URL.createObjectURL(value);preview.src=localUrl;preview.hidden=false;}).catch(error=>{if(request!==selection)return;imageError=error.message;$('salesEditorError').textContent=imageError;picker.value='';}).finally(()=>{if(request===selection&&!busy){$('salesEditorSave').disabled=false;$('salesEditorSave').textContent='Guardar banner';}});
 };
 urlInput.addEventListener('input',()=>{selection++;processing=null;imageError='';blob=null;uploadedUrl='';picker.value='';preview.hidden=true;$('salesEditorSave').disabled=false;$('salesEditorSave').textContent='Guardar banner';});
 const destinationField=field('Al tocar la publicidad, abrir este enlace (WhatsApp o página web)','linkUrl',current.linkUrl||'',{max:2000,optional:true}),destinationInput=destinationField.querySelector('input');destinationInput.placeholder='https://wa.me/519… o https://tuweb.com';destinationInput.inputMode='url';destinationInput.autocapitalize='off';
 const destinationHelp=text('p','Pega el enlace completo. También puedes usar wa.me/… o www.tuweb.com. Déjalo vacío para mostrar el anuncio sin enlace.','hint');
 const activeLabel=text('label',''),activeCheck=document.createElement('input');activeCheck.type='checkbox';activeCheck.name='active';activeCheck.checked=current.imageUrl?Boolean(current.active):true;activeLabel.className='check-label';activeLabel.append(activeCheck,text('span','Mostrar este anuncio en la versión libre'));
 editor('Banner de publicidad',[text('p','Elige una imagen, revisa su vista previa y guarda. Solo tus administradores pueden subirla. Los usuarios gratuitos ven la cinta; Pro no ve publicidad.'),upload,urlField,destinationField,destinationHelp,field('Texto breve (opcional)','caption',current.caption||'',{max:300,optional:true}),activeLabel],async input=>{
  if(processing)await processing;
  if(imageError)throw new Error(imageError);
  let imageUrl=urlInput.value.trim();const linkUrl=adDestination(input.linkUrl);
  if(blob){$('salesEditorSave').textContent='Subiendo banner…';uploadedUrl=uploadedUrl||await uploadBanner(client,blob);imageUrl=uploadedUrl;urlInput.value=imageUrl;}
  if(input.active&&!imageUrl)throw new Error('Elige una imagen antes de activar la cinta.');
  if(imageUrl&&!/^https:\/\//.test(imageUrl))throw new Error('La imagen debe tener una dirección HTTPS.');
  const result=await rpc('jv_ad_set',{p_image_url:imageUrl,p_link_url:linkUrl,p_caption:input.caption.trim(),p_active:Boolean(input.active)});
  renderAd(result);notice('Banner guardado. Aparecerá al volver a la app o en un minuto.');
 },'Guardar banner');
 $('salesEditor').addEventListener('close',()=>{if(localUrl)URL.revokeObjectURL(localUrl);},{once:true});
};
function action(label,run,className){const b=text('button',label,className);b.type='button';b.onclick=()=>run();return b;}
function regenerateCode(row){editor('Generar nuevo código',[text('p','Esto crea un código único nuevo para '+row.buyer_name+' y desvincula el código y el teléfono anteriores: el código viejo deja de funcionar.'),text('p','Úsalo si cambió de teléfono o perdió acceso. No cobra ni registra un nuevo pago.','hint')],async()=>{await rpc('jv_purchase_regenerate_code',{p_id:row.id});await refresh();notice('Código nuevo generado para '+row.buyer_name+'.');},'Generar código nuevo');}
function deleteRow(row){editor('Eliminar registro',[text('p','Se eliminará para siempre el registro de '+row.buyer_name+' (+'+row.phone+'), su código y su historial de pago.'),text('p','Si ya instaló la app con este código, la app sigue funcionando sin conexión en su teléfono: esto no la bloquea a distancia.','hint')],async()=>{await rpc('jv_purchase_delete',{p_id:row.id});await refresh();notice('Registro de '+row.buyer_name+' eliminado.');},'Eliminar para siempre');}
function revokeSeed(row){editor('Quitar privilegio de semilla',[text('p',row.buyer_name+' deja de poder regalar la app gratis a otras personas desde ahora.'),text('p','Lo que ya instaló y regaló antes sigue funcionando igual: esto no revisa ni bloquea a distancia lo ya hecho, solo corta los regalos nuevos de esta persona.','hint')],async()=>{await rpc('jv_gift_seed_revoke',{p_id:row.id});await refresh();notice('Semilla retirada a '+row.buyer_name+'.');},'Quitar privilegio de semilla');}
function codeMessage(row){return 'Hola '+row.buyer_name+', tu Jacob_Vinilo está listo.\n\nCódigo único: '+row.activation_code+'\n\nInstala la app: '+CONFIG.appUrl+'descargar.html\n\nAbre la app y pega el código en el teléfono donde la usarás. Disfruta tus canciones y dedicatorias.';}
function render(){const approved=rows.filter(r=>r.status==='approved'),activated=approved.filter(r=>r.activation_device),metrics=[['Por verificar',rows.filter(r=>r.status==='review').length],['Accesos aprobados',approved.length],['Teléfonos activados',rows.filter(r=>r.activated_at).length],['Yape verificado',money(approved.filter(r=>r.approval_method==='yape').reduce((n,r)=>n+r.paid_cents,0))],['Semillas activas',activated.filter(r=>r.gift_seed).length],['Créditos de regalo sin usar',activated.reduce((n,r)=>n+(r.gift_seed?0:(r.gift_credits||0)),0)]];$('salesMetrics').replaceChildren(...metrics.map(([label,value])=>{const box=text('article','','metric');box.append(text('strong',value),text('span',label));return box;}));const query=$('salesSearch').value.trim().toLowerCase(),filter=$('salesFilter').value;const body=$('salesRows');body.replaceChildren();
 for(const row of rows.filter(r=>(!filter||r.status===filter)&&[r.buyer_name,r.phone,r.id].join(' ').toLowerCase().includes(query))){const tr=document.createElement('tr'),labels=['Cliente','Pedido / pago','Estado','Código único','Acciones'],cells=[];const buyer=text('div','');buyer.append(text('strong',row.buyer_name),text('small','+'+row.phone),text('small',countryName(row.country)+(row.region?' · '+row.region:'')));cells.push(buyer);const payment=text('div','');payment.append(text('strong',row.id.slice(0,8)),text('small',row.approval_method==='semilla'?'Semilla (regalo gratis del dueño)':row.approval_method==='courtesy'?'Cortesía del dueño':money(row.price_cents)),text('small',row.reference||'Sin aviso de pago'),text('small',when(row.created_at)));if(row.status==='approved'&&row.activation_device)payment.append(text('small',row.gift_seed?'Puede regalar gratis (semilla activa)':'Créditos para regalar: '+row.gift_credits,'sales-activation'));cells.push(payment);const status=text('div','');status.append(text('span',({awaiting_payment:'Esperando yapeo',review:'Por verificar',approved:'Aprobada',rejected:'Por corregir'})[row.status],'badge '+(row.status==='approved'?'active':row.status==='rejected'?'rejected':'pending')));if(row.activated_at)status.append(text('small','Activado · '+when(row.activated_at)));cells.push(status);const code=text('div','');code.append(text('code',row.activation_code||'Se genera al aprobar','sales-code'));if(row.activation_code)code.append(text('small',row.activation_device?'Vinculado a un teléfono':'Pendiente de activación','sales-activation'));cells.push(code);const buttons=text('div','','row-actions');if(row.status!=='approved'){buttons.append(action('Verificar Yape',()=>review(row,true)),action('Pedir corrección',()=>review(row,false)));const nudge=text('a','Escribir por WhatsApp');nudge.href='https://wa.me/'+row.phone+'?text='+encodeURIComponent('Hola '+row.buyer_name+', soy de Jacob_Vinilo. '+(row.status==='review'?'Estoy revisando tu pago, en un momento te confirmo tu código.':row.status==='rejected'?'Sobre tu pedido: '+(row.review_note||'necesitamos corregir un dato, ¿me ayudas?'):'¿Seguimos con tu Jacob_Vinilo? Cualquier duda, escríbeme por aquí.'));nudge.target='_blank';nudge.rel='noopener';buttons.append(nudge);}else{buttons.append(action('Copiar código',async()=>{try{await navigator.clipboard.writeText(row.activation_code);notice('Código copiado.');}catch{editor('Código de acceso',[field('Copia este código','code',row.activation_code,{readonly:true})],async()=>{},'Cerrar');}}));const wa=text('a','Enviar por WhatsApp');wa.href='https://wa.me/'+row.phone+'?text='+encodeURIComponent(codeMessage(row));wa.target='_blank';wa.rel='noopener';buttons.append(wa);buttons.append(action('Generar nuevo código',()=>regenerateCode(row)));if(row.gift_seed)buttons.append(action('Quitar privilegio de semilla',()=>revokeSeed(row),'danger'));}buttons.append(action('Eliminar',()=>deleteRow(row),'danger'));cells.push(buttons);cells.forEach((value,i)=>{const td=document.createElement('td');td.dataset.label=labels[i];td.append(value);tr.append(td);});body.append(tr);}
 if(!body.children.length){const tr=document.createElement('tr'),td=text('td','No hay compras con ese filtro.','empty');td.colSpan=5;tr.append(td);body.append(tr);}
}
function field(label,name,value='',opts={}){const div=document.createElement('div'),lab=text('label',label),input=document.createElement(opts.multiline?'textarea':'input');lab.htmlFor='sale-'+name;input.id='sale-'+name;input.name=name;input.value=value;input.required=!opts.readonly&&!opts.optional;input.readOnly=Boolean(opts.readonly);if(input.tagName==='INPUT')input.type=opts.type||'text';input.maxLength=opts.max||500;div.append(lab,input);return div;}
function editor(title,fields,save,label){$('salesEditorTitle').textContent=title;$('salesEditorFields').replaceChildren(...fields);$('salesEditorError').textContent='';$('salesEditorSave').textContent=label;saveAction=save;$('salesEditor').showModal();}
function review(row,approve){const fields=[text('p',row.buyer_name+' · +'+row.phone+' · pedido '+row.id.slice(0,8)),text('p',approve?'Abre tu Yape y comprueba el ingreso real de S/ 30. La captura adjunta es una ayuda; un aviso o una captura por sí solos no confirman el pago.':'Indica qué debe corregir el cliente.')];if(row.receipt_image){const img=document.createElement('img');img.src=row.receipt_image;img.alt='Captura de Yape del cliente';img.className='sales-receipt';fields.push(img);}else if(approve)fields.push(text('p','El cliente no adjuntó una captura.','hint'));if(approve){fields.push(field('Importe recibido en soles','amount','30.00'),field('Referencia que verificaste en tu Yape','reference',row.reference,{max:100}),text('p','El código único se genera incorporando esta referencia, así queda ligado a esta operación.','hint'));const label=text('label',''),check=document.createElement('input');check.type='checkbox';check.name='verified';check.id='sale-verified';check.required=true;label.className='check-label';label.append(check,text('span','Verifiqué el ingreso real en mi Yape.'));fields.push(label);}fields.push(field(approve?'Nota (opcional)':'Motivo para corregir','note','',{multiline:true}));if(approve)fields.at(-1).querySelector('textarea').required=false;editor(approve?'Aprobar Yape y generar código':'Revisar pago',fields,async input=>{let cents=0;if(approve){if(!input.verified)throw new Error('Confirma que revisaste el ingreso.');const raw=input.amount.replace(',','.');if(!/^\d+(\.\d{1,2})?$/.test(raw))throw new Error('Revisa el importe.');cents=Math.round(Number(raw)*100);}await rpc('jv_purchase_review',{p_id:row.id,p_approve:approve,p_amount_cents:cents,p_reference:input.reference||'',p_note:input.note||''});await refresh();},approve?'Aprobé el ingreso · generar código':'Enviar corrección');}
$('salesEditorForm').onsubmit=async event=>{event.preventDefault();if(busy)return;busy=true;$('salesEditorSave').disabled=true;const saveLabel=$('salesEditorSave').textContent;try{await saveAction(Object.fromEntries(new FormData(event.target)));$('salesEditor').close();}catch(error){$('salesEditorError').textContent=error.message;}finally{busy=false;$('salesEditorSave').disabled=false;$('salesEditorSave').textContent=saveLabel;}};for(const id of ['salesEditorClose','salesEditorCancel'])$(id).onclick=()=>{if(!busy)$('salesEditor').close();};$('salesEditor').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
$('courtesyOpen').onclick=()=>{const seedLabel=text('label',''),seedCheck=document.createElement('input');seedCheck.type='checkbox';seedCheck.name='seed';seedCheck.id='sale-seed';seedLabel.className='check-label';seedLabel.append(seedCheck,text('span','Marcar como semilla: además de usarla completa, esta persona podrá regalarla gratis a otras (puedes quitarle este privilegio después).'));editor('Acceso de cortesía',[text('p','Autoriza una instalación completa sin registrar un pago de Yape.'),field('Nombre','name','',{max:120}),field('WhatsApp con código de país','phone','',{type:'tel',max:18}),field('Motivo de la cortesía','reason','',{multiline:true}),seedLabel],async input=>{await rpc('jv_purchase_courtesy',{p_name:input.name.trim(),p_phone:input.phone.replace(/\D/g,''),p_reason:input.reason.trim(),p_seed:Boolean(input.seed)});await refresh();},'Crear código de cortesía');};
$('salesLogin').onsubmit=async event=>{event.preventDefault();$('salesLoginButton').disabled=true;$('salesLoginError').textContent='';try{const {error}=await client.auth.signInWithPassword({email:$('salesEmail').value.trim(),password:$('salesPassword').value});if(error)throw new Error('Revisa tu correo y contraseña de administrador.');if(await rpc('jv_admin_is_authorized')!==true)throw new Error('Esta cuenta no está autorizada.');signedIn=true;generation++;lastActivity=Date.now();localStorage.setItem('jacob-admin-email',$('salesEmail').value.trim());$('salesPassword').value='';$('salesGate').hidden=true;$('salesPanel').hidden=false;$('salesLogout').hidden=false;await refresh();}catch(error){await client.auth.signOut({scope:'local'});$('salesLoginError').textContent=error.message;}finally{$('salesLoginButton').disabled=false;}};
async function logout(){if(busy)return;generation++;signedIn=false;await client.auth.signOut({scope:'local'});signedIn=false;rows=[];clearInsights();$('salesRows').replaceChildren();$('salesMetrics').replaceChildren();$('salesEditor').close();$('salesEditorFields').replaceChildren();$('salesGate').hidden=false;$('salesPanel').hidden=true;$('salesLogout').hidden=true;notice('Sesión cerrada.');}
$('salesLogout').onclick=logout;$('salesRefresh').onclick=refresh;for(const id of ['salesSearch','salesFilter'])$(id).addEventListener(id==='salesSearch'?'input':'change',render);for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>lastActivity=Date.now(),{passive:true});setInterval(()=>{if(signedIn){if(Date.now()-lastActivity>15*60*1000)logout();else if(!document.hidden)refresh();}},15000);
function theme(){const dark=document.body.classList.contains('dark');$('salesTheme').textContent=dark?'Tema claro':'Tema oscuro';}if(localStorage.getItem('jacob-admin-theme')==='dark')document.body.classList.add('dark');theme();$('salesTheme').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('jacob-admin-theme',document.body.classList.contains('dark')?'dark':'light');theme();};$('salesEmail').value=localStorage.getItem('jacob-admin-email')||'';

$('financeOpen').onclick=()=>{const select=document.createElement('select');select.name='kind';select.setAttribute('aria-label','Tipo de movimiento');select.append(new Option('Gasto','expense'),new Option('Devolución','refund'));editor('Registrar movimiento real',[text('p','Registra un movimiento ya realizado. Esta acción no mueve dinero.'),select,field('Importe en soles','amount',''),field('Fecha','day',new Date().toISOString().slice(0,10),{type:'date'}),field('Descripción','note','',{multiline:true,max:300})],async input=>{const amount=input.amount.replace(',','.');if(!/^\d+(\.\d{1,2})?$/.test(amount)||Number(amount)<=0)throw new Error('Escribe un importe positivo.');await rpc('jv_finance_add',{p_id:crypto.randomUUID(),p_kind:input.kind,p_cents:Math.round(Number(amount)*100),p_day:input.day,p_note:input.note.trim()});await refresh();},'Guardar movimiento');};

function formatConfiguredPrice(c=appPrice){const amt=Number(c.priceCents||3000)/100;return `${c.currencySymbol||'S/'} ${Number.isInteger(amt)?amt:amt.toFixed(2)}`;}
function renderPrice(c){
  if(c&&Number.isFinite(Number(c.priceCents))&&Number(c.priceCents)>=100){
    appPrice={priceCents:Math.round(Number(c.priceCents)),currencySymbol:String(c.currencySymbol||'S/').slice(0,8)};
  }
  const label=formatConfiguredPrice(appPrice);
  if($('priceCurrentValue'))$('priceCurrentValue').textContent=label;
  if($('priceStatus'))$('priceStatus').textContent='Costo activo en todos los dispositivos: '+label;
  document.querySelectorAll('.sales-price').forEach(el=>{const sp=el.querySelector('span');el.firstChild.textContent=label+' ';if(sp)el.append(sp);});
}
$('priceOpen').onclick=()=>{
  const curAmount=(Number(appPrice.priceCents||3000)/100).toFixed(2);
  editor('Actualizar costo de Jacob_Vinilo Pro',[
    text('p','El nuevo precio se actualiza automáticamente en la app instalada, la web y la página de descarga.'),
    field('Símbolo de moneda','currency',appPrice.currencySymbol||'S/',{max:8}),
    field('Costo (ejemplo: 30 o 35.00)','amount',curAmount,{max:12})
  ],async input=>{
    const raw=String(input.amount||'').replace(',','.').trim();
    if(!/^\d+(\.\d{1,2})?$/.test(raw)||Number(raw)<1)throw new Error('Escribe un costo válido mayor o igual a 1.00.');
    const cents=Math.round(Number(raw)*100);
    const sym=(input.currency||'S/').trim()||'S/';
    const saved=await rpc('jv_config_set',{p_price_cents:cents,p_currency_symbol:sym});
    renderPrice(saved);
    notice('Costo actualizado a '+formatConfiguredPrice(saved)+' en todos los dispositivos.');
  },'Guardar costo');
};

const BUILTIN_SKINS=[
  {slug:'r-accesorios',name:'R Accesorios',badgeText:'Acero inoxidable · LED azul',bgVertical:'../skin-r-accesorios-plinth.jpg',bgHorizontal:'../skin-r-accesorios-plinth.jpg',bgWeb:'../skin-r-accesorios-bg.png',previewUrl:'../skin-r-accesorios-preview.png',palette:{bg:'#09121b',panel:'#142535',accent:'#38b6ff',accent2:'#cbd8e2',text:'#ffffff',buttonText:'#071421'},builtin:true},
  {slug:'gcr-corredores',name:'GCR Corredores de Seguros',badgeText:'Vertical · Horizontal · Web',bgVertical:'../skin-gcr-vertical.jpg',bgHorizontal:'../skin-gcr-horizontal.jpg',bgWeb:'../skin-gcr-web.jpg',previewUrl:'../skin-gcr-preview.png',palette:{bg:'#052447',panel:'#0c3563',accent:'#e6b635',accent2:'#57c7ff',text:'#ffffff',buttonText:'#051b36'},builtin:true}
];

function openSkinPreview(skin){
  const widget=buildSkinPreviewWidget(skin);
  editor('Vista previa · '+(skin.name||skin.slug),[
    text('p','Cambia entre Vertical, Horizontal y Web para ver exactamente cómo se verá en cada dispositivo.'),
    widget.element
  ],async()=>{},'Cerrar vista previa');
}

function renderSkins(statusMsg=''){
  const grid=$('skinsGrid');if(!grid)return;
  grid.replaceChildren();
  const all=[...BUILTIN_SKINS,...remoteSkins];
  $('skinsStatus').textContent=statusMsg||(`${all.length} skins disponibles (${remoteSkins.length} publicadas desde el administrador).`);
  for(const skin of all){
    const card=document.createElement('article');card.className='skin-card';
    const img=document.createElement('img');img.src=skin.previewUrl||skin.bgVertical||'../marca.jpg';img.alt=skin.name||skin.slug;
    const title=text('strong',skin.name||skin.slug);
    const meta=text('small',skin.builtin?'Incluida en la app · Vertical/Horizontal/Web':(skin.active?'Publicada en todos los dispositivos':'Guardada (oculta)'));
    const actions=document.createElement('div');actions.className='skin-card-actions';
    actions.append(action('Ver vista previa',()=>openSkinPreview(skin)));
    if(!skin.builtin){
      actions.append(action('Eliminar',()=>{
        editor('Eliminar skin',[text('p','Se quitará «'+(skin.name||skin.slug)+'» de todos los dispositivos.')],async()=>{
          await rpc('jv_skin_delete',{p_slug:skin.slug});
          await refresh();
          notice('Skin eliminada.');
        },'Eliminar skin');
      },'danger'));
    }
    card.append(img,title,meta,actions);
    grid.append(card);
  }
}

$('skinCreateOpen').onclick=()=>{
  const uploadWrap=document.createElement('div');
  const upLabel=text('label','1. Sube una foto de referencia (la IA generará Vertical, Horizontal y Web)');
  const picker=document.createElement('input');picker.type='file';picker.accept='image/*';picker.id='skinRefFile';upLabel.htmlFor=picker.id;
  const upHint=text('p','Sube el logo o diseño de referencia. Al instante la IA extrae colores, genera las 3 versiones (Vertical, Horizontal y Web) y te muestra cómo queda.','hint');
  uploadWrap.append(upLabel,picker,upHint);

  const nameField=field('2. Nombre de la skin','name','',{max:80});
  const badgeField=field('Subtítulo o lema (opcional)','badge','',{max:80,optional:true});
  const nameInput=nameField.querySelector('input'),badgeInput=badgeField.querySelector('input');

  const colorsRow=document.createElement('div');colorsRow.className='skin-colors-row';
  const makeColor=(lbl,val)=>{const w=document.createElement('label');w.className='skin-color-item';const inp=document.createElement('input');inp.type='color';inp.value=val;w.append(document.createTextNode(lbl),inp);return {w,inp};};
  const cBg=makeColor('Fondo', '#071d36'), cPanel=makeColor('Panel', '#0f3056'), cAcc=makeColor('Acento', '#e6b635');
  colorsRow.append(cBg.w,cPanel.w,cAcc.w);

  let generated=null,srcFile=null;
  const previewWidget=buildSkinPreviewWidget({name:'Nueva Skin IA',badgeText:'Vista previa en vivo',palette:{bg:cBg.inp.value,panel:cPanel.inp.value,accent:cAcc.inp.value,accent2:'#57c7ff',text:'#ffffff',buttonText:'#071421'}});

  function syncPreview(){
    const pal={...(generated?.palette||{}),bg:cBg.inp.value,panel:cPanel.inp.value,accent:cAcc.inp.value,buttonBg:cAcc.inp.value,text:'#ffffff'};
    previewWidget.update({
      name:nameInput.value.trim()||'Nueva Skin IA',
      badgeText:badgeInput.value.trim(),
      bgVertical:generated?.urls.vertical||'',
      bgHorizontal:generated?.urls.horizontal||'',
      bgWeb:generated?.urls.web||'',
      palette:pal,
    });
  }

  async function runAi(overridePal=null){
    if(!srcFile)return;
    $('salesEditorError').textContent='';
    $('salesEditorSave').disabled=true;$('salesEditorSave').textContent='IA generando Vertical, Horizontal y Web…';
    try{
      if(generated)Object.values(generated.urls).forEach(u=>URL.revokeObjectURL(u));
      generated=await generateAiSkinFromPhoto(srcFile,overridePal);
      cBg.inp.value=generated.palette.bg;cPanel.inp.value=generated.palette.panel;cAcc.inp.value=generated.palette.accent;
      if(!nameInput.value.trim())nameInput.value=srcFile.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').slice(0,60);
      syncPreview();
    }catch(err){$('salesEditorError').textContent=err.message;}
    finally{$('salesEditorSave').disabled=false;$('salesEditorSave').textContent='Publicar en todos los dispositivos';}
  }

  picker.onchange=()=>{const f=picker.files?.[0];if(!f)return;srcFile=f;runAi(null);};
  [nameInput,badgeInput].forEach(el=>el.addEventListener('input',syncPreview));
  [cBg.inp,cPanel.inp,cAcc.inp].forEach(el=>el.addEventListener('change',()=>{
    if(srcFile)runAi({...(generated?.palette||{}),bg:cBg.inp.value,panel:cPanel.inp.value,accent:cAcc.inp.value,accent2:generated?.palette?.accent2||'#57c7ff',text:'#ffffff',muted:'#dceaf7',buttonBg:cAcc.inp.value,buttonText:'#071421'});
    else syncPreview();
  }));

  const activeLabel=text('label',''),activeCheck=document.createElement('input');activeCheck.type='checkbox';activeCheck.name='active';activeCheck.checked=true;activeLabel.className='check-label';activeLabel.append(activeCheck,text('span','Activar y sincronizar inmediatamente en todos los teléfonos y web'));

  editor('Crear skin con IA (Vertical · Horizontal · Web)',[
    uploadWrap,nameField,badgeField,colorsRow,previewWidget.element,activeLabel
  ],async input=>{
    if(!generated)throw new Error('Primero sube una foto de referencia para que la IA genere la skin.');
    const name=input.name.trim();if(!name)throw new Error('Escribe un nombre para la skin.');
    const slug=name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,44)||('skin-'+Date.now().toString(36));
    $('salesEditorSave').textContent='Subiendo versión Vertical…';
    const bgV=await uploadSkinAsset(client,generated.blobs.vertical,'vertical');
    $('salesEditorSave').textContent='Subiendo versión Horizontal…';
    const bgH=await uploadSkinAsset(client,generated.blobs.horizontal,'horizontal');
    $('salesEditorSave').textContent='Subiendo versión Web…';
    const bgW=await uploadSkinAsset(client,generated.blobs.web,'web');
    $('salesEditorSave').textContent='Subiendo miniatura…';
    const prev=await uploadSkinAsset(client,generated.blobs.preview,'preview');
    $('salesEditorSave').textContent='Publicando en todos los dispositivos…';
    const pal={...generated.palette,bg:cBg.inp.value,panel:cPanel.inp.value,accent:cAcc.inp.value,buttonBg:cAcc.inp.value};
    await rpc('jv_skin_save',{
      p_slug:slug,p_name:name,p_badge_text:(input.badge||'').trim(),
      p_bg_vertical:bgV,p_bg_horizontal:bgH,p_bg_web:bgW,p_logo_url:'',p_preview_url:prev,
      p_palette:pal,p_active:Boolean(input.active)
    });
    await refresh();
    notice('Skin «'+name+'» publicada. Todos los dispositivos la recibirán automáticamente.');
  },'Publicar en todos los dispositivos');

  $('salesEditor').addEventListener('close',()=>{if(generated)Object.values(generated.urls).forEach(u=>URL.revokeObjectURL(u));},{once:true});
};


