(async () => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ua = navigator.userAgent || '';
  const detectedIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let card, focus, slug, encoded, secret = '', hash = '', handoffMod = null;
  let chosenPlatform = detectedIOS ? 'iphone' : 'android';

  try {
    const reference = location.hash.match(/^#s=([A-Za-z0-9_-]{22})(?:&k=([A-Za-z0-9_-]{43}))?$/);
    slug = reference?.[1];
    secret = reference?.[2] || '';
    encoded = window.__invitationEncoded || location.hash.match(/^#c=([A-Za-z0-9_-]+)$/)?.[1];
    if (!slug && (!encoded || encoded.length > 12000000)) throw 0;
    const data = slug
      ? await (await import('./share-links.js')).readDedication(slug, secret)
      : JSON.parse(decodeURIComponent(escape(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')))));
    card = data.format === 'jacob-vinilo-gift'
      ? { d: [data.dedication.name, data.dedication.message, data.dedication.trackId], g: data.presentation, photos: data.photos }
      : data;
    if (!Array.isArray(card.d) || !card.d.every((v) => typeof v === 'string') || !/^[A-Za-z0-9_-]{11}$/.test(card.d[2] || '') || card.d[0].length > 200 || card.d[1].length > 5000) throw 0;

    $('recipient').textContent = 'Para ti, ' + (card.d[0] || 'alguien especial');
    $('letter').textContent = card.d[1];
    $('sender').textContent = card.g?.sender ? 'Con cariño, ' + String(card.g.sender).slice(0, 120) : 'Con cariño';
    $('songName').textContent = typeof card.s?.title === 'string' ? card.s.title.slice(0, 300) : 'Una canción dedicada a ti';
    if (card.chat) {
      $('dedicationChat').href = 'descargar.html';
      $('dedicationChat').textContent = 'Abrir el chat privado en Jacob_Vinilo';
      $('dedicationChat').hidden = false;
    }

    hash = slug ? '#s=' + slug + (secret ? '&k=' + secret : '') : '#c=' + encoded;
    handoffMod = await import('./gift-handoff.js');
    handoffMod.rememberGift(hash);

    const open = document.createElement('a');
    open.id = 'openGiftApp';
    open.className = 'purchase-link';
    $('playSong').after(open);

    const applyPlatformUI = (platform) => {
      chosenPlatform = platform === 'iphone' ? 'iphone' : 'android';
      const iosOn = chosenPlatform === 'iphone';
      const bAnd = $('invPickAndroid');
      const bIos = $('invPickIphone');
      if (bAnd) { bAnd.classList.toggle('active', !iosOn); bAnd.setAttribute('aria-selected', String(!iosOn)); }
      if (bIos) { bIos.classList.toggle('active', iosOn); bIos.setAttribute('aria-selected', String(iosOn)); }
      const guide = $('miniGuide');
      if (iosOn) {
        if (guide) guide.textContent = 'En iPhone puedes abrir tu dedicatoria ahora mismo en la versión iPhone (sin App Store ni APK) y añadir Jacob_Vinilo a tu pantalla de inicio desde Safari.';
        $('playSong').textContent = 'Abrir mi dedicatoria en iPhone';
        $('playSong').href = 'index.html?platform=ios' + hash;
        open.textContent = 'Instalar Jacob_Vinilo en mi iPhone';
        open.href = 'iphone.html' + hash;
        $('playStatus').textContent = 'Toca arriba para abrir tu canción, carta y fotos directo en tu iPhone.';
        if (!$('dedicationChat').hidden) $('dedicationChat').href = 'index.html?platform=ios' + hash;
      } else {
        if (guide) guide.textContent = 'Para escucharla sin cortes instala Jacob_Vinilo: es gratis y segura. El plan gratis incluye publicidad de Jacob_Vinilo, 5 canciones al día y 3 usos del ecualizador. Después vuelve y pulsa «Ya tengo la app».';
        $('playSong').textContent = 'Instalar y escuchar en Android';
        $('playSong').href = 'descargar.html?platform=android' + hash;
        open.textContent = 'Ya tengo la app · Abrir mi dedicatoria';
        open.href = handoffMod.appGiftLink(hash, new URL('descargar.html?platform=android' + hash, location.href).href);
        $('playStatus').textContent = 'Toca para instalar el APK de Android y disfrutar tu dedicatoria.';
        if (!$('dedicationChat').hidden) $('dedicationChat').href = handoffMod.appGiftLink(hash, new URL('descargar.html?platform=android' + hash, location.href).href);
      }
    };

    $('invPickAndroid')?.addEventListener('click', () => applyPlatformUI('android'));
    $('invPickIphone')?.addEventListener('click', () => applyPlatformUI('iphone'));
    applyPlatformUI(chosenPlatform);

    $('onlySong').hidden = false;
    $('songFallback').href = 'https://www.youtube.com/watch?v=' + card.d[2];

    for (const src of (Array.isArray(card.photos) ? card.photos : []).slice(0, 6)) {
      if (typeof src !== 'string' || src.length > 1600000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src)) continue;
      const button = document.createElement('button'), img = document.createElement('img');
      button.type = 'button';
      img.src = src;
      img.alt = 'Foto de recuerdo';
      const caption = document.createElement('small');
      caption.textContent = String(card.photoCaptions?.[$('photos').children.length] || 'Un recuerdo para sonreír').slice(0, 100);
      button.append(img, caption);
      button.setAttribute('aria-label', 'Ampliar foto de recuerdo');
      button.onclick = () => {
        focus = button;
        $('invPhoto').querySelector('img').src = src;
        $('invPhoto').hidden = false;
        $('closePhoto').focus();
      };
      $('photos').append(button);
    }
  } catch {
    $('invalid').hidden = false;
    $('onlySong').hidden = true;
  }

  function close() {
    $('invPhoto').hidden = true;
    $('invPhoto').querySelector('img').removeAttribute('src');
    focus?.focus();
  }
  $('closePhoto').onclick = close;
  $('invPhoto').onclick = (e) => { if (e.target === $('invPhoto')) close(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  $('playSong').addEventListener('click', (event) => {
    event.preventDefault();
    if (chosenPlatform === 'iphone') {
      $('playStatus').textContent = 'Abriendo Jacob_Vinilo para iPhone…';
      location.href = 'index.html?platform=ios' + hash;
      return;
    }
    $('playStatus').textContent = 'Instalando Jacob_Vinilo para Android…';
    const go = () => {
      location.href = 'descargar.html?platform=android' + (slug ? '#s=' + slug + (secret ? '&k=' + secret : '') : encoded ? '#c=' + encoded : '');
    };
    (async () => {
      try {
        if (slug) await navigator.clipboard.writeText(secret ? 'JVGIFT3:' + slug + ':' + secret : 'JVGIFT1:' + slug);
        else if (encoded && encoded.length <= 10000) await navigator.clipboard.writeText('JVGIFT2:' + encoded);
      } catch {}
    })().finally(go);
  });
})();
