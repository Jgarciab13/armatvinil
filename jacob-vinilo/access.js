/* The native service enforces this policy independently of the presentation. */
(()=>{'use strict';
 const native=typeof window.ArmatNative!=='undefined',KEY='jacobvinilo.access.v1';
 let state;
 try{state=native?(ArmatNative.accessStatus?JSON.parse(ArmatNative.accessStatus()):{full:true}):JSON.parse(localStorage.getItem(KEY)||'null');}catch{}
 if(!state){state={device:crypto.randomUUID().replace(/-/g,''),legacy:Boolean(localStorage.getItem('armatvinil.state.v3')),giftId:''};localStorage.setItem(KEY,JSON.stringify(state));}
 if(!native)state.licenseId=state.cloudLicense;
 if(!native)state.full=state.legacy===true||Boolean(state.cloudLicense&&state.cloudDevice===state.device);
 function persist(){if(!native){const {full,...saved}=state;localStorage.setItem(KEY,JSON.stringify(saved));}}
 function refresh(){if(native&&ArmatNative.accessStatus)try{state=JSON.parse(ArmatNative.accessStatus());}catch{}document.dispatchEvent(new Event('jacob-access-changed'));return state;}
 async function check(code){
  try{if(!/^JV1\.[A-Za-z0-9_-]{100,1800}$/.test(code))return false;
   const key=await crypto.subtle.importKey('spki',await(await fetch('authorization-public.der')).arrayBuffer(),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
   const signature=Uint8Array.from(atob(code.slice(4).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,signature,new TextEncoder().encode('Jacob_Vinilo/full/'+state.device));
  }catch{return false;}
 }
 const api=window.JacobAccess={
  get:()=>({...state}),allows:track=>Boolean(state.full||track&&track.kind!=='local'&&track.id===state.giftId&&state.giftId),
  explain:()=>document.dispatchEvent(new Event('jacob-access-needed')),
  receive(id,website=''){if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))return;if(native&&ArmatNative.receiveGift)ArmatNative.receiveGift(id,website);state.giftId=id;persist();refresh();},
  async activate(code){window.__activationError='';try{let valid;if(native){valid=Boolean(ArmatNative.activate?.(code.trim()));if(!valid)window.__activationError=ArmatNative.activationError?.()||'';}else if(/^JV2-/i.test(code.trim())){const result=await(await import('./commerce-api.js')).redeemPurchase(code,state.device);state.cloudLicense=result.license;state.licenseId=result.license;state.cloudDevice=state.device;state.cloudCode=code.trim().toUpperCase();valid=true;}else valid=await check(code.trim());if(valid){state.full=true;if(/^JV1\./.test(code.trim()))state.license=code.trim();persist();refresh();}return valid;}catch(error){window.__activationError=error.message;return false;}},
  whatsapp(){return 'https://wa.me/51927518590?text='+encodeURIComponent('Hola, quiero Jacob_Vinilo completo por S/ 30. Yape al 927518590. Mi dispositivo es: '+(state.device||'web')+'.');}
 };
 if(!native&&state.license)check(state.license).then(valid=>{state.full=state.full||valid;refresh();});
 document.addEventListener('click',event=>{
  if(state.full)return;
  const restricted=event.target.closest('#localPick,#localQuick,#addBtn,#ytAdd,#ytPlaylist,#ytPlaylistRefresh,#shareLink,#shareWa,#shareCard,#giftExport,#addAlbum,#dedSave');
  if(restricted){event.preventDefault();event.stopImmediatePropagation();api.explain();}
 },true);
})();
