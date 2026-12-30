/* Estudio de Skins con IA — Jacob_Vinilo Administración.
   Sube 1 sola foto de referencia -> analiza paleta corporativa y genera automáticamente
   las versiones Vertical (9:16), Horizontal (16:9) y Web (16:9) con vista previa interactiva
   en vivo y publicación inmediata para todos los dispositivos. */

const SKIN_BUCKETS = ['jacob-skins', 'jacob-ad-banners'];

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const hex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function luminance(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
  if (!m) return 0;
  const ch = [1, 2, 3].map((i) => {
    const v = parseInt(m[i], 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function extractAiPalette(image) {
  const c = document.createElement('canvas');
  const w = 96, h = 96;
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  // Bucket hues (12 bins of 30 deg) separating deep base colors vs vibrant brand accents
  const darkBins = Array.from({ length: 12 }, () => ({ count: 0, h: 0, s: 0, l: 0 }));
  const accentBins = Array.from({ length: 12 }, () => ({ count: 0, h: 0, s: 0, l: 0 }));

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const [hh, ss, ll] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    const bin = Math.floor(hh / 30) % 12;
    if (ll < 48) {
      darkBins[bin].count += 1 + ss / 50;
      darkBins[bin].h += hh;
      darkBins[bin].s += ss;
      darkBins[bin].l += ll;
    }
    if (ss > 26 && ll > 28 && ll < 82) {
      accentBins[bin].count += 1 + (ss / 30);
      accentBins[bin].h += hh;
      accentBins[bin].s += ss;
      accentBins[bin].l += ll;
    }
  }

  darkBins.sort((a, b) => b.count - a.count);
  accentBins.sort((a, b) => b.count - a.count);

  const baseHue = darkBins[0].count > 0 ? darkBins[0].h / darkBins[0].count : 212;
  const baseSat = darkBins[0].count > 0 ? clamp(darkBins[0].s / darkBins[0].count, 28, 72) : 58;

  // Choose an accent that contrasts in hue from the base if available
  let accBin = accentBins.find((b) => b.count > 0 && Math.abs((b.h / b.count) - baseHue) > 28) || accentBins[0];
  const accHue = accBin && accBin.count > 0 ? accBin.h / accBin.count : (baseHue + 165) % 360;
  const accSat = accBin && accBin.count > 0 ? clamp(accBin.s / accBin.count, 58, 92) : 78;

  const acc2Hue = (baseHue + 18) % 360;
  const bg = hslToHex(baseHue, baseSat, 11);
  const panel = hslToHex(baseHue, clamp(baseSat - 4, 24, 68), 18);
  const accent = hslToHex(accHue, accSat, 58);
  const accent2 = hslToHex(acc2Hue, 82, 62);
  const buttonText = luminance(accent) > 0.34 ? '#071421' : '#ffffff';

  return {
    bg,
    panel,
    accent,
    accent2,
    text: '#ffffff',
    muted: hslToHex(baseHue, 32, 86),
    buttonBg: accent,
    buttonText,
  };
}

function drawGeometricHex(ctx, cx, cy, r, stroke, fill, lineWidth = 2) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function drawWaveform(ctx, cx, cy, spanW, maxH, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const count = 42;
  for (let i = -count; i <= count; i++) {
    const t = Math.abs(i) / count;
    const amp = Math.sin(t * Math.PI) * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.72))) * maxH;
    const x = cx + (i / count) * (spanW / 2);
    ctx.globalAlpha = (1 - t) * 0.55;
    ctx.lineWidth = Math.max(1.6, spanW / 320);
    ctx.beginPath();
    ctx.moveTo(x, cy - amp);
    ctx.lineTo(x, cy + amp);
    ctx.stroke();
  }
  ctx.restore();
}

function composeVariantCanvas(image, palette, width, height, mode) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d');

  // 1. Deep brand base gradient
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  baseGrad.addColorStop(0, palette.bg);
  baseGrad.addColorStop(0.52, palette.panel);
  baseGrad.addColorStop(1, palette.bg);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft AI-integrated reference photo atmosphere (cover-fit + subtle blur + dark readability veil)
  const scale = Math.max(width / image.width, height / image.height) * 1.06;
  const dw = image.width * scale, dh = image.height * scale;
  const dx = (width - dw) / 2, dy = (height - dh) / 2;
  ctx.save();
  ctx.globalAlpha = mode === 'vertical' ? 0.36 : 0.28;
  ctx.filter = mode === 'vertical' ? 'blur(10px) saturate(1.18)' : 'blur(18px) saturate(1.22)';
  ctx.drawImage(image, dx, dy, dw, dh);
  ctx.restore();

  // 3. Dark readability vignette preserving vivid brand tones
  const spotX = mode === 'horizontal' ? width * 0.28 : width * 0.5;
  const spotY = mode === 'vertical' ? height * 0.38 : height * 0.5;
  const rad = Math.max(width, height) * 0.72;
  const vig = ctx.createRadialGradient(spotX, spotY, rad * 0.08, spotX, spotY, rad);
  vig.addColorStop(0, `${palette.accent2}30`);
  vig.addColorStop(0.45, `${palette.bg}b8`);
  vig.addColorStop(1, `${palette.bg}ee`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // 4. Corporate geometric accents & light streaks tailored to Vertical / Horizontal / Web
  const u = Math.min(width, height);
  drawGeometricHex(ctx, width * 0.02, height * 0.16, u * 0.22, `${palette.accent}aa`, `${palette.accent}22`, Math.max(2, u * 0.005));
  drawGeometricHex(ctx, width * 0.98, height * 0.2, u * 0.24, `${palette.accent}bb`, `${palette.panel}66`, Math.max(2, u * 0.005));
  drawGeometricHex(ctx, width * 0.04, height * 0.84, u * 0.25, `${palette.accent2}88`, `${palette.accent}1f`, Math.max(2, u * 0.004));
  drawGeometricHex(ctx, width * 0.96, height * 0.82, u * 0.22, `${palette.accent}99`, `${palette.accent2}24`, Math.max(2, u * 0.004));

  // Center halo behind turntable
  drawGeometricHex(ctx, spotX, spotY, u * 0.32, `${palette.accent2}55`, `${palette.panel}50`, Math.max(1.5, u * 0.003));
  drawWaveform(ctx, spotX, spotY, mode === 'vertical' ? width * 0.9 : width * 0.72, u * 0.09, palette.accent2);

  // Fine metallic top & bottom accent lines
  const barGrad = ctx.createLinearGradient(0, 0, width, 0);
  barGrad.addColorStop(0, 'transparent');
  barGrad.addColorStop(0.25, palette.accent);
  barGrad.addColorStop(0.5, '#ffffffcc');
  barGrad.addColorStop(0.75, palette.accent);
  barGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, width, Math.max(3, Math.round(height * 0.004)));
  ctx.fillRect(0, height - Math.max(3, Math.round(height * 0.004)), width, Math.max(3, Math.round(height * 0.004)));

  return c;
}

function canvasToBlob(canvas, quality = 0.88) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo generar la imagen de la skin.'))), 'image/jpeg', quality);
  });
}

async function decodeImageFile(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {}
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function generateAiSkinFromPhoto(file, overridePalette = null) {
  if (!file || !file.size) throw new Error('Elige una foto de referencia válida.');
  const img = await decodeImageFile(file);
  try {
    const palette = overridePalette || extractAiPalette(img);
    const vCanvas = composeVariantCanvas(img, palette, 720, 1280, 'vertical');
    const hCanvas = composeVariantCanvas(img, palette, 1280, 720, 'horizontal');
    const wCanvas = composeVariantCanvas(img, palette, 1440, 810, 'web');
    const pCanvas = composeVariantCanvas(img, palette, 360, 640, 'vertical');

    const [verticalBlob, horizontalBlob, webBlob, previewBlob] = await Promise.all([
      canvasToBlob(vCanvas, 0.88),
      canvasToBlob(hCanvas, 0.88),
      canvasToBlob(wCanvas, 0.88),
      canvasToBlob(pCanvas, 0.84),
    ]);

    return {
      palette,
      blobs: { vertical: verticalBlob, horizontal: horizontalBlob, web: webBlob, preview: previewBlob },
      urls: {
        vertical: URL.createObjectURL(verticalBlob),
        horizontal: URL.createObjectURL(horizontalBlob),
        web: URL.createObjectURL(webBlob),
        preview: URL.createObjectURL(previewBlob),
      },
    };
  } finally {
    img.close?.();
  }
}

export async function prepareDirectSkinImage(file, maxW = 1440, maxH = 1440, keepAlpha = false) {
  if (!file || !file.size) throw new Error('Elige una imagen válida.');
  const img = await decodeImageFile(file);
  try {
    const scale = Math.min(1, maxW / img.width, maxH / img.height);
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const mime = keepAlpha ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((resolve, reject) => {
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen.'))), mime, keepAlpha ? undefined : 0.88);
    });
    const palette = extractAiPalette(img);
    return { blob, url: URL.createObjectURL(blob), palette };
  } finally {
    img.close?.();
  }
}

export async function uploadSkinAsset(client, blob, suffix, ext = 'jpg') {
  const { data: user, error: authError } = await client.auth.getUser();
  if (authError || !user?.user?.id) throw new Error('Vuelve a entrar como administrador.');
  const isPng = ext === 'png' || blob.type === 'image/png';
  const path = `${user.user.id}/skin-${crypto.randomUUID()}-${suffix}.${isPng ? 'png' : 'jpg'}`;

  let lastErr = null;
  for (const bucket of SKIN_BUCKETS) {
    const { error } = await client.storage.from(bucket).upload(path, blob, {
      contentType: isPng ? 'image/png' : 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });
    if (!error) {
      const { data } = client.storage.from(bucket).getPublicUrl(path);
      if (data?.publicUrl?.startsWith('https://')) return data.publicUrl;
    }
    lastErr = error;
  }
  throw new Error(lastErr?.message || 'No se pudo subir la imagen de la skin. Revisa storage/políticas.');
}

export function buildSkinPreviewWidget(skinData) {
  const wrap = document.createElement('div');
  wrap.className = 'skin-preview-studio';

  const tabs = document.createElement('div');
  tabs.className = 'skin-preview-tabs';
  const modes = [
    ['vertical', '📱 Vertical'],
    ['horizontal', '📱↔️ Horizontal'],
    ['web', '💻 Web'],
  ];

  const stage = document.createElement('div');
  stage.className = 'skin-preview-stage mode-vertical';

  const frame = document.createElement('div');
  frame.className = 'sp-device';

  const hdr = document.createElement('div');
  hdr.className = 'sp-header';
  const brand = document.createElement('strong');
  brand.className = 'sp-brand';
  const badge = document.createElement('span');
  badge.className = 'sp-badge';
  hdr.append(brand, badge);

  const body = document.createElement('div');
  body.className = 'sp-body';

  const left = document.createElement('div');
  left.className = 'sp-left';
  const quick = document.createElement('div');
  quick.className = 'sp-quick';
  quick.innerHTML = '<span>♡ Dedicar</span><span>Ecualizador</span><span>Agrega tu música</span>';
  const plinth = document.createElement('div');
  plinth.className = 'sp-plinth';
  const vinyl = document.createElement('div');
  vinyl.className = 'sp-vinyl';
  plinth.append(vinyl);
  left.append(quick, plinth);

  const right = document.createElement('div');
  right.className = 'sp-right';
  const ctrls = document.createElement('div');
  ctrls.className = 'sp-ctrls';
  ctrls.innerHTML = '<span>⏮</span><span class="sp-play">▶</span><span>⏭</span>';
  const list = document.createElement('div');
  list.className = 'sp-list';
  list.innerHTML = '<div class="sp-row on">01 · Canción activa</div><div class="sp-row">02 · Lista corporativa</div><div class="sp-row">03 · Tu música favorita</div>';
  right.append(ctrls, list);

  body.append(left, right);
  frame.append(hdr, body);
  stage.append(frame);

  let activeMode = 'vertical';
  let current = skinData;

  function paint() {
    const p = current.palette || {};
    stage.className = `skin-preview-stage mode-${activeMode}`;
    const bgUrl = activeMode === 'horizontal'
      ? (current.bgHorizontal || current.bgVertical || '')
      : activeMode === 'web'
        ? (current.bgWeb || current.bgHorizontal || current.bgVertical || '')
        : (current.bgVertical || '');

    frame.style.setProperty('--sp-bg', p.bg || '#081b33');
    frame.style.setProperty('--sp-panel', p.panel || '#112e52');
    frame.style.setProperty('--sp-accent', p.accent || '#e6b635');
    frame.style.setProperty('--sp-accent2', p.accent2 || '#4cc4ff');
    frame.style.setProperty('--sp-text', p.text || '#ffffff');
    frame.style.setProperty('--sp-btn-text', p.buttonText || '#071421');
    frame.style.backgroundImage = bgUrl ? `url("${bgUrl}")` : 'none';

    brand.textContent = current.name || 'Jacob_Vinilo';
    badge.textContent = current.badgeText || (activeMode === 'vertical' ? 'Móvil Vertical' : activeMode === 'horizontal' ? 'Móvil Horizontal' : 'Web Escritorio');
    tabs.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', b.dataset.mode === activeMode);
    });
  }

  modes.forEach(([id, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.mode = id;
    b.textContent = label;
    b.onclick = () => { activeMode = id; paint(); };
    tabs.append(b);
  });

  wrap.append(tabs, stage);
  paint();
  return {
    element: wrap,
    update(next) { current = { ...current, ...next }; paint(); },
  };
}
