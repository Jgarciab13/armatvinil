// An APK is shared by all users. The invitation is reopened explicitly after installation.
export function giftHash(hash){return /^#s=[A-Za-z0-9_-]{22}(?:&k=[A-Za-z0-9_-]{43})?$/.test(hash)||/^#c=[A-Za-z0-9_-]{1,80000}$/.test(hash)?hash:'';}
export function appGiftLink(hash,fallback,android=/Android/i.test(navigator.userAgent)){
 const safe=giftHash(hash);if(!safe)return '';
 const query=safe.slice(1);
 if(android)return 'intent://invitation?'+query+'#Intent;scheme=jacobvinilo;package=com.armatvinil.app;S.browser_fallback_url='+encodeURIComponent(fallback)+';end';
 return 'jacobvinilo://invitation?'+query;
}
export function giftToken(hash){const safe=giftHash(hash);if(!safe)return '';const m=/^#s=([A-Za-z0-9_-]{22})&k=([A-Za-z0-9_-]{43})$/.exec(safe);return m?'JVGIFT3:'+m[1]+':'+m[2]:(safe.startsWith('#s=')?'JVGIFT1:':'JVGIFT2:')+safe.slice(3);}
export function rememberGift(hash){const safe=giftHash(hash);if(safe)try{localStorage.setItem('jacobvinilo.pending-invitation',JSON.stringify({hash:safe,time:Date.now()}));}catch{}return safe;}
export function recalledGift(){try{const p=JSON.parse(localStorage.getItem('jacobvinilo.pending-invitation')||'null');return p&&Date.now()-p.time<2*86400000?giftHash(p.hash):'';}catch{return '';}}
