const CACHE="jacob-vinilo-web-2.37-r1";
const SHELL=["dedication-media.js", "updates-ui.js", "gift-handoff.js", "gift-install.js", "countries.js", "share-links.js", "usage.js", "trial.js", "commerce-api.js", "checkout.js", "mini-player.css", "chat.html", "chat-portal.js", "chat.js", "chat.css", "chat-crypto.js", "cloud-config.js", "supabase-client.js", "manual.html", "./", "index.html", "appearance.css", "gift.css", "gift.js", "festive.css", "festive.js", "desk.css", "desk.js", "access.js", "distribution.js", "authorization-public.der", "invitation.css", "invitation.js", "invitacion.html", "mesa-calida.jpg", "madera-clasica.jpg", "web.css", "manifest.json", "icon-maskable.svg", "marca.jpg", "madera.jpg", "foto.jpg", "skin-radio.svg", "skin-mp3.svg", "skin-discman.svg", "skin-walkman.svg", "skin-r-accesorios-bg.png", "skin-r-accesorios-carbon.png", "skin-r-accesorios-badge.png", "skin-r-accesorios-logo.png", "skin-r-accesorios-preview.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("jacob-vinilo-web-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("message",event=>{if(event.data?.type==="SKIP_WAITING")self.skipWaiting();});
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=="GET"||url.origin!==self.location.origin)return;
 if(/[.](apk|zip)$/.test(url.pathname)||url.pathname.endsWith('/latest.json'))return;
 event.respondWith(fetch(event.request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}return response;}).catch(()=>caches.match(event.request).then(response=>response||(event.request.mode==="navigate"?caches.match("index.html"):Response.error()))));
});


