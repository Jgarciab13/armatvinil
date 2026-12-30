/* Sincronización en tiempo real de skins dinámicas (Vertical/Horizontal/Web) y precio Pro.
   Funciona tanto en Android APK como en Web, con caché local para uso sin conexión. */
(() => {
  'use strict';

  const CONFIG_KEY = 'jacobvinilo.remoteConfig.v1';
  const SKINS_KEY = 'jacobvinilo.remoteSkins.v1';
  const DELIVERY_KEY = 'jacobvinilo.userDelivery.v1';
  const SEEN_REV_KEY = 'jacobvinilo.userDeliverySeenRev';
  const APPLIED_REV_KEY = 'jacobvinilo.userDeliveryAppliedRev';
  const BUILTIN = new Set(['vinyl', 'radio', 'mp3', 'discman', 'cassette', 'r-accesorios', 'gcr-corredores']);
  const DEFAULT_CFG = { priceCents: 3000, currencySymbol: 'S/' };

  let cfg = { ...DEFAULT_CFG };
  let skins = [];
  let userDelivery = null;

  try {
    const savedDelivery = JSON.parse(localStorage.getItem(DELIVERY_KEY) || 'null');
    if (savedDelivery && savedDelivery.found) userDelivery = savedDelivery;
  } catch {}

  try {
    const savedCfg = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null');
    if (savedCfg && Number.isFinite(Number(savedCfg.priceCents)) && Number(savedCfg.priceCents) >= 100) {
      cfg = {
        priceCents: Math.round(Number(savedCfg.priceCents)),
        currencySymbol: String(savedCfg.currencySymbol || 'S/').slice(0, 8),
      };
    }
  } catch {}

  try {
    const savedSkins = JSON.parse(localStorage.getItem(SKINS_KEY) || '[]');
    if (Array.isArray(savedSkins)) skins = savedSkins;
  } catch {}

  function formatPrice(c = cfg) {
    const amount = Number(c.priceCents || 3000) / 100;
    const text = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    return `${c.currencySymbol || 'S/'} ${text}`;
  }

  function applyPriceToDom() {
    const label = formatPrice();
    const buyBtn = document.getElementById('buyInlineOpen');
    if (buyBtn) buyBtn.textContent = `Comprar Jacob_Vinilo · ${label}`;
    document.querySelectorAll('[data-price-label]').forEach((el) => {
      el.textContent = label;
    });
    document.querySelectorAll('.access-box .btn-line').forEach((btn) => {
      if (/Quitar límites · Pro por/i.test(btn.textContent || '')) {
        btn.textContent = `Quitar límites · Pro por ${label}`;
      }
    });
    const help = document.getElementById('activationHelp');
    if (help && window.JacobAccess?.whatsapp) {
      help.href = window.JacobAccess.whatsapp();
    }
  }

  function safeHex(val, fallback) {
    return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;
  }

  function safeUrl(val) {
    if (typeof val !== 'string') return '';
    const v = val.trim();
    if (/^https:\/\/[^\s"'<>()]+$/i.test(v)) return v;
    if (/^[a-z0-9._/-]+\.(jpg|jpeg|png|webp|svg)$/i.test(v)) return v;
    return '';
  }

  function safeSlug(val) {
    const s = String(val || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
    return s || '';
  }

  function buildDynamicSkinCss(skin) {
    const slug = safeSlug(skin.slug);
    if (!slug || BUILTIN.has(slug)) return '';
    const p = skin.palette || {};
    const bg = safeHex(p.bg, '#091829');
    const panel = safeHex(p.panel, '#10263f');
    const accent = safeHex(p.accent, '#e6b635');
    const accent2 = safeHex(p.accent2, '#4cc4ff');
    const text = safeHex(p.text, '#ffffff');
    const muted = safeHex(p.muted, '#d7e8f7');
    const btnBg = safeHex(p.buttonBg, accent);
    const btnText = safeHex(p.buttonText, '#071421');

    const bgV = safeUrl(skin.bgVertical || skin.bg_vertical || skin.previewUrl || skin.preview_url);
    const bgH = safeUrl(skin.bgHorizontal || skin.bg_horizontal) || bgV;
    const bgW = safeUrl(skin.bgWeb || skin.bg_web) || bgH;
    const logo = safeUrl(skin.logoUrl || skin.logo_url);
    const cls = `body.theme-${slug}`;

    return `
${cls},${cls}.mode-classic,${cls}.mode-dark,${cls}:not(.mode-dark){
  --cream:${text};--muted:${muted};--brass:${accent};--line:${accent}55;
  background:${bg}${bgV ? ` url("${bgV}")` : ''} center top/cover fixed no-repeat!important;
  color:${text}!important;color-scheme:dark!important;
}
@media (orientation:landscape) and (max-width:1024px){
  ${cls},${cls}.mode-classic,${cls}.mode-dark,${cls}:not(.mode-dark){
    background-image:${bgH ? `url("${bgH}")` : 'none'}!important;background-position:center!important;
  }
}
@media (min-width:1025px){
  ${cls},${cls}.mode-classic,${cls}.mode-dark,${cls}:not(.mode-dark){
    background-image:${bgW ? `url("${bgW}")` : 'none'}!important;background-position:center!important;
  }
}
${cls}::before{opacity:0!important}
${cls}::after{background:radial-gradient(125% 95% at 50% 35%,rgba(0,0,0,0) 25%,rgba(0,0,0,.55) 100%)!important;opacity:1!important}
${cls} .bar,${cls}.mode-classic .bar,${cls}:not(.mode-dark) .bar{
  background:linear-gradient(180deg,${bg}eb,${panel}d8)!important;
  border-bottom:1.5px solid ${accent}88!important;backdrop-filter:blur(8px);
}
${cls} .mark,${cls} .mark em,${cls} .bar>.status,${cls} .plate,${cls} .desk-tools,${cls} h1{color:${text}!important;text-shadow:0 1px 3px rgba(0,0,0,.85)!important}
${logo ? `${cls} .brand::after{content:""!important;display:block!important;width:128px;height:32px;background:url("${logo}") left center/contain no-repeat;filter:drop-shadow(0 2px 4px rgba(0,0,0,.7))}` : ''}
${cls} .led{background:${accent}!important;box-shadow:0 0 10px ${accent}!important}
${cls}.playing .led{background:${accent2}!important;box-shadow:0 0 12px ${accent2}!important}
${cls} .bar-right .gear,${cls} .bar-right .install-btn{
  background:${panel}e6!important;color:${accent}!important;border:1.5px solid ${accent}bb!important;border-radius:10px!important;
}
${cls} #dedicateSong,${cls} #eqOpenBtn,${cls} #suggestOpenBtn,${cls} .desk-tools button{
  background:linear-gradient(180deg,${panel}f0,${bg}f5)!important;color:${text}!important;
  border:2px solid ${accent}!important;border-radius:12px!important;font-weight:700!important;
  box-shadow:0 4px 14px rgba(0,0,0,.5)!important;text-shadow:0 1px 2px rgba(0,0,0,.8)!important;
}
${cls} .plinth,${cls}.mode-classic .plinth,${cls}.mode-dark .plinth{
  background:radial-gradient(circle at 50% 50%,${panel}66,${bg}c2)!important;
  border:2px solid ${accent}aa!important;border-radius:20px!important;
  box-shadow:0 0 22px ${accent2}2b,0 16px 34px rgba(0,0,0,.7)!important;
}
${cls} .plinth::before{display:none!important}
${cls} .vinyl{box-shadow:0 0 0 2.5px ${accent}bb,inset 0 0 40px rgba(0,0,0,.9)!important}
${cls} .memory-desk,${cls} .side,${cls}.mode-classic .side,${cls}.mode-dark .side,${cls}:not(.mode-dark) .side{
  background:linear-gradient(180deg,${panel}e3,${bg}f2)!important;
  border:2px solid ${accent}88!important;border-radius:16px!important;backdrop-filter:blur(8px);
}
${cls} .eyebrow,${cls} .q-title{color:${accent}!important;font-weight:700!important}
${cls} .artist,${cls} .q-art{color:${muted}!important}
${cls} .q-item,${cls}.mode-classic .q-item,${cls}.mode-dark .q-item,${cls}:not(.mode-dark) .q-item{
  background:${panel}cc!important;border:1px solid ${accent2}55!important;border-radius:10px!important;
}
${cls} .q-item.active,${cls} .q-item[aria-current="true"]{
  background:${panel}!important;border-color:${accent}!important;box-shadow:0 0 12px ${accent}44!important;
}
${cls} .q-item .q-name,${cls} .q-num,${cls} .q-del{color:${text}!important}
${cls} .deck-ctrls .btn.play{background:${btnBg}!important;color:${btnText}!important;border:2px solid ${text}aa!important;border-radius:50%!important;width:48px!important;height:48px!important}
${cls} .deck-ctrls .btn.sm{background:${panel}!important;color:${text}!important;border:1.5px solid ${accent}!important;border-radius:50%!important;width:38px!important;height:38px!important}
${cls} .app-dialog,${cls} .drawer,${cls} .gift-card,${cls} .chat-dialog{
  --settings-bg:${bg};--settings-card:${panel};--settings-input:${bg};--settings-text:${text};--settings-muted:${muted};--settings-border:${accent};--settings-accent:${accent};--settings-selected:${panel};
  color-scheme:dark!important;background:linear-gradient(180deg,${panel},${bg})!important;color:${text}!important;border:2px solid ${accent}!important;
}
${cls} .app-dialog h2,${cls} .drawer-head h2,${cls} .app-dialog .suggest-h3,${cls} .app-dialog .suggest-song-add,${cls} .drawer .fld>label:not(.chk){color:${accent}!important}
${cls} .app-dialog p,${cls} .app-dialog label,${cls} .app-dialog .eq-help,${cls} .drawer .note,${cls} .drawer .chk,${cls} .drawer .fld>label{color:${text}!important}
${cls} .app-dialog input,${cls} .app-dialog select,${cls} .drawer input[type="text"],${cls} .drawer textarea,${cls} .drawer select{background:${bg}!important;color:${text}!important;border:1.5px solid ${accent}!important}
${cls} .app-dialog .btn-line,${cls} .drawer .btn-line,${cls} .drawer .local-shortcut,${cls} .settings-tabs button[aria-selected="true"]{background:${btnBg}!important;color:${btnText}!important;border:1.5px solid ${accent}!important;font-weight:700!important}
${cls} .app-dialog .suggest-genres button,${cls} .app-dialog .suggest-song-row,${cls} #themeSeg.skin-gallery button{background:${panel}!important;color:${text}!important;border:1.5px solid ${accent}88!important}
${cls} .suggest-album-picker,${cls} .suggest-album-btn{background:${bg}!important;color:${text}!important;border:1.5px solid ${accent}!important}
${cls} .suggest-album-menu{background:linear-gradient(180deg,${panel},${bg})!important;border:2px solid ${accent}!important}
${cls} .suggest-album-opt{color:${text}!important}
${cls} .suggest-album-opt.on{background:${panel}!important;border-color:${accent}!important;color:${accent}!important}
${cls} #adBanner{background:${bg}f5!important;border-top:1.5px solid ${accent}!important}
${cls} #adBanner .ad-text,${cls} #adBannerCaption{color:${text}!important}
${cls} #adBanner .ad-tag{color:${accent}!important}
`;
  }

  function applySkinsToDom() {
    window.__dynamicSkinSlugs = window.__dynamicSkinSlugs || [];
    const seg = document.getElementById('themeSeg');
    const activeSlugs = [];
    const combinedSkins = [...skins];
    if (userDelivery?.customSkin && userDelivery.customSkin.slug) {
      const uSlug = safeSlug(userDelivery.customSkin.slug);
      if (uSlug && !combinedSkins.some((s) => safeSlug(s.slug) === uSlug)) {
        combinedSkins.push({ ...userDelivery.customSkin, active: true });
      }
    }

    for (const skin of combinedSkins) {
      if (!skin || skin.active === false) continue;
      const slug = safeSlug(skin.slug);
      if (!slug || BUILTIN.has(slug)) continue;
      activeSlugs.push(slug);

      let style = document.getElementById('dynamic-skin-' + slug);
      if (!style) {
        style = document.createElement('style');
        style.id = 'dynamic-skin-' + slug;
        document.head.appendChild(style);
      }
      style.textContent = buildDynamicSkinCss(skin);

      if (seg) {
        let btn = seg.querySelector(`button[data-theme="${slug}"]`);
        const preview = safeUrl(skin.previewUrl || skin.preview_url || skin.bgVertical || skin.bg_vertical);
        if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.theme = slug;
          btn.dataset.dynamicSkin = '1';
          const img = document.createElement('img');
          img.alt = '';
          if (preview) img.src = preview;
          btn.append(img, document.createTextNode(skin.name || slug));
          btn.addEventListener('click', () => {
            if (typeof window.__selectSkinTheme === 'function') window.__selectSkinTheme(slug);
          });
          seg.appendChild(btn);
        } else {
          const img = btn.querySelector('img');
          if (img && preview && img.src !== preview) img.src = preview;
          const last = btn.lastChild;
          if (last && last.nodeType === 3) last.nodeValue = skin.name || slug;
        }
      }
    }

    // Remove deleted/disabled dynamic skins
    if (seg) {
      seg.querySelectorAll('button[data-dynamic-skin="1"]').forEach((btn) => {
        if (!activeSlugs.includes(btn.dataset.theme)) btn.remove();
      });
    }
    window.__dynamicSkinSlugs = activeSlugs;
    if (typeof window.__refreshSkinState === 'function') window.__refreshSkinState();
  }

  function showUserMessageModal(del) {
    if (!del || (!del.messageTitle && !del.messageBody)) return;
    let dlg = document.getElementById('adminUserMessageDialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'adminUserMessageDialog';
      dlg.className = 'app-dialog';
      dlg.style.cssText = 'width:min(92vw,440px);border-radius:18px;padding:22px 20px;box-shadow:0 24px 64px rgba(0,0,0,.78)';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }
    const revStr = String(del.revision || 1);
    const hasSkin = Boolean(del.skinSlug);
    dlg.innerHTML = '';
    const eyebrow = document.createElement('p');
    eyebrow.style.cssText = 'margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;opacity:.82';
    eyebrow.textContent = 'Mensaje especial · Jacob_Vinilo';

    const heading = document.createElement('h2');
    heading.style.cssText = 'margin:0 0 12px;font-size:21px;line-height:1.25';
    heading.textContent = del.messageTitle || ('Para ti' + (del.buyerName ? ', ' + del.buyerName : ''));

    const body = document.createElement('p');
    body.style.cssText = 'margin:0 0 16px;font-size:15px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere';
    body.textContent = del.messageBody || '';

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;flex-direction:column;gap:8px';

    if (hasSkin) {
      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'btn-line solid';
      applyBtn.style.cssText = 'width:100%;padding:12px;font-size:13.5px;font-weight:700';
      applyBtn.textContent = '🎨 Aplicar mi skin personalizada';
      applyBtn.onclick = () => {
        if (typeof window.__selectSkinTheme === 'function') window.__selectSkinTheme(del.skinSlug);
        try { localStorage.setItem(APPLIED_REV_KEY, revStr); localStorage.setItem(SEEN_REV_KEY, revStr); } catch {}
        dlg.close();
      };
      actions.appendChild(applyBtn);
    }

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = hasSkin ? 'btn-line' : 'btn-line solid';
    okBtn.style.cssText = 'width:100%;padding:11px;font-size:13.5px;font-weight:700';
    okBtn.textContent = 'Entendido';
    okBtn.onclick = () => {
      try { localStorage.setItem(SEEN_REV_KEY, revStr); } catch {}
      dlg.close();
    };
    actions.appendChild(okBtn);

    dlg.append(eyebrow, heading);
    if (del.messageBody) dlg.appendChild(body);
    dlg.appendChild(actions);
    if (!dlg.open) dlg.showModal();
  }

  function applyUserDeliveryToApp(del) {
    if (!del || !del.found) return;
    const revStr = String(del.revision || 1);
    const seenRev = (() => { try { return localStorage.getItem(SEEN_REV_KEY) || ''; } catch { return ''; } })();
    const appliedRev = (() => { try { return localStorage.getItem(APPLIED_REV_KEY) || ''; } catch { return ''; } })();

    if (del.skinSlug && del.applySkin !== false && appliedRev !== revStr) {
      if (typeof window.__selectSkinTheme === 'function') {
        window.__selectSkinTheme(del.skinSlug);
        try { localStorage.setItem(APPLIED_REV_KEY, revStr); } catch {}
      }
    }

    if ((del.messageTitle || del.messageBody) && seenRev !== revStr) {
      setTimeout(() => showUserMessageModal(del), 450);
    }
  }

  function remoteBase() {
    try {
      const site = window.JacobDistribution?.website?.();
      if (site && /^https:\/\//.test(site)) return site.replace(/\/+$/, '') + '/';
    } catch {}
    return 'https://jgarciab13.github.io/armatvinil/jacob-vinilo/';
  }

  let syncing = false;
  async function syncRemote() {
    if (syncing || document.hidden) return;
    syncing = true;
    try {
      let gotConfig = false;
      let gotSkins = false;

      // 1. Primary: Supabase RPCs (live updates straight from Admin panel)
      try {
        const { purchaseRpc } = await import('./commerce-api.js');
        try {
          const c = await purchaseRpc('jv_config_public', {});
          if (c && Number.isFinite(Number(c.priceCents)) && Number(c.priceCents) >= 100) {
            cfg = { priceCents: Math.round(Number(c.priceCents)), currencySymbol: String(c.currencySymbol || 'S/').slice(0, 8) };
            localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
            gotConfig = true;
          }
        } catch {}
        try {
          const s = await purchaseRpc('jv_skins_public', {});
          if (Array.isArray(s)) {
            skins = s;
            localStorage.setItem(SKINS_KEY, JSON.stringify(skins));
            gotSkins = true;
          }
        } catch {}
        try {
          const acc = window.JacobAccess?.get?.() || {};
          const dev = acc.device || localStorage.getItem('jacob-purchase-device') || '';
          const lic = acc.licenseId && /^[0-9a-f-]{36}$/i.test(acc.licenseId) ? acc.licenseId : null;
          if (/^[a-f0-9]{32}$/.test(dev) || lic) {
            const del = await purchaseRpc('jv_user_delivery_fetch', { p_device: /^[a-f0-9]{32}$/.test(dev) ? dev : null, p_license_id: lic });
            if (del && del.found) {
              userDelivery = del;
              localStorage.setItem(DELIVERY_KEY, JSON.stringify(del));
            }
          }
        } catch {}
      } catch {}

      // 2. Fallback: GitHub Pages remote-config.json (works out of the box even before SQL migration)
      if (!gotConfig || !gotSkins) {
        try {
          const res = await fetch(remoteBase() + 'remote-config.json?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (!gotConfig && data && Number.isFinite(Number(data.priceCents)) && Number(data.priceCents) >= 100) {
              cfg = { priceCents: Math.round(Number(data.priceCents)), currencySymbol: String(data.currencySymbol || 'S/').slice(0, 8) };
              localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
            }
            if (!gotSkins && data && Array.isArray(data.skins)) {
              skins = data.skins;
              localStorage.setItem(SKINS_KEY, JSON.stringify(skins));
            }
          }
        } catch {}
      }

      applyPriceToDom();
      applySkinsToDom();
      if (userDelivery?.found) applyUserDeliveryToApp(userDelivery);
      document.dispatchEvent(new CustomEvent('jacob-remote-updated', { detail: { config: cfg, skins, userDelivery } }));
    } finally {
      syncing = false;
    }
  }

  window.JacobAppConfig = {
    get: () => ({ ...cfg }),
    priceText: () => formatPrice(),
    sync: syncRemote,
  };
  window.JacobRemoteSkins = {
    list: () => [...skins],
    userDelivery: () => (userDelivery ? { ...userDelivery } : null),
    showUserMessage: () => showUserMessageModal(userDelivery),
    sync: syncRemote,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { applyPriceToDom(); applySkinsToDom(); syncRemote(); });
  } else {
    applyPriceToDom(); applySkinsToDom(); syncRemote();
  }
  document.addEventListener('jacob-access-changed', () => { syncRemote(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncRemote(); });
  window.addEventListener('online', syncRemote);
  setInterval(syncRemote, 60000);
})();
