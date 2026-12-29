export const BANNER_BUCKET='jacob-ad-banners';
const scripts=new Map(),MAX_BYTES=30*1024*1024,MAX_PIXELS=60000000;
function deadline(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));}
function loadScript(name){
 if(scripts.has(name))return scripts.get(name);
 const promise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL('./vendor/'+name,import.meta.url).href;script.onload=resolve;script.onerror=()=>{script.remove();scripts.delete(name);reject(new Error('No se pudo cargar el conversor. Revisa internet y vuelve a elegir la imagen.'));};document.head.append(script);});scripts.set(name,promise);return promise;
}
async function browserImage(blob){
 try{return await createImageBitmap(blob,{imageOrientation:'from-image'});}catch{}
 const url=URL.createObjectURL(blob),image=new Image();
 try{await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});return {width:image.naturalWidth,height:image.naturalHeight,source:image,close(){URL.revokeObjectURL(url);}};}
 catch(error){URL.revokeObjectURL(url);throw error;}
}
function checkSize(width,height){if(!width||!height||width*height>MAX_PIXELS)throw new Error('La imagen supera 60 megapíxeles. Elige una copia de menor tamaño.');}
async function decode(file){
 const header=new Uint8Array(await file.slice(0,64).arrayBuffer()),signature=String.fromCharCode(...header),name=(file.name||'').toLowerCase();
 const tiff=/\.(tif|tiff)$/.test(name)||/image\/(x-)?tiff/i.test(file.type)||((header[0]===73&&header[1]===73&&header[2]===42)||(header[0]===77&&header[1]===77&&header[3]===42));
 const heic=/\.(hei[cf]|heifs|heics)$/.test(name)||/image\/hei[cf]/i.test(file.type)||signature.includes('ftyp')&&/hei[cfxs]|mif1|msf1/.test(signature);
 if(tiff){
  await loadScript('pako-1.0.11.min.js');await loadScript('UTIF-3.1.0.js');
  const buffer=await file.arrayBuffer(),pages=window.UTIF.decode(buffer),page=pages.find(p=>p.t256?.[0]&&p.t257?.[0]);
  if(!page)throw new Error('El archivo TIFF no contiene una imagen legible.');checkSize(page.t256[0],page.t257[0]);window.UTIF.decodeImage(buffer,page);checkSize(page.width,page.height);
  const canvas=document.createElement('canvas');canvas.width=page.width;canvas.height=page.height;canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(window.UTIF.toRGBA8(page)),page.width,page.height),0,0);return canvas;
 }
 try{return await browserImage(/\.svg$/.test(name)?new Blob([file],{type:'image/svg+xml'}):file);}catch(error){if(!heic)throw new Error('No se pudo leer este archivo como imagen. Prueba con una copia JPG o PNG.');}
 const {heicTo}=await import('./vendor/heic-to-1.6.7-csp.js');
 try{const converted=await deadline(heicTo({blob:file,type:'image/jpeg',quality:.92}),45000,'La conversión tardó demasiado. Prueba con una foto de menor tamaño.');return await browserImage(Array.isArray(converted)?converted[0]:converted);}
 catch(error){throw new Error(error.message?.startsWith('La conversión')?error.message:'No se pudo convertir esta variante HEIC/HEIF. Prueba con una copia JPG o PNG.');}
}
export async function prepareBanner(file){
 if(!file||!file.size)throw new Error('Elige una imagen válida.');if(file.size>MAX_BYTES)throw new Error('La imagen debe pesar menos de 30 MB.');
 const image=await decode(file);
 try{
  checkSize(image.width,image.height);const scale=Math.min(1,2200/image.width,900/image.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const context=canvas.getContext('2d');context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image.source||image,0,0,canvas.width,canvas.height);
  for(const quality of [.9,.8,.7,.6]){const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));if(blob&&blob.size<=2*1024*1024)return blob;}
  throw new Error('No se pudo reducir la imagen. Elige una copia de menor tamaño.');
 }finally{image.close?.();}
}
export async function uploadBanner(client,blob){
 const {data:user,error:authError}=await deadline(client.auth.getUser(),15000,'No se pudo comprobar tu sesión. Vuelve a entrar.');
 if(authError||!user?.user?.id)throw new Error('Vuelve a entrar como administrador.');
 const name=user.user.id+'/'+crypto.randomUUID()+'.jpg';
 const {error}=await deadline(client.storage.from(BANNER_BUCKET).upload(name,blob,{contentType:'image/jpeg',cacheControl:'3600',upsert:false}),45000,'La subida tardó demasiado. Revisa internet y vuelve a guardar.');
 if(error){const status=Number(error.statusCode||error.status),message=error.message||'';
  if(status===404||/bucket.*not found/i.test(message))throw new Error('El almacenamiento de anuncios todavía no está habilitado. Actívalo antes de volver a guardar.');
  if(status===401||status===403||/policy|row.level|unauthorized/i.test(message))throw new Error('Tu sesión no tiene permiso para subir banners. Vuelve a entrar con tu cuenta administradora.');
  throw new Error('No se pudo subir el banner. Revisa internet y vuelve a guardar.');
 }
 const {data}=client.storage.from(BANNER_BUCKET).getPublicUrl(name);if(!data?.publicUrl?.startsWith('https://'))throw new Error('No se recibió una dirección válida para el banner.');return data.publicUrl;
}
