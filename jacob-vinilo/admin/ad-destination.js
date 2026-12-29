export function adDestination(value){
 const raw=String(value||'').trim();if(!raw)return '';
 if(raw.length>2000)throw new Error('El enlace es demasiado largo.');
 let url;
 try{
  if(/^whatsapp:\/\//i.test(raw)){
   const source=new URL(raw),phone=(source.searchParams.get('phone')||'').replace(/\D/g,'');
   if(!/^\d{8,15}$/.test(phone))throw new Error();url=new URL('https://wa.me/'+phone);
   const message=source.searchParams.get('text');if(message)url.searchParams.set('text',message);
  }else{url=new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw)?raw:'https://'+raw);}
  if(url.protocol!=='https:'||!url.hostname||url.username||url.password||url.href.length>2000)throw new Error();
  return url.href;
 }catch{throw new Error('Pega un enlace de WhatsApp (https://wa.me/…) o de una página HTTPS.');}
}
