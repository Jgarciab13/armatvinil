import {giftHash,rememberGift,recalledGift,appGiftLink,giftToken} from './gift-handoff.js';

const hash = rememberGift(giftHash(location.hash)) || recalledGift();
if (hash) {
  const box = document.createElement('section');
  box.className = 'buy-card';
  box.id = 'resumeGift';

  const heading = document.createElement('h2');
  heading.textContent = 'Tu dedicatoria te espera';

  const guide = document.createElement('p');
  const open = document.createElement('a');
  open.className = 'purchase-link';
  open.id = 'openInstalledGift';

  const status = document.createElement('p');
  status.setAttribute('role', 'status');

  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Copiar enlace para recuperarla';
  copy.onclick = async () => {
    const isIos = window.JacobDownloadPlatform?.get?.() === 'iphone';
    const url = new URL((isIos ? 'index.html?platform=ios' : 'invitacion.html') + hash, location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = isIos
        ? 'Enlace copiado. Ábrelo en Safari o pégalo en Ajustes → Más → Abrir una dedicatoria.'
        : 'Enlace copiado. En la app: Ajustes → Más → Abrir una dedicatoria.';
    } catch {
      window.prompt('Copia este enlace:', url);
    }
  };

  function syncForPlatform(platform) {
    const isIos = platform === 'iphone';
    if (isIos) {
      guide.textContent = 'En iPhone puedes abrir tu dedicatoria ahora mismo sin instalar APK. También puedes añadir Jacob_Vinilo a tu pantalla de inicio desde Safari.';
      open.textContent = 'Abrir mi dedicatoria ahora en iPhone';
      open.href = 'index.html?platform=ios' + hash;
      open.className = 'purchase-link btn-primary-iphone';
    } else {
      guide.textContent = '1. Descarga e instala el APK de Android. 2. Vuelve a esta página. 3. Pulsa «Abrir mi dedicatoria». No necesitas comprar para usar el plan gratuito.';
      open.textContent = 'Ya instalé · Abrir mi dedicatoria';
      open.href = appGiftLink(hash, new URL('descargar.html?platform=android' + hash, location.href).href);
      open.className = 'purchase-link btn-primary-android';
    }
  }

  box.append(heading, guide, open, copy, status);
  const mount = document.getElementById('giftResumeMount');
  if (mount) mount.replaceChildren(box);
  else document.getElementById('apkLink')?.closest('.invite-actions')?.before(box);

  syncForPlatform(window.JacobDownloadPlatform?.get?.() || (/iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'iphone' : 'android'));
  document.addEventListener('jacob-platform-change', (ev) => syncForPlatform(ev.detail?.platform || 'android'));

  document.getElementById('apkLink')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(giftToken(hash)).catch(() => {});
  });
}
