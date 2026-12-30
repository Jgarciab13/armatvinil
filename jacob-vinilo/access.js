/* El servicio nativo aplica esta política por su cuenta, aparte de esta presentación. La prueba
   gratuita de abajo rige la web/PWA; el APK nativo necesita su propio cambio (fuera de este repo web). */
(()=>{'use strict';
 const native=typeof window.ArmatNative!=='undefined',KEY='jacobvinilo.access.v1';
 let state,verifiedLicense=false;
 try{state=native?(ArmatNative.accessStatus?JSON.parse(ArmatNative.accessStatus()):{full:true}):JSON.parse(localStorage.getItem(KEY)||'null');}catch{}
 if(!state){state={device:crypto.randomUUID().replace(/-/g,''),legacy:Boolean(localStorage.getItem('armatvinil.state.v3')),giftId:''};localStorage.setItem(KEY,JSON.stringify(state));}
 function trialMinutes(){const v=Number(localStorage.getItem('jacobvinilo.trial-minutes'));return Number.isFinite(v)&&v>0?Math.min(v,10080):30;}
 function trialMsLeft(){if(native||state.legacy||state.cloudLicense||!state.trialStart)return 0;return Math.max(0,state.trialStart+trialMinutes()*60000-Date.now());}
 if(!native)state.licenseId=state.cloudLicense;
 function persist(){if(!native){const {full,...saved}=state;localStorage.setItem(KEY,JSON.stringify(saved));}}
 if(!native&&!state.trialStart&&!state.legacy&&!state.cloudLicense){state.trialStart=Date.now();persist();}
 function webPro(){return state.legacy===true||verifiedLicense||Boolean(state.cloudLicense&&state.cloudDevice===state.device);}
 if(!native){state.pro=webPro();state.full=state.pro||trialMsLeft()>0;}
 function refresh(){
  if(native&&ArmatNative.accessStatus){try{state=JSON.parse(ArmatNative.accessStatus());}catch{}}
  else if(!native){state.pro=webPro();state.full=state.pro||trialMsLeft()>0;}
  document.dispatchEvent(new Event('jacob-access-changed'));return state;
 }
 async function check(code){
  try{if(!/^JV1\.[A-Za-z0-9_-]{100,1800}$/.test(code))return false;
   const key=await crypto.subtle.importKey('spki',await(await fetch('authorization-public.der')).arrayBuffer(),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
   const signature=Uint8Array.from(atob(code.slice(4).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,signature,new TextEncoder().encode('Jacob_Vinilo/full/'+state.device));
  }catch{return false;}
 }
 const api=window.JacobAccess={
  refresh, canDedicate:()=>native?Boolean(state.owner||state.pro):webPro(), get:()=>({...state}),allows:track=>Boolean(native||state.full||track&&track.kind!=='local'&&track.id===state.giftId&&state.giftId),
  explain:()=>document.dispatchEvent(new Event('jacob-access-needed')),
  receive(id,website=''){if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))return;if(native&&ArmatNative.receiveGift)ArmatNative.receiveGift(id,website);state.giftId=id;state.onboarding=true;persist();refresh();},
  dismissOnboarding(){state.onboarding=false;if(native&&ArmatNative.dismissOnboarding)ArmatNative.dismissOnboarding();persist();refresh();},
  async activate(code){window.__activationError='';try{let valid;if(native){valid=Boolean(ArmatNative.activate?.(code.trim()));if(!valid)window.__activationError=ArmatNative.activationError?.()||'';}else if(/^JV2-/i.test(code.trim())){const result=await(await import('./commerce-api.js')).redeemPurchase(code,state.device);state.cloudLicense=result.license;state.licenseId=result.license;state.cloudDevice=state.device;state.cloudCode=code.trim().toUpperCase();valid=true;}else valid=await check(code.trim());if(valid){state.full=true;if(!native&&/^JV1\./.test(code.trim()))verifiedLicense=true;if(/^JV1\./.test(code.trim()))state.license=code.trim();persist();refresh();}return valid;}catch(error){window.__activationError=error.message;return false;}},
  whatsapp(){const p=window.JacobAppConfig?.priceText?.()||'S/ 30';return 'https://wa.me/51927518590?text='+encodeURIComponent('Hola, quiero Jacob_Vinilo completo por '+p+'. Yape al 927518590. Mi dispositivo es: '+(state.device||'web')+'.');},
  trialInfo(){const msLeft=trialMsLeft();return {inTrial:!native&&!state.legacy&&!state.cloudLicense&&Boolean(state.trialStart),msLeft,minutesLeft:Math.ceil(msLeft/60000),expired:!native&&!state.legacy&&!state.cloudLicense&&Boolean(state.trialStart)&&msLeft<=0};}
 };
 if(!native&&state.license)check(state.license).then(valid=>{verifiedLicense=valid;refresh();});
 if(!native)setInterval(refresh,20000);
 document.addEventListener('click',event=>{
  const share=event.target.closest('#dedicateSong,#shareLink,#shareWa,#shareCard,#giftExport');
  if(share&&!api.canDedicate()){event.preventDefault();event.stopImmediatePropagation();api.explain();return;}
  if(native||state.full)return;
  const restricted=event.target.closest('#localPick,#localQuick,#addBtn,#ytAdd,#ytPlaylist,#ytPlaylistRefresh,#shareLink,#shareWa,#shareCard,#giftExport,#addAlbum,#dedSave');
  if(restricted){event.preventDefault();event.stopImmediatePropagation();api.explain();}
 },true);
})();
