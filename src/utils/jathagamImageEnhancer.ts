export interface LiveFrameQuality {
  brightness: number; // 0-255
  sharpness: number; // Laplacian variance estimate
  status: 'ready' | 'too-dark' | 'too-bright' | 'blurry';
}

export interface PreparedJathagamImages {
  originalBase64: string;
  originalDataUrl: string;
  enhancedBase64: string;
  enhancedDataUrl: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
}

/**
 * Evaluates live camera video frame lighting and sharpness inside the central chart guide
 * so users scanning dirty, folded, or dimly-lit Jathagam sheets get real-time guidance.
 */
export function evaluateLiveVideoQuality(video: HTMLVideoElement): LiveFrameQuality | null {
  if (!video.videoWidth || !video.videoHeight) return null;

  const sampleW = 160;
  const sampleH = 120;
  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  // Inspect central 75% region where the Jathagam chart sits
  const sx = video.videoWidth * 0.125;
  const sy = video.videoHeight * 0.125;
  const sw = video.videoWidth * 0.75;
  const sh = video.videoHeight * 0.75;
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sampleW, sampleH);

  const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
  const gray = new Float32Array(sampleW * sampleH);
  let sumLum = 0;

  for (let i = 0; i < sampleW * sampleH; i++) {
    const o = i * 4;
    const lum = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
    gray[i] = lum;
    sumLum += lum;
  }

  const brightness = sumLum / (sampleW * sampleH);

  // Laplacian edge variance for sharpness detection
  let lapSum = 0;
  let lapSqSum = 0;
  let count = 0;
  for (let y = 1; y < sampleH - 1; y++) {
    for (let x = 1; x < sampleW - 1; x++) {
      const idx = y * sampleW + x;
      const lap =
        gray[idx - sampleW] +
        gray[idx + sampleW] +
        gray[idx - 1] +
        gray[idx + 1] -
        4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      count++;
    }
  }
  const meanLap = lapSum / Math.max(1, count);
  const sharpness = lapSqSum / Math.max(1, count) - meanLap * meanLap;

  let status: LiveFrameQuality['status'] = 'ready';
  if (brightness < 58) status = 'too-dark';
  else if (brightness > 238) status = 'too-bright';
  else if (sharpness < 75) status = 'blurry';

  return { brightness, sharpness, status };
}

/**
 * Restores clumsy, yellowed, stained, shadowed, or faded handwritten Jathagam papers
 * using local background illumination normalization + adaptive contrast stretch + unsharp mask.
 * Returns BOTH the clean restored image AND the full-color original image for multimodal vision.
 */
export async function prepareJathagamScanImages(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  rotationDeg: 0 | 90 | 180 | 270 = 0
): Promise<PreparedJathagamImages> {
  const srcW =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
      ? source.naturalWidth || source.width
      : source.width;
  const srcH =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
      ? source.naturalHeight || source.height
      : source.height;

  const maxSide = 1440;
  const scale = Math.min(1, maxSide / Math.max(srcW, srcH, 1));
  const scaledW = Math.max(1, Math.round(srcW * scale));
  const scaledH = Math.max(1, Math.round(srcH * scale));

  const rotated = rotationDeg === 90 || rotationDeg === 270;
  const outW = rotated ? scaledH : scaledW;
  const outH = rotated ? scaledW : scaledH;

  // 1. Render oriented full-color original
  const origCanvas = document.createElement('canvas');
  origCanvas.width = outW;
  origCanvas.height = outH;
  const origCtx = origCanvas.getContext('2d', { willReadFrequently: true });
  if (!origCtx) throw new Error('Canvas 2D unavailable');

  origCtx.fillStyle = '#FFFFFF';
  origCtx.fillRect(0, 0, outW, outH);
  origCtx.save();
  origCtx.translate(outW / 2, outH / 2);
  origCtx.rotate((rotationDeg * Math.PI) / 180);
  origCtx.imageSmoothingEnabled = true;
  origCtx.imageSmoothingQuality = 'high';
  origCtx.drawImage(source, -scaledW / 2, -scaledH / 2, scaledW, scaledH);
  origCtx.restore();

  const originalDataUrl = origCanvas.toDataURL('image/jpeg', 0.88);
  const originalBase64 = originalDataUrl.split(',')[1] || '';

  // 2. Estimate smooth local paper background illumination (cross-browser, Safari/iOS safe)
  // Uses morphological dilation (local bright-paper max filter) + separable box blur on a downsampled grid
  // so dark ink strokes and chart borders never pollute the estimated paper background.
  const bgScale = 0.08;
  const bgW = Math.max(16, Math.round(outW * bgScale));
  const bgH = Math.max(16, Math.round(outH * bgScale));

  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = bgW;
  smallCanvas.height = bgH;
  const smallCtx = smallCanvas.getContext('2d', { willReadFrequently: true });

  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = outW;
  bgCanvas.height = outH;
  const bgCtx = bgCanvas.getContext('2d', { willReadFrequently: true });

  const enhCanvas = document.createElement('canvas');
  enhCanvas.width = outW;
  enhCanvas.height = outH;
  const enhCtx = enhCanvas.getContext('2d', { willReadFrequently: true });

  if (!smallCtx || !bgCtx || !enhCtx) {
    return {
      originalBase64,
      originalDataUrl,
      enhancedBase64: originalBase64,
      enhancedDataUrl: originalDataUrl,
      mimeType: 'image/jpeg',
      width: outW,
      height: outH,
    };
  }

  smallCtx.imageSmoothingEnabled = true;
  smallCtx.imageSmoothingQuality = 'high';
  smallCtx.drawImage(origCanvas, 0, 0, bgW, bgH);

  const smallImg = smallCtx.getImageData(0, 0, bgW, bgH);
  const sData = smallImg.data;
  const dilated = new Uint8ClampedArray(sData.length);

  // 3x3 morphological dilation: picks bright paper surface over dark ink strokes / grid lines
  for (let y = 0; y < bgH; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(bgH - 1, y + 1);
    for (let x = 0; x < bgW; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(bgW - 1, x + 1);
      let maxR = 0;
      let maxG = 0;
      let maxB = 0;
      for (let ny = y0; ny <= y1; ny++) {
        for (let nx = x0; nx <= x1; nx++) {
          const np = (ny * bgW + nx) * 4;
          if (sData[np] > maxR) maxR = sData[np];
          if (sData[np + 1] > maxG) maxG = sData[np + 1];
          if (sData[np + 2] > maxB) maxB = sData[np + 2];
        }
      }
      const p = (y * bgW + x) * 4;
      dilated[p] = maxR;
      dilated[p + 1] = maxG;
      dilated[p + 2] = maxB;
      dilated[p + 3] = 255;
    }
  }

  // Separable 2-pass box blur (radius 2) for smooth illumination surface across fold shadows & stains
  const blurH = new Uint8ClampedArray(sData.length);
  const blurRadius = 2;
  for (let y = 0; y < bgH; y++) {
    for (let x = 0; x < bgW; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let cnt = 0;
      for (let dx = -blurRadius; dx <= blurRadius; dx++) {
        const nx = Math.max(0, Math.min(bgW - 1, x + dx));
        const np = (y * bgW + nx) * 4;
        rSum += dilated[np];
        gSum += dilated[np + 1];
        bSum += dilated[np + 2];
        cnt++;
      }
      const p = (y * bgW + x) * 4;
      blurH[p] = Math.round(rSum / cnt);
      blurH[p + 1] = Math.round(gSum / cnt);
      blurH[p + 2] = Math.round(bSum / cnt);
      blurH[p + 3] = 255;
    }
  }

  for (let y = 0; y < bgH; y++) {
    for (let x = 0; x < bgW; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let cnt = 0;
      for (let dy = -blurRadius; dy <= blurRadius; dy++) {
        const ny = Math.max(0, Math.min(bgH - 1, y + dy));
        const np = (ny * bgW + x) * 4;
        rSum += blurH[np];
        gSum += blurH[np + 1];
        bSum += blurH[np + 2];
        cnt++;
      }
      const p = (y * bgW + x) * 4;
      sData[p] = Math.round(rSum / cnt);
      sData[p + 1] = Math.round(gSum / cnt);
      sData[p + 2] = Math.round(bSum / cnt);
      sData[p + 3] = 255;
    }
  }
  smallCtx.putImageData(smallImg, 0, 0);

  bgCtx.imageSmoothingEnabled = true;
  bgCtx.imageSmoothingQuality = 'high';
  bgCtx.drawImage(smallCanvas, 0, 0, outW, outH);

  const origImg = origCtx.getImageData(0, 0, outW, outH);
  const bgImg = bgCtx.getImageData(0, 0, outW, outH);
  const outImg = enhCtx.createImageData(outW, outH);

  const oData = origImg.data;
  const bData = bgImg.data;
  const dData = outImg.data;
  const totalPixels = outW * outH;
  const normLum = new Uint8ClampedArray(totalPixels);

  // Illumination division (white-balance & shadow leveling) + ink preservation
  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    const bgR = Math.max(48, bData[p]);
    const bgG = Math.max(48, bData[p + 1]);
    const bgB = Math.max(48, bData[p + 2]);

    // Divide each channel by local paper background to neutralize stains, shadows, and yellowing
    let r = (oData[p] / bgR) * 244;
    let g = (oData[p + 1] / bgG) * 244;
    let b = (oData[p + 2] / bgB) * 244;

    // Gentle S-curve contrast boost so faded pencil/ballpoint Tamil strokes become crisp dark ink
    // while dirty paper smudges push cleanly to off-white
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 218) {
      r = Math.min(255, r * 1.04 + 6);
      g = Math.min(255, g * 1.04 + 6);
      b = Math.min(255, b * 1.04 + 6);
    } else if (lum < 185) {
      const factor = 0.7 + (lum / 185) * 0.28;
      r *= factor;
      g *= factor;
      b *= factor;
    }

    const cr = Math.max(0, Math.min(255, r));
    const cg = Math.max(0, Math.min(255, g));
    const cb = Math.max(0, Math.min(255, b));

    dData[p] = cr;
    dData[p + 1] = cg;
    dData[p + 2] = cb;
    dData[p + 3] = 255;
    normLum[i] = Math.round(0.299 * cr + 0.587 * cg + 0.114 * cb);
  }

  // Light 3x3 unsharp mask on luminance for razor-sharp Tamil glyph curves
  const amount = 0.65;
  for (let y = 1; y < outH - 1; y++) {
    for (let x = 1; x < outW - 1; x++) {
      const idx = y * outW + x;
      const center = normLum[idx];
      const blur =
        (normLum[idx - outW] +
          normLum[idx + outW] +
          normLum[idx - 1] +
          normLum[idx + 1] +
          center * 4) /
        8;
      const diff = (center - blur) * amount;
      const p = idx * 4;
      dData[p] = Math.max(0, Math.min(255, dData[p] + diff));
      dData[p + 1] = Math.max(0, Math.min(255, dData[p + 1] + diff));
      dData[p + 2] = Math.max(0, Math.min(255, dData[p + 2] + diff));
    }
  }

  enhCtx.putImageData(outImg, 0, 0);
  const enhancedDataUrl = enhCanvas.toDataURL('image/jpeg', 0.88);
  const enhancedBase64 = enhancedDataUrl.split(',')[1] || '';

  return {
    originalBase64,
    originalDataUrl,
    enhancedBase64,
    enhancedDataUrl,
    mimeType: 'image/jpeg',
    width: outW,
    height: outH,
  };
}

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image file'));
    };
    img.src = url;
  });
}

export function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image'));
    img.src = dataUrl;
  });
}
