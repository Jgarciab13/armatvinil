export const BANNER_BUCKET='jacob-ad-banners';
export async function prepareBanner(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Elige una imagen JPG, PNG o WebP.');
 if(file.size>12*1024*1024)throw new Error('La imagen debe pesar menos de 12 MB.');
 const image=await createImageBitmap(file).catch(()=>{throw new Error('No se pudo leer esa imagen. Elige otra.');});
 try{
  if(!image.width||!image.height||image.width*image.height>60000000)throw new Error('La imagen es demasiado grande.');
  const scale=Math.min(1,2200/image.width,900/image.height),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const context=canvas.getContext('2d');context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
  if(!blob||blob.size>2*1024*1024)throw new Error('No se pudo reducir la imagen. Prueba con otra más pequeña.');
  return blob;
 }finally{image.close();}
}
export async function uploadBanner(client,blob){
 const {data:user,error:authError}=await client.auth.getUser();
 if(authError||!user?.user?.id)throw new Error('Vuelve a entrar como administrador.');
 const name=user.user.id+'/'+crypto.randomUUID()+'.jpg';
 const {error}=await client.storage.from(BANNER_BUCKET).upload(name,blob,{contentType:'image/jpeg',cacheControl:'3600',upsert:false});
 if(error){if(/bucket|policy|row.level|unauthorized/i.test(error.message||''))throw new Error('Falta habilitar la subida de banners en Supabase (10-banners.sql).');throw new Error('No se pudo subir el banner. Revisa internet y vuelve a guardar.');}
 const {data}=client.storage.from(BANNER_BUCKET).getPublicUrl(name);
 if(!data?.publicUrl?.startsWith('https://'))throw new Error('No se recibió una dirección válida para el banner.');
 return data.publicUrl;
}
