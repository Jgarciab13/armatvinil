/* Runtime dedicado para la versión iPhone / iOS de Jacob_Vinilo.
   Gestiona modo standalone, instalación guiada en Safari, desbloqueo de audio en iOS,
   recepción directa de dedicatorias (#s= y #c=) sin APK y selector de plataforma. */
(() => {
  'use strict';

  const NATIVE = typeof window.ArmatNative !== 'undefined';
  if (NATIVE) return;

  const ua = navigator.userAgent || '';
  const params = new URLSearchParams(location.search);
  const paramPlatform = (params.get('platform') || '').toLowerCase();
  const forcedIOS = paramPlatform === 'ios' || paramPlatform === 'iphone' || params.get('ios') === '1';
  const realIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIOS = realIOS || forcedIOS;
  const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const isInAppOrNonSafariIOS = realIOS && (/CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|WhatsApp|Line|MicroMessenger/i.test(ua) || !/Safari/i.test(ua));

  if (forcedIOS) {
    try { localStorage.setItem('jacobvinilo.platform', 'ios'); } catch {}
  }

  if (isIOS) {
    document.body.classList.add('platform-ios');
    if (standalone) document.body.classList.add('ios-standalone');
  }

  const audioEl = document.getElementById('audio');
  if (audioEl) {
    audioEl.setAttribute('playsinline', '');
    audioEl.setAttribute('webkit-playsinline', 'true');
  }

  // Desbloquea AudioContext en el primer toque para iOS Safari
  let audioUnlocked = false;
  function unlockIOSAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ctx = new AC();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        setTimeout(() => { try { ctx.close(); } catch {} }, 250);
      }
    } catch {}
    document.removeEventListener('touchstart', unlockIOSAudio, true);
    document.removeEventListener('pointerdown', unlockIOSAudio, true);
  }
  if (isIOS) {
    document.addEventListener('touchstart', unlockIOSAudio, { capture: true, passive: true });
    document.addEventListener('pointerdown', unlockIOSAudio, { capture: true, passive: true });
  }

  // Crea el modal de instalación para iPhone (compatible con todas las skins)
  let iosDialog = null;
  function ensureIOSDialog() {
    if (iosDialog) return iosDialog;
    iosDialog = document.createElement('dialog');
    iosDialog.id = 'iosInstallDialog';
    iosDialog.className = 'app-dialog';
    const shareSvg = '<svg class="ios-step-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
    const addSvg = '<svg class="ios-step-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
    iosDialog.innerHTML = `
      <div class="ios-dlg-head">
        <img src="apple-touch-icon-180.png" alt="Jacob_Vinilo" width="52" height="52" />
        <div>
          <h2>Instalar en tu iPhone</h2>
          <p class="ios-dlg-sub">App completa en pantalla de inicio · sin App Store</p>
        </div>
        <button type="button" class="ios-dlg-close" id="iosDlgClose" aria-label="Cerrar">×</button>
      </div>
      ${isInAppOrNonSafariIOS ? `<div class="ios-browser-warn"><strong>Abre este enlace en Safari</strong>Estás en un navegador interno o alternativo. Para añadir Jacob_Vinilo como app en tu iPhone, toca el ícono de Safari o copia el enlace y ábrelo en Safari.</div>` : ''}
      <ol class="ios-steps">
        <li><span class="ios-step-num">1</span><span>En <b>Safari</b>, toca el botón <b>Compartir</b> ${shareSvg} en la barra inferior de tu iPhone.</span></li>
        <li><span class="ios-step-num">2</span><span>Desliza hacia abajo y toca <b>«Añadir a pantalla de inicio»</b> ${addSvg}.</span></li>
        <li><span class="ios-step-num">3</span><span>Toca <b>«Añadir»</b> arriba a la derecha. ¡Listo! Ya tendrás el ícono de <b>Jacob_Vinilo</b> como app en tu iPhone, con actualizaciones automáticas.</span></li>
      </ol>
      <div class="ios-dlg-actions">
        ${isInAppOrNonSafariIOS ? '<button type="button" class="btn-line solid" id="iosCopySafari">Copiar enlace para abrir en Safari</button>' : '<button type="button" class="btn-line solid" id="iosDlgOk">Entendido · Seguir escuchando</button>'}
        <a class="btn-line" href="iphone.html">Ver guía completa de iPhone</a>
        <a class="btn-line" href="descargar.html?platform=android">¿Usas Android? Cambiar a Android (APK)</a>
      </div>
      <p class="ios-dlg-status" id="iosDlgStatus" role="status"></p>
    `;
    document.body.appendChild(iosDialog);
    iosDialog.querySelector('#iosDlgClose')?.addEventListener('click', () => iosDialog.close());
    iosDialog.querySelector('#iosDlgOk')?.addEventListener('click', () => iosDialog.close());
    iosDialog.querySelector('#iosCopySafari')?.addEventListener('click', async () => {
      const target = new URL('index.html?platform=ios', location.href).href + (location.hash || '');
      try {
        await navigator.clipboard.writeText(target);
        const st = iosDialog.querySelector('#iosDlgStatus');
        if (st) st.textContent = 'Enlace copiado. Abre Safari y pégalo en la barra de dirección.';
      } catch {
        window.prompt('Copia este enlace y ábrelo en Safari:', target);
      }
    });
    iosDialog.addEventListener('click', (e) => { if (e.target === iosDialog) iosDialog.close(); });
    return iosDialog;
  }

  function openIOSInstallGuide() {
    const dlg = ensureIOSDialog();
    if (!dlg.open) dlg.showModal();
  }

  // Conecta el botón #installBtn en iPhone / iOS (Safari no dispara beforeinstallprompt)
  const installBtn = document.getElementById('installBtn');
  if (isIOS && !standalone && installBtn) {
    installBtn.hidden = false;
    installBtn.classList.add('ios-install-btn');
    installBtn.title = 'Instalar Jacob_Vinilo en tu iPhone';
    installBtn.setAttribute('aria-label', 'Instalar en iPhone');
    installBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v10m0 0l-4-4m4 4l4-4M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Instalar iPhone</span>';
    installBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      openIOSInstallGuide();
    }, true);
  }

  if (params.get('install') === 'ios' && !standalone) {
    setTimeout(openIOSInstallGuide, 350);
  }

  // Añade acceso rápido al selector Android / iPhone dentro de Ajustes -> Más
  function mountPlatformSwitcherInDrawer() {
    const drawerBody = document.querySelector('.drawer-body');
    if (!drawerBody || document.getElementById('platformSwitchSection')) return;
    const sec = document.createElement('section');
    sec.className = 'fld';
    sec.id = 'platformSwitchSection';
    sec.dataset.settingsSection = 'advanced';
    sec.innerHTML = `
      <label>Versión iPhone y Android</label>
      <p class="note">${isIOS ? (standalone ? 'Estás usando la app de Jacob_Vinilo instalada en iPhone.' : 'Estás usando la versión para iPhone. Añádela a tu pantalla de inicio desde Safari para abrirla como app.') : 'Comparte o cambia entre la versión para Android (APK) y la versión para iPhone (iOS).'}</p>
      <div class="row" style="flex-wrap:wrap">
        ${isIOS && !standalone ? '<button type="button" class="btn-line solid" id="drawerIosInstall">Instalar en mi iPhone</button>' : ''}
        <a class="btn-line" href="descargar.html" style="text-decoration:none;text-align:center">Elegir Android o iPhone</a>
      </div>
    `;
    drawerBody.appendChild(sec);
    sec.querySelector('#drawerIosInstall')?.addEventListener('click', openIOSInstallGuide);
    const syncVisibility = () => {
      const activeTab = document.querySelector('[data-settings][aria-selected="true"]')?.dataset.settings;
      sec.hidden = activeTab !== 'advanced';
    };
    document.querySelectorAll('[data-settings]').forEach((b) => b.addEventListener('click', syncVisibility));
    syncVisibility();
  }

  // Abre dedicatorias cortas (#s=...&k=...) o pendientes en iPhone/Web directamente sin APK
  async function handleWebDedicationHash() {
    let hash = location.hash || '';
    let fromStorage = false;
    if (!/^#(s=[A-Za-z0-9_-]{22}(?:&k=[A-Za-z0-9_-]{43})?|c=[A-Za-z0-9_-]+)$/.test(hash)) {
      try {
        const pending = JSON.parse(localStorage.getItem('jacobvinilo.pending-invitation') || 'null');
        if (pending && pending.hash && Date.now() - pending.time < 2 * 86400000 && (isIOS || params.get('openGift') === '1')) {
          hash = pending.hash;
          fromStorage = true;
        }
      } catch {}
    }
    const slugMatch = /^#s=([A-Za-z0-9_-]{22})(?:&k=([A-Za-z0-9_-]{43}))?$/.exec(hash);
    if (!slugMatch) return;
    if (typeof window.JacobOpenWebInvitation !== 'function') return;
    const token = 'slug:' + slugMatch[1] + (slugMatch[2] ? ':' + slugMatch[2] : '');
    try {
      const opened = await window.JacobOpenWebInvitation(token, { silentConfirm: true });
      if (opened) {
        if (!fromStorage) history.replaceState(null, '', location.pathname + location.search);
        try { localStorage.removeItem('jacobvinilo.pending-invitation'); } catch {}
      }
    } catch {}
  }

  window.JacobIOS = {
    isIOS,
    standalone,
    openInstallGuide: openIOSInstallGuide,
  };

  const boot = () => {
    mountPlatformSwitcherInDrawer();
    handleWebDedicationHash();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
