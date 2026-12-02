import type { LanguageMode } from '../types/calendar';
import {
  SOUTH_INDIAN_HOUSES,
  type CreatedJathagamData,
  type JathagamHousePlacement,
  type SouthIndianHouseKey,
} from '../types/jathagam';

const FONT_FAMILY =
  '"Noto Sans Tamil", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';

const INK_DARK = '#5C2C0C';
const INK_BODY = '#6B3410';
const INK_MUTED = '#7F4F24';
const GRID_LINE = '#854D27';
const PAPER_BG = '#FFFFFF';
const HEADER_STRIP_BG = '#FDF8F2';
const HEADER_STRIP_BORDER = '#E7D5C0';

function sanitizeFileSlug(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return cleaned || 'tamil-jathagam';
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const cleaned = (text || '').trim();
  if (!cleaned) return ['—'];

  // Split by spaces or after commas so long comma-separated Tamil Nakshatram lists wrap gracefully
  const tokens = cleaned
    .replace(/,(?=\S)/g, ', ')
    .split(/\s+/)
    .filter(Boolean);

  const lines: string[] = [];
  let current = '';

  for (const token of tokens) {
    const candidate = current ? `${current} ${token}` : token;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = token;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : ['—'];
}

function formatPlanetLabelsForBox(
  placement: JathagamHousePlacement | undefined,
  isEn: boolean
): string[] {
  if (!placement) return [];
  const raw = isEn ? placement.planetsEn : placement.planetsTa;
  const cleaned = raw
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p) => !/^(லக்|லக்னம்|ல|lag|lagnam|asc)$/i.test(p));

  const out: string[] = [];
  if (placement.isLagnam) {
    out.push(isEn ? 'Lag' : 'லக்');
  }
  for (const p of cleaned) {
    if (!out.includes(p)) out.push(p);
  }
  return out;
}

function drawSouthIndianKattam(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  centerTitle: string,
  chart: JathagamHousePlacement[],
  isEn: boolean
) {
  const cell = size / 4;
  const byKey = new Map<SouthIndianHouseKey, JathagamHousePlacement>();
  chart.forEach((h) => byKey.set(h.houseKey, h));

  // Crisp white interior & solid brown outer frame
  ctx.save();
  ctx.fillStyle = PAPER_BG;
  ctx.fillRect(x, y, size, size);

  ctx.strokeStyle = GRID_LINE;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, size, size);

  // Draw the 12 perimeter cells
  for (const house of SOUTH_INDIAN_HOUSES) {
    const cx = x + (house.gridCol - 1) * cell;
    const cy = y + (house.gridRow - 1) * cell;
    const placed = byKey.get(house.key);
    const isLagnam = Boolean(placed?.isLagnam);

    ctx.strokeStyle = GRID_LINE;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(cx, cy, cell, cell);

    // Traditional double diagonal slash in the top-left corner of Lagnam box (matches reference sheet)
    if (isLagnam) {
      ctx.save();
      ctx.strokeStyle = '#6B2E0E';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 1, cy + 20);
      ctx.lineTo(cx + 20, cy + 1);
      ctx.moveTo(cx + 1, cy + 31);
      ctx.lineTo(cx + 31, cy + 1);
      ctx.stroke();
      ctx.restore();
    }

    // Draw planets inside box (cleanly arranged in rows of 2, matching traditional chart sheet)
    const labels = formatPlanetLabelsForBox(placed, isEn);
    if (labels.length > 0) {
      ctx.fillStyle = INK_BODY;
      const fontSize = labels.length > 4 ? 13.5 : 15.5;
      ctx.font = `600 ${fontSize}px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      const rows: string[] = [];
      let line = '';
      const maxCellTextW = cell - 20;
      for (const item of labels) {
        const next = line ? `${line} ${item}` : item;
        if (ctx.measureText(next).width <= maxCellTextW) {
          line = next;
        } else {
          if (line) rows.push(line);
          line = item;
        }
      }
      if (line) rows.push(line);

      const lineH = fontSize + 7;
      const topPad = isLagnam ? 26 : 16;
      const startY = Math.max(
        cy + topPad,
        cy + (cell - rows.length * lineH) / 2
      );
      rows.slice(0, 4).forEach((rowText, idx) => {
        ctx.fillText(rowText, cx + 12, startY + idx * lineH);
      });
    }
  }

  // Center 2x2 box border + centered bold title ("ராசி" / "நவாம்சம்")
  ctx.strokeStyle = GRID_LINE;
  ctx.lineWidth = 1.3;
  ctx.strokeRect(x + cell, y + cell, cell * 2, cell * 2);

  ctx.fillStyle = INK_DARK;
  ctx.font = `700 28px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(centerTitle, x + size / 2, y + size / 2);

  ctx.restore();
}

export async function renderCreatedJathagamCanvas(
  data: CreatedJathagamData,
  lang: LanguageMode
): Promise<{
  canvas: HTMLCanvasElement;
  logicalWidth: number;
  logicalHeight: number;
  pixelWidth: number;
  pixelHeight: number;
}> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts
    }
  }

  const isEn = lang === 'en';
  const LOGICAL_W = 1120;
  const PAD_X = 40;
  const PAD_Y = 34;
  const INNER_W = LOGICAL_W - PAD_X * 2;

  // Measure dynamic heights first on a scratch canvas
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) throw new Error('Canvas 2D context unavailable');

  const matchingLabel = isEn ? 'Matching Stars' : 'பொருந்தும் நட்சத்திரம்';
  const matchingVal = isEn ? data.matchingNakshatramsEn : data.matchingNakshatramsTa;
  mCtx.font = `500 16px ${FONT_FAMILY}`;
  const matchingColW = INNER_W - 245;
  const matchingLines = wrapTextLines(mCtx, matchingVal, matchingColW);

  const chartGap = 36;
  const chartSize = Math.floor((INNER_W - chartGap) / 2);

  const dasaText = isEn ? data.dasaBalanceEn : data.dasaBalanceTa;
  const bhavaTitle = isEn ? 'Bhava Positions' : 'பாவக மாறுதல்';
  const bhavaText = isEn ? data.bhavaChangeEn : data.bhavaChangeTa;

  mCtx.font = `500 15.5px ${FONT_FAMILY}`;
  const dasaLines = wrapTextLines(mCtx, dasaText, chartSize - 6);
  const bhavaLines = wrapTextLines(mCtx, bhavaText, chartSize - 6);
  const footerTextH = Math.max(
    dasaLines.length * 24,
    24 + bhavaLines.length * 24
  );

  // Vertical layout computation
  const titleBlockH = 44;
  const identityStripH = 42;
  const metaRowsCount = 7;
  const metaRowH = 29;
  const metaBlockH = metaRowsCount * metaRowH + 14;
  const matchingBlockH = Math.max(36, matchingLines.length * 25 + 14);
  const chartsBlockH = chartSize + 18;
  const brandFooterH = 28;

  const LOGICAL_H =
    PAD_Y +
    titleBlockH +
    identityStripH +
    metaBlockH +
    matchingBlockH +
    chartsBlockH +
    footerTextH +
    brandFooterH +
    PAD_Y;

  const SCALE = 2.5; // 2800px wide crisp 300-DPI quality for both PNG and A4 PDF
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(LOGICAL_W * SCALE);
  canvas.height = Math.round(LOGICAL_H * SCALE);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(SCALE, SCALE);

  // Crisp paper background + subtle traditional border
  ctx.fillStyle = PAPER_BG;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  ctx.strokeStyle = '#D9C2A8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, LOGICAL_W - 28, LOGICAL_H - 28);

  let y = PAD_Y;

  // 1. Centered Underlined Title ("ஜாதக விவரம்")
  const mainTitle =
    data.panchangamType === 'vakya'
      ? isEn
        ? 'Jathagam Horoscope (Vakya Panchangam)'
        : 'ஜாதக விவரம் (வாக்கிய பஞ்சாங்கம்)'
      : isEn
      ? 'Jathagam Horoscope Details'
      : 'ஜாதக விவரம்';
  ctx.fillStyle = INK_DARK;
  ctx.font = `700 26px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(mainTitle, LOGICAL_W / 2, y);

  const titleW = ctx.measureText(mainTitle).width;
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(LOGICAL_W / 2 - titleW / 2, y + 32);
  ctx.lineTo(LOGICAL_W / 2 + titleW / 2, y + 32);
  ctx.stroke();

  y += titleBlockH;

  // 2. Clean Birth Identity Strip (Name · DOB · Time · Place)
  ctx.fillStyle = HEADER_STRIP_BG;
  ctx.fillRect(PAD_X, y, INNER_W, 34);

  const genderLabel =
    data.gender === 'male'
      ? isEn
        ? 'Male'
        : 'ஆண்'
      : data.gender === 'female'
      ? isEn
        ? 'Female'
        : 'பெண்'
      : '';

  const dobFormatted = (() => {
    const parts = (data.dob || '').split('-');
    return parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : data.dob;
  })();

  const identityText = [
    `${isEn ? 'Name' : 'பெயர்'}: ${data.name}${genderLabel ? ` (${genderLabel})` : ''}`,
    `${isEn ? 'DOB' : 'பிறந்த தேதி'}: ${dobFormatted}`,
    `${isEn ? 'Time' : 'நேரம்'}: ${data.tobDisplay || data.tob}`,
    `${isEn ? 'Place' : 'இடம்'}: ${data.pob}`,
  ].join('   •   ');

  ctx.fillStyle = INK_DARK;
  ctx.font = `600 14.5px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(identityText, LOGICAL_W / 2, y + 17, INNER_W - 24);

  y += identityStripH;

  // 3. 2-Column Traditional Panchangam Table (Exact match to reference layout)
  const leftRows: Array<[string, string]> = [
    [isEn ? 'Lagnam' : 'லக்னம்', isEn ? data.lagnamEn : data.lagnamTa],
    [
      isEn ? 'Rasi - Star' : 'ராசி - நட்சத்திரம்',
      isEn ? data.rasiNakshatramEn : data.rasiNakshatramTa,
    ],
    [isEn ? 'Tamil Date' : 'தமிழ் தேதி', isEn ? data.tamilDateEn : data.tamilDateTa],
    [isEn ? 'Paksham' : 'பக்ஷம்', isEn ? data.pakshamEn : data.pakshamTa],
    [isEn ? 'Thithi' : 'திதி', isEn ? data.thithiEn : data.thithiTa],
    [isEn ? 'Yogam' : 'யோகம்', isEn ? data.yogamEn : data.yogamTa],
    [isEn ? 'Karanam' : 'கரணம்', isEn ? data.karanamEn : data.karanamTa],
  ];

  const rightRows: Array<[string, string]> = [
    [
      isEn ? 'Thithi Soonyam' : 'திதி சூன்யம்',
      isEn ? data.thithiSoonyamEn : data.thithiSoonyamTa,
    ],
    [isEn ? 'Sunrise' : 'சூர்ய உதயம்', data.sunrise],
    [isEn ? 'Sunset' : 'சூர்ய அஸ்தமனம்', data.sunset],
    [
      isEn ? 'Yogi Star' : 'யோகா நட்சத்திரம்',
      isEn ? data.yogiNakshatramEn : data.yogiNakshatramTa,
    ],
    [isEn ? 'Yogi' : 'யோகி', isEn ? data.yogiEn : data.yogiTa],
    [
      isEn ? 'Avayogi Star' : 'அவயோக நட்சத்திரம்',
      isEn ? data.avayogiNakshatramEn : data.avayogiNakshatramTa,
    ],
    [isEn ? 'Avayogi' : 'அவயோகி', isEn ? data.avayogiEn : data.avayogiTa],
  ];

  const col1X = PAD_X;
  const col1ColonX = col1X + 205;
  const col1ValX = col1ColonX + 22;

  const col2X = PAD_X + INNER_W / 2 + 12;
  const col2ColonX = col2X + 215;
  const col2ValX = col2ColonX + 22;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  for (let i = 0; i < metaRowsCount; i++) {
    const rowY = y + i * metaRowH;

    // Left pair
    ctx.fillStyle = INK_DARK;
    ctx.font = `700 16.5px ${FONT_FAMILY}`;
    ctx.fillText(leftRows[i][0], col1X, rowY);
    ctx.fillText(':', col1ColonX, rowY);
    ctx.fillStyle = INK_BODY;
    ctx.font = `500 16.5px ${FONT_FAMILY}`;
    ctx.fillText(leftRows[i][1] || '—', col1ValX, rowY, INNER_W / 2 - 235);

    // Right pair
    ctx.fillStyle = INK_DARK;
    ctx.font = `700 16.5px ${FONT_FAMILY}`;
    ctx.fillText(rightRows[i][0], col2X, rowY);
    ctx.fillText(':', col2ColonX, rowY);
    ctx.fillStyle = INK_BODY;
    ctx.font = `500 16.5px ${FONT_FAMILY}`;
    ctx.fillText(rightRows[i][1] || '—', col2ValX, rowY, INNER_W / 2 - 255);
  }

  y += metaBlockH;

  // 4. Full-width Matching Nakshatrams Row ("பொருந்தும் நட்சத்திரம் :")
  ctx.fillStyle = INK_DARK;
  ctx.font = `700 16px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(matchingLabel, col1X, y);
  ctx.fillText(':', col1ColonX, y);

  ctx.fillStyle = INK_BODY;
  ctx.font = `500 16px ${FONT_FAMILY}`;
  matchingLines.forEach((line, idx) => {
    ctx.fillText(line, col1ValX, y + idx * 25);
  });

  y += matchingBlockH;

  // 5. Side-by-Side South Indian Rasi & Navamsam 4x4 Charts
  const leftChartX = PAD_X;
  const rightChartX = PAD_X + chartSize + chartGap;

  drawSouthIndianKattam(
    ctx,
    leftChartX,
    y,
    chartSize,
    isEn ? 'Rasi' : 'ராசி',
    data.rasiChart,
    isEn
  );

  drawSouthIndianKattam(
    ctx,
    rightChartX,
    y,
    chartSize,
    isEn ? 'Navamsam' : 'நவாம்சம்',
    data.navamsamChart,
    isEn
  );

  y += chartsBlockH;

  // 6. Footer Row: Dasa Balance (left) & Bhava Change (right)
  ctx.fillStyle = INK_BODY;
  ctx.font = `600 15.5px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  dasaLines.forEach((line, idx) => {
    ctx.fillText(line, leftChartX, y + idx * 24);
  });

  ctx.fillStyle = INK_DARK;
  ctx.font = `700 15.5px ${FONT_FAMILY}`;
  ctx.fillText(bhavaTitle, rightChartX, y);
  ctx.fillStyle = INK_BODY;
  ctx.font = `500 15.5px ${FONT_FAMILY}`;
  bhavaLines.forEach((line, idx) => {
    ctx.fillText(line, rightChartX, y + 24 + idx * 24);
  });

  y += footerTextH + 10;

  // Subtle footer branding
  ctx.fillStyle = INK_MUTED;
  ctx.font = `500 12px ${FONT_FAMILY}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    isEn ? 'Sithirai Tamil Calendar · Thirukanitha Horoscope Chart' : 'சித்திரை தமிழ் நாட்காட்டி · திருக்கணித ஜாதகம்',
    LOGICAL_W - PAD_X,
    y
  );

  return {
    canvas,
    logicalWidth: LOGICAL_W,
    logicalHeight: LOGICAL_H,
    pixelWidth: canvas.width,
    pixelHeight: canvas.height,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode chart image'));
      },
      mimeType,
      quality
    );
  });
}

export async function generateCreatedJathagamPng(
  data: CreatedJathagamData,
  lang: LanguageMode
): Promise<{
  blob: Blob;
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}> {
  const { canvas, pixelWidth, pixelHeight } = await renderCreatedJathagamCanvas(data, lang);
  const blob = await canvasToBlob(canvas, 'image/png');
  const dataUrl = canvas.toDataURL('image/png');
  const filename = `jathagam-${sanitizeFileSlug(data.name)}.png`;
  return { blob, dataUrl, filename, width: pixelWidth, height: pixelHeight };
}

/**
 * Generates a real, standards-compliant PDF 1.4 binary (A4 Landscape) wrapping the
 * 300-DPI rendered Jathagam sheet so Tamil Unicode vowels & conjuncts print with 100% accuracy
 * across Chrome, Safari, Adobe Acrobat, and Android/iOS PDF viewers — with zero popups or dependencies.
 */
export async function generateCreatedJathagamPdf(
  data: CreatedJathagamData,
  lang: LanguageMode
): Promise<{ blob: Blob; filename: string }> {
  const { canvas, pixelWidth, pixelHeight } = await renderCreatedJathagamCanvas(data, lang);
  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.96);
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());

  // A4 Landscape dimensions in PDF points (1 pt = 1/72 in): 841.89 x 595.28
  const pageW = 841.89;
  const pageH = 595.28;
  const margin = 24;
  const maxDrawW = pageW - margin * 2;
  const maxDrawH = pageH - margin * 2;

  const imgRatio = pixelWidth / pixelHeight;
  let drawW = maxDrawW;
  let drawH = drawW / imgRatio;
  if (drawH > maxDrawH) {
    drawH = maxDrawH;
    drawW = drawH * imgRatio;
  }
  const offsetX = (pageW - drawW) / 2;
  const offsetY = (pageH - drawH) / 2;

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // obj 0 is free
  let bytePos = 0;

  const pushBytes = (arr: Uint8Array) => {
    chunks.push(arr);
    bytePos += arr.length;
  };
  const pushText = (str: string) => {
    pushBytes(enc.encode(str));
  };

  // PDF header with binary marker
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Object 1: Catalog
  offsets.push(bytePos);
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  offsets.push(bytePos);
  pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // Object 3: Page
  offsets.push(bytePos);
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // Object 4: JPEG Image XObject
  offsets.push(bytePos);
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText('\nendstream\nendobj\n');

  // Object 5: Content Stream placing the image cleanly centered on the A4 sheet
  const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${offsetX.toFixed(2)} ${offsetY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
  const contentBytes = enc.encode(contentStream);
  offsets.push(bytePos);
  pushText(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushText('endstream\nendobj\n');

  // Cross-reference table (exact 20-byte entries)
  const xrefOffset = bytePos;
  pushText(`xref\n0 ${offsets.length}\n`);
  pushText('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushText(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  // Combine into single Uint8Array -> Blob
  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let cursor = 0;
  for (const chunk of chunks) {
    merged.set(chunk, cursor);
    cursor += chunk.length;
  }

  const blob = new Blob([merged], { type: 'application/pdf' });
  const filename = `jathagam-${sanitizeFileSlug(data.name)}.pdf`;
  return { blob, filename };
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
