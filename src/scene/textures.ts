import * as THREE from 'three';
import { ChemicalSpec } from '../data/chemicals';

const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

interface TextSegment {
  text: string;
  isSub: boolean;
}

function parseChemicalSegments(input: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let buffer = '';
  let currentIsSub = false;

  for (const ch of input) {
    const mapped = SUBSCRIPT_MAP[ch];
    const isSub = mapped !== undefined;
    const outChar = mapped ?? ch;
    if (buffer.length > 0 && isSub !== currentIsSub) {
      segments.push({ text: buffer, isSub: currentIsSub });
      buffer = outChar;
      currentIsSub = isSub;
    } else {
      buffer += outChar;
      currentIsSub = isSub;
    }
  }
  if (buffer.length > 0) {
    segments.push({ text: buffer, isSub: currentIsSub });
  }
  return segments;
}

function measureChemTextWidth(
  ctx: CanvasRenderingContext2D,
  segments: TextSegment[],
  fontSize: number,
  weight: string,
  fontFamily: string,
): number {
  const subSize = Math.round(fontSize * 0.68);
  let totalWidth = 0;
  for (const seg of segments) {
    ctx.font = `${weight} ${seg.isSub ? subSize : fontSize}px ${fontFamily}`;
    totalWidth += ctx.measureText(seg.text).width;
  }
  return totalWidth;
}

function drawChemTextCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  baselineY: number,
  preferredFontSize: number,
  weight: string,
  fontFamily: string,
  color: string,
  maxWidth?: number,
) {
  const segments = parseChemicalSegments(text);
  let fontSize = preferredFontSize;

  if (maxWidth) {
    let measured = measureChemTextWidth(ctx, segments, fontSize, weight, fontFamily);
    if (measured > maxWidth) {
      fontSize = Math.max(24, Math.floor(fontSize * (maxWidth / measured)));
      measured = measureChemTextWidth(ctx, segments, fontSize, weight, fontFamily);
      if (measured > maxWidth) {
        fontSize = Math.max(22, Math.floor(fontSize * (maxWidth / measured)));
      }
    }
  }

  const subSize = Math.round(fontSize * 0.68);
  const subOffset = Math.round(fontSize * 0.22);
  const totalWidth = measureChemTextWidth(ctx, segments, fontSize, weight, fontFamily);

  let cursorX = centerX - totalWidth / 2;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  for (const seg of segments) {
    const size = seg.isSub ? subSize : fontSize;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    ctx.fillText(seg.text, cursorX, seg.isSub ? baselineY + subOffset : baselineY);
    cursorX += ctx.measureText(seg.text).width;
  }
}

export function createChemicalLabelTexture(
  spec: ChemicalSpec,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const width = 1536;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2); // Render crisp 2x vector coordinates in 768x512 logical space

  const lw = 768;
  const lh = 512;
  const fontSans = '"Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
  const paperBg = '#F4F6F8';
  const inkBlack = '#000000';

  if (spec.labelStyle === 'yellow-border') {
    // Matte white label with rich golden-yellow frame (Zinc)
    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, lw, lh);

    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, lw - 24, lh - 24);

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 22;
    ctx.strokeRect(29, 29, lw - 58, lh - 58);

    ctx.strokeStyle = inkBlack;
    ctx.lineWidth = 5;
    ctx.strokeRect(44, 44, lw - 88, lh - 88);

    drawChemTextCentered(ctx, spec.labelTitle, lw / 2, 148, 72, '800', fontSans, inkBlack, lw - 120);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(86, 178);
    ctx.lineTo(lw - 86, 178);
    ctx.stroke();

    drawChemTextCentered(ctx, spec.labelFormula, lw / 2, 326, 154, '900', fontSans, inkBlack, lw - 120);
    drawChemTextCentered(ctx, spec.labelAmount, lw / 2, 428, 62, '800', fontSans, inkBlack, lw - 120);
  } else if (spec.labelStyle === 'stb-yellow') {
    // Rich vibrant yellow background with deep cobalt STB badge & crisp white panel (S, CaCO3)
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(0, 0, lw, lh);

    ctx.strokeStyle = '#713F12';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, lw - 16, lh - 16);

    const badgeX = 24;
    const badgeY = 36;
    const badgeW = 136;
    const badgeH = lh - 72;
    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 12);
    ctx.fill();

    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(badgeX + 52, badgeY + 68);
    ctx.lineTo(badgeX + 84, badgeY + 68);
    ctx.moveTo(badgeX + 58, badgeY + 68);
    ctx.lineTo(badgeX + 58, badgeY + 114);
    ctx.lineTo(badgeX + 30, badgeY + 190);
    ctx.lineTo(badgeX + 106, badgeY + 190);
    ctx.lineTo(badgeX + 78, badgeY + 114);
    ctx.lineTo(badgeX + 78, badgeY + 68);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 48px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('STB', badgeX + badgeW / 2, badgeY + 278);

    ctx.fillStyle = '#DBEAFE';
    ctx.font = `700 18px ${fontSans}`;
    ctx.fillText('KHTN LAB', badgeX + badgeW / 2, badgeY + 322);

    const panelX = 178;
    const panelY = 30;
    const panelW = lw - panelX - 24;
    const panelH = lh - 60;
    ctx.fillStyle = paperBg;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 14);
    ctx.fill();

    ctx.strokeStyle = inkBlack;
    ctx.lineWidth = 6;
    ctx.stroke();

    const centerX = panelX + panelW / 2;
    const textMaxW = panelW - 44;
    drawChemTextCentered(ctx, spec.labelTitle, centerX, 144, 68, '800', fontSans, inkBlack, textMaxW);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(panelX + 28, 176);
    ctx.lineTo(panelX + panelW - 28, 176);
    ctx.stroke();

    drawChemTextCentered(ctx, spec.labelFormula, centerX, 322, 134, '900', fontSans, inkBlack, textMaxW);
    drawChemTextCentered(ctx, spec.labelAmount, centerX, 428, 60, '800', fontSans, inkBlack, textMaxW);
  } else if (spec.labelStyle === 'hcl-ghs') {
    // Crisp matte white label matching CuSO4/Br2 heavy black double border, huge bold ink, and GHS red diamond
    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, lw, lh);

    ctx.strokeStyle = inkBlack;
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, lw - 28, lh - 28);

    ctx.strokeStyle = inkBlack;
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, lw - 64, lh - 64);

    const textMaxW = lw - 104;
    drawChemTextCentered(ctx, spec.labelTitle, lw / 2, 144, 72, '800', fontSans, inkBlack, textMaxW);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 178);
    ctx.lineTo(lw - 64, 178);
    ctx.stroke();

    drawChemTextCentered(ctx, 'HCl 1 M', lw / 2, 314, 128, '900', fontSans, inkBlack, textMaxW);
    drawChemTextCentered(ctx, '250 mL', lw / 2, 434, 66, '800', fontSans, inkBlack, textMaxW);

    // Small crisp GHS hazard diamond (bottom-left inside frame)
    const cx = 122;
    const cy = 406;
    const halfDiag = 46;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - halfDiag);
    ctx.lineTo(cx + halfDiag, cy);
    ctx.lineTo(cx, cy + halfDiag);
    ctx.lineTo(cx - halfDiag, cy);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#DC2626';
    ctx.lineJoin = 'miter';
    ctx.stroke();

    // Exclamation mark inside diamond
    ctx.fillStyle = inkBlack;
    ctx.beginPath();
    ctx.roundRect(cx - 5.5, cy - 25, 11, 30, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + 17, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Classic white label with heavy jet-black double border (CuSO4, Br2)
    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, lw, lh);

    ctx.strokeStyle = inkBlack;
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, lw - 28, lh - 28);

    ctx.strokeStyle = inkBlack;
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, lw - 64, lh - 64);

    const textMaxW = lw - 104;
    drawChemTextCentered(ctx, spec.labelTitle, lw / 2, 148, 72, '800', fontSans, inkBlack, textMaxW);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 180);
    ctx.lineTo(lw - 64, 180);
    ctx.stroke();

    drawChemTextCentered(ctx, spec.labelFormula, lw / 2, 326, 126, '900', fontSans, inkBlack, textMaxW);
    drawChemTextCentered(ctx, spec.labelAmount, lw / 2, 434, 64, '800', fontSans, inkBlack, textMaxW);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(16, maxAnisotropy);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createLabBenchTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  // Sleek dark chemical-resistant phenolic resin benchtop
  cCtx.fillStyle = '#151E2E';
  cCtx.fillRect(0, 0, size, size);

  // Fine mineral grain for sharp PBR light response
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const tone =
      Math.random() > 0.5
        ? 'rgba(148, 163, 184, 0.055)'
        : 'rgba(2, 6, 23, 0.22)';
    cCtx.fillStyle = tone;
    cCtx.fillRect(x, y, 2, 2);
  }

  // Crisp precision bench calibration grid
  cCtx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
  cCtx.lineWidth = 2;
  const step = 256;
  for (let p = 0; p <= size; p += step) {
    cCtx.beginPath();
    cCtx.moveTo(p, 0);
    cCtx.lineTo(p, size);
    cCtx.stroke();

    cCtx.beginPath();
    cCtx.moveTo(0, p);
    cCtx.lineTo(size, p);
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.anisotropy = Math.min(16, maxAnisotropy);

  // Calibrated roughness map for crisp satin sheen on dark slate
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = 'rgb(138,138,138)';
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const v = 120 + Math.floor(Math.random() * 44);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 5);

  return { map, roughnessMap };
}

export function createPowderBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgb(128,128,128)';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = Math.floor(80 + Math.random() * 140);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}


export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.45, 'rgba(2, 6, 23, 0.36)');
  grad.addColorStop(0.8, 'rgba(2, 6, 23, 0.08)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVaporSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    2,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
  grad.addColorStop(0.45, 'rgba(251, 191, 36, 0.20)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
