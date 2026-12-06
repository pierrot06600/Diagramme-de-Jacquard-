import { jsPDF } from 'jspdf';
import { ChartAnalysis, PaletteColor, StitchRatio } from '../types/knitting';
import { getContrastingStroke, hexToRgb } from './color';
import {
  buildPatternReadingSteps,
  buildYarnRoleEntries,
  computeMotifDimensionsCm,
  formatSpacedPatternTitle,
  PATTERN_ABBREVIATIONS,
  PatternMetadata,
  sanitizePdfText,
} from './patternSheet';

export interface ExportPatternPdfParams {
  indices: Uint16Array;
  palette: PaletteColor[];
  cols: number;
  rows: number;
  stitchRatio: StitchRatio;
  analysis: ChartAnalysis;
  meta: PatternMetadata;
  sourceThumbnailDataUrl: string | null;
  sourceAspectRatio: number; // width / height
}

/**
 * Draws a crisp vector knitting symbol inside a PDF cell or legend swatch.
 */
function drawPdfSymbol(
  doc: jsPDF,
  symbolId: number,
  x: number,
  y: number,
  w: number,
  h: number,
  strokeHex: string
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const size = Math.min(w, h) * 0.28;
  if (size < 0.35) return;

  const rgb = hexToRgb(strokeHex);
  doc.setDrawColor(rgb.r, rgb.g, rgb.b);
  doc.setFillColor(rgb.r, rgb.g, rgb.b);
  doc.setLineWidth(Math.max(0.16, Math.min(0.45, Math.min(w, h) * 0.08)));

  const id = ((symbolId % 16) + 16) % 16;

  switch (id) {
    case 0: {
      // Centered dot
      doc.circle(cx, cy, Math.max(0.28, size * 0.44), 'F');
      break;
    }
    case 1: {
      // Cross X
      doc.line(cx - size, cy - size, cx + size, cy + size);
      doc.line(cx + size, cy - size, cx - size, cy + size);
      break;
    }
    case 2: {
      // Filled triangle up
      doc.triangle(
        cx,
        cy - size,
        cx + size,
        cy + size * 0.85,
        cx - size,
        cy + size * 0.85,
        'F'
      );
      break;
    }
    case 3: {
      // Filled square
      doc.rect(cx - size * 0.85, cy - size * 0.85, size * 1.7, size * 1.7, 'F');
      break;
    }
    case 4: {
      // Filled diamond
      doc.triangle(cx, cy - size * 1.05, cx + size * 1.05, cy, cx - size * 1.05, cy, 'F');
      doc.triangle(cx, cy + size * 1.05, cx + size * 1.05, cy, cx - size * 1.05, cy, 'F');
      break;
    }
    case 5: {
      // Hollow circle
      doc.circle(cx, cy, size * 0.9, 'S');
      break;
    }
    case 6: {
      // Plus +
      doc.line(cx - size, cy, cx + size, cy);
      doc.line(cx, cy - size, cx, cy + size);
      break;
    }
    case 7: {
      // Forward slash /
      doc.line(cx - size, cy + size, cx + size, cy - size);
      break;
    }
    case 8: {
      // Filled disc
      doc.circle(cx, cy, size * 0.9, 'F');
      break;
    }
    case 9: {
      // Filled triangle down
      doc.triangle(
        cx - size,
        cy - size * 0.85,
        cx + size,
        cy - size * 0.85,
        cx,
        cy + size,
        'F'
      );
      break;
    }
    case 10: {
      // Backslash \
      doc.line(cx - size, cy - size, cx + size, cy + size);
      break;
    }
    case 11: {
      // Hollow square
      doc.rect(cx - size * 0.85, cy - size * 0.85, size * 1.7, size * 1.7, 'S');
      break;
    }
    case 12: {
      // Hollow diamond
      doc.line(cx, cy - size * 1.05, cx + size * 1.05, cy);
      doc.line(cx + size * 1.05, cy, cx, cy + size * 1.05);
      doc.line(cx, cy + size * 1.05, cx - size * 1.05, cy);
      doc.line(cx - size * 1.05, cy, cx, cy - size * 1.05);
      break;
    }
    case 13: {
      // Double bar =
      doc.line(cx - size, cy - size * 0.45, cx + size, cy - size * 0.45);
      doc.line(cx - size, cy + size * 0.45, cx + size, cy + size * 0.45);
      break;
    }
    case 14: {
      // Hollow triangle up
      doc.triangle(
        cx,
        cy - size,
        cx + size,
        cy + size * 0.85,
        cx - size,
        cy + size * 0.85,
        'S'
      );
      break;
    }
    case 15:
    default: {
      // Asterisk *
      doc.line(cx - size, cy, cx + size, cy);
      doc.line(cx, cy - size, cx, cy + size);
      doc.line(cx - size * 0.72, cy - size * 0.72, cx + size * 0.72, cy + size * 0.72);
      doc.line(cx + size * 0.72, cy - size * 0.72, cx - size * 0.72, cy + size * 0.72);
      break;
    }
  }
}

function drawThinRuleSectionHeader(
  doc: jsPDF,
  title: string,
  x: number,
  y: number,
  width: number
): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text(sanitizePdfText(title.toUpperCase()), x, y);

  doc.setDrawColor(63, 63, 70);
  doc.setLineWidth(0.3);
  doc.line(x, y + 1.8, x + width, y + 1.8);
  return y + 6;
}

function drawShadedBarHeader(
  doc: jsPDF,
  title: string,
  x: number,
  y: number,
  width: number
): number {
  doc.setFillColor(228, 228, 231); // zinc-200
  doc.rect(x, y - 3.8, width, 5.6, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text(sanitizePdfText(title.toUpperCase()), x + 2.5, y);
  return y + 5.2;
}

function drawPageFooter(doc: jsPDF, title: string, pageNum: number, totalPages: number): void {
  const pageW = 210;
  const margin = 14;
  const footerY = 284;

  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.25);
  doc.line(margin, footerY - 4, pageW - margin, footerY - 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(113, 113, 122);
  doc.text(
    sanitizePdfText(`Fiche patron générée par Maille & Diagramme  |  ${title}`),
    margin,
    footerY
  );
  doc.text(`p.${pageNum}/${totalPages}`, pageW - margin, footerY, { align: 'right' });
}

export function buildKnittingPatternPdfBlob({
  indices,
  palette,
  cols,
  rows,
  stitchRatio,
  analysis,
  meta,
  sourceThumbnailDataUrl,
  sourceAspectRatio,
}: ExportPatternPdfParams): Blob {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = 210;
  const margin = 14;
  const contentW = pageW - margin * 2; // 182mm
  const colGap = 8;
  const colW = (contentW - colGap) / 2; // 87mm
  const leftX = margin;
  const rightX = margin + colW + colGap;

  const spacedTitle = formatSpacedPatternTitle(meta.title);
  const yarnRoles = buildYarnRoleEntries(palette, analysis.totalStitches);
  const dimsCm = computeMotifDimensionsCm(cols, rows, meta.gauge);
  const readingSteps = buildPatternReadingSteps(analysis, stitchRatio);

  // =========================================================================
  // PAGE 1: FICHE PATRON & INSTRUCTIONS (Editorial 2-column Seascape layout)
  // =========================================================================
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 27);
  doc.text(sanitizePdfText(spacedTitle), pageW / 2, 18, { align: 'center', maxWidth: contentW });

  // Subtle decorative accent line under title
  doc.setDrawColor(35, 70, 110);
  doc.setLineWidth(0.5);
  doc.line(pageW / 2 - 22, 22, pageW / 2 + 22, 22);

  // --- LEFT COLUMN ---
  let leftY = 30;

  // Motif thumbnail + intro narrative side by side (like Seascape p.1)
  const thumbBoxW = 36;
  const thumbBoxH = 42;
  let introBlockBottom = leftY;

  if (sourceThumbnailDataUrl) {
    const safeAspect = Number.isFinite(sourceAspectRatio) && sourceAspectRatio > 0 ? sourceAspectRatio : 1;
    let drawW = thumbBoxW;
    let drawH = drawW / safeAspect;
    if (drawH > thumbBoxH) {
      drawH = thumbBoxH;
      drawW = drawH * safeAspect;
    }
    const imgX = leftX + (thumbBoxW - drawW) / 2;
    const imgY = leftY;

    doc.setDrawColor(212, 212, 216);
    doc.setLineWidth(0.3);
    doc.rect(leftX, leftY, thumbBoxW, drawH + 2);
    try {
      doc.addImage(sourceThumbnailDataUrl, 'JPEG', imgX, imgY + 1, drawW, drawH);
    } catch {
      // Fallback if PNG data URL
      try {
        doc.addImage(sourceThumbnailDataUrl, 'PNG', imgX, imgY + 1, drawW, drawH);
      } catch {
        // Ignore broken image gracefully
      }
    }
    introBlockBottom = Math.max(introBlockBottom, leftY + drawH + 5);
  }

  const introX = sourceThumbnailDataUrl ? leftX + thumbBoxW + 4 : leftX;
  const introW = sourceThumbnailDataUrl ? colW - thumbBoxW - 4 : colW;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(39, 39, 42);
  const introText = sanitizePdfText(
    `Ce diagramme de jacquard a été préparé sur ${cols} mailles et ${rows} rangs (${analysis.totalStitches.toLocaleString('fr-FR')} mailles au total) avec ${palette.length} couleur${palette.length > 1 ? 's' : ''}.\n\nLa grille respecte le ratio ${stitchRatio === '4:5' ? 'jersey tricot (4:5)' : 'carré (1:1)'} afin d'éviter toute déformation verticale lors du tricotage.`
  );
  const introLines = doc.splitTextToSize(introText, introW);
  doc.text(introLines, introX, leftY + 3, { lineHeightFactor: 1.38 });
  introBlockBottom = Math.max(introBlockBottom, leftY + 3 + introLines.length * 4.1 + 4);

  leftY = introBlockBottom + 4;

  // Section: LAINE & COULEURS
  leftY = drawThinRuleSectionHeader(doc, 'Laine & Couleurs', leftX, leftY, colW);

  if (meta.yarnInfo.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(63, 63, 70);
    const yarnLines = doc.splitTextToSize(sanitizePdfText(meta.yarnInfo.trim()), colW);
    doc.text(yarnLines, leftX, leftY, { lineHeightFactor: 1.35 });
    leftY += yarnLines.length * 3.8 + 3;
  }

  yarnRoles.forEach((entry) => {
    if (leftY > 258) return;
    const { roleCode, color, percentage } = entry;
    const swSize = 4.4;

    doc.setFillColor(color.rgb.r, color.rgb.g, color.rgb.b);
    doc.setDrawColor(63, 63, 70);
    doc.setLineWidth(0.25);
    doc.rect(leftX, leftY - 3.3, swSize, swSize, 'FD');

    if (meta.includeSymbolsInPdf) {
      drawPdfSymbol(
        doc,
        color.symbolId,
        leftX,
        leftY - 3.3,
        swSize,
        swSize,
        getContrastingStroke(color.rgb)
      );
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(24, 24, 27);
    doc.text(
      sanitizePdfText(`${roleCode} — Couleur ${color.code}`),
      leftX + swSize + 2.5,
      leftY
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(82, 82, 91);
    doc.text(
      sanitizePdfText(
        `${color.hex} · ${color.count.toLocaleString('fr-FR')} m. (${percentage} %)`
      ),
      leftX + colW,
      leftY,
      { align: 'right' }
    );

    leftY += 6.2;
  });

  leftY += 3;

  // Section: MATÉRIEL & TECHNIQUE
  if (leftY < 245) {
    leftY = drawThinRuleSectionHeader(doc, 'Matériel & Technique', leftX, leftY, colW);

    if (meta.needleInfo.trim()) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(24, 24, 27);
      doc.text('Aiguilles & accessoires :', leftX, leftY);
      leftY += 4;

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(63, 63, 70);
      const needleLines = doc.splitTextToSize(sanitizePdfText(meta.needleInfo.trim()), colW);
      doc.text(needleLines, leftX, leftY, { lineHeightFactor: 1.35 });
      leftY += needleLines.length * 3.8 + 3;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(24, 24, 27);
    doc.text(
      sanitizePdfText(`Technique conseillée : ${analysis.recommendationTitle}`),
      leftX,
      leftY,
      { maxWidth: colW }
    );
    leftY += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(63, 63, 70);
    const recLines = doc.splitTextToSize(sanitizePdfText(analysis.recommendationSummary), colW);
    doc.text(recLines, leftX, leftY, { lineHeightFactor: 1.36 });
  }

  // --- RIGHT COLUMN ---
  let rightY = 30;

  // Section: ÉCHANTILLON
  rightY = drawThinRuleSectionHeader(doc, 'Échantillon', rightX, rightY, colW);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(39, 39, 42);
  doc.text(
    sanitizePdfText(
      `${meta.gauge.stitchesPer10Cm} m. et ${meta.gauge.rowsPer10Cm} rangs = 10 cm en jersey.`
    ),
    rightX,
    rightY
  );
  rightY += 4.4;
  doc.setTextColor(82, 82, 91);
  doc.text(
    sanitizePdfText(
      `Taille estimée du motif : ${dimsCm.widthCm} cm (larg.) × ${dimsCm.heightCm} cm (haut.).`
    ),
    rightX,
    rightY
  );
  rightY += 7.5;

  // Section: GRILLE & COMPLEXITÉ
  rightY = drawThinRuleSectionHeader(doc, 'Grille & Repères', rightX, rightY, colW);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(39, 39, 42);
  doc.text(
    sanitizePdfText(
      `Grille : ${cols} mailles × ${rows} rangs (${analysis.totalStitches.toLocaleString('fr-FR')} m.)`
    ),
    rightX,
    rightY
  );
  rightY += 4.4;
  doc.text(
    sanitizePdfText(
      `Couleurs / rang : ${analysis.maxColorsPerRow} max (moy. ${analysis.avgColorsPerRow}) · Plus long aplat : ${analysis.maxRunLength} m.`
    ),
    rightX,
    rightY
  );
  rightY += 8;

  // Section: NOTES (shaded gray header + subtle tinted background box like Seascape p.1)
  rightY = drawShadedBarHeader(doc, 'Notes', rightX, rightY, colW);

  const notesBody = sanitizePdfText(
    meta.notes.trim() ||
      'Veillez à maintenir une tension souple sur les fils flottants à l’envers du travail. Bloquez votre ouvrage à plat après avoir rentré les fils pour révéler la régularité des mailles.'
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  const noteLines = doc.splitTextToSize(notesBody, colW - 5);
  const noteBoxH = noteLines.length * 3.8 + 4;

  doc.setFillColor(244, 244, 245); // zinc-100 subtle panel
  doc.rect(rightX, rightY - 1.5, colW, noteBoxH, 'F');
  doc.setTextColor(39, 39, 42);
  doc.text(noteLines, rightX + 2.5, rightY + 2.2, { lineHeightFactor: 1.38 });
  rightY += noteBoxH + 7;

  // Section: INSTRUCTIONS / LECTURE DU DIAGRAMME (shaded bar)
  rightY = drawShadedBarHeader(doc, 'Instructions / Lecture du diagramme', rightX, rightY, colW);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(39, 39, 42);

  readingSteps.forEach((step, idx) => {
    if (rightY > 268) return;
    const prefix = `${idx + 1}. `;
    const stepLines = doc.splitTextToSize(sanitizePdfText(prefix + step), colW);
    doc.text(stepLines, rightX, rightY, { lineHeightFactor: 1.36 });
    rightY += stepLines.length * 3.75 + 2;
  });

  drawPageFooter(doc, meta.title, 1, 2);

  // =========================================================================
  // PAGE 2: DIAGRAMME COMPLET VECTORIEL + LÉGENDE + ABRÉVIATIONS
  // =========================================================================
  doc.addPage('a4', 'portrait');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(24, 24, 27);
  doc.text(sanitizePdfText(spacedTitle), pageW / 2, 16, { align: 'center', maxWidth: contentW });

  let p2Y = 25;
  p2Y = drawShadedBarHeader(
    doc,
    `Diagramme principal (${cols} m. × ${rows} rgs)`,
    margin,
    p2Y,
    contentW
  );

  // Compute exact cell size to fit cleanly inside A4 chart zone
  const axisMarginLeft = meta.includeNumbersInPdf ? 9 : 2;
  const axisMarginRight = meta.includeNumbersInPdf ? 9 : 2;
  const axisMarginBottom = meta.includeNumbersInPdf ? 8 : 2;

  const maxChartBoxW = contentW - axisMarginLeft - axisMarginRight; // ~164mm
  const maxChartBoxH = 166; // leaves generous room at bottom for Legend & Abbreviations
  const rowFactor = stitchRatio === '4:5' ? 0.8 : 1;

  const cellW = Math.min(maxChartBoxW / Math.max(1, cols), maxChartBoxH / (Math.max(1, rows) * rowFactor));
  const cellH = cellW * rowFactor;
  const gridW = cols * cellW;
  const gridH = rows * cellH;

  // Center chart horizontally on page
  const gridLeft = margin + (contentW - gridW) / 2;
  const gridTop = p2Y + 2;

  // 1. Draw stitch cells as crisp PDF vector rectangles
  for (let r = 0; r < rows; r++) {
    const cy = gridTop + r * cellH;
    for (let c = 0; c < cols; c++) {
      const cx = gridLeft + c * cellW;
      const colorIdx = indices[r * cols + c] ?? 0;
      const color = palette[colorIdx] ?? palette[0];
      if (!color) continue;

      doc.setFillColor(color.rgb.r, color.rgb.g, color.rgb.b);
      // Tiny +0.04mm overlap prevents hairline gaps in PDF viewers when gridlines are off
      doc.rect(cx, cy, cellW + 0.04, cellH + 0.04, 'F');

      if (meta.includeSymbolsInPdf && cellW >= 1.35) {
        drawPdfSymbol(
          doc,
          color.symbolId,
          cx,
          cy,
          cellW,
          cellH,
          getContrastingStroke(color.rgb)
        );
      }
    }
  }

  // 2. Gridlines + 10-stitch / 10-row guides (counted from bottom-right)
  if (meta.includeGridInPdf) {
    // Fine inner grid
    doc.setDrawColor(90, 90, 96);
    doc.setLineWidth(0.08);
    for (let c = 1; c < cols; c++) {
      const stitchFromRight = cols - c;
      if (stitchFromRight % 10 === 0) continue;
      const x = gridLeft + c * cellW;
      doc.line(x, gridTop, x, gridTop + gridH);
    }
    for (let r = 1; r < rows; r++) {
      const rowFromBottom = rows - r;
      if (rowFromBottom % 10 === 0) continue;
      const y = gridTop + r * cellH;
      doc.line(gridLeft, y, gridLeft + gridW, y);
    }

    // Bold 10-stitch / 10-row guides
    doc.setDrawColor(24, 24, 27);
    doc.setLineWidth(0.3);
    for (let c = 1; c < cols; c++) {
      const stitchFromRight = cols - c;
      if (stitchFromRight % 10 === 0) {
        const x = gridLeft + c * cellW;
        doc.line(x, gridTop, x, gridTop + gridH);
      }
    }
    for (let r = 1; r < rows; r++) {
      const rowFromBottom = rows - r;
      if (rowFromBottom % 10 === 0) {
        const y = gridTop + r * cellH;
        doc.line(gridLeft, y, gridLeft + gridW, y);
      }
    }
  }

  // Outer chart border
  doc.setDrawColor(24, 24, 27);
  doc.setLineWidth(0.35);
  doc.rect(gridLeft, gridTop, gridW, gridH, 'S');

  // 3. Knitting numbering (bottom-to-top rows: odd right, even left; stitches right-to-left)
  if (meta.includeNumbersInPdf) {
    const fontPt = Math.max(4.5, Math.min(7.5, Math.min(cellW, cellH) * 2.1));
    doc.setFont('courier', 'bold');
    doc.setFontSize(fontPt);

    const rowStep = cellH >= 2.6 ? 1 : cellH >= 1.3 ? 5 : 10;
    const colStep = cellW >= 3.4 ? 1 : cellW >= 1.8 ? 5 : 10;

    for (let rowNum = 1; rowNum <= rows; rowNum++) {
      const shouldDraw =
        rowStep === 1 || rowNum === 1 || rowNum === rows || rowNum % rowStep === 0;
      if (!shouldDraw) continue;

      const r = rows - rowNum;
      const cy = gridTop + (r + 0.5) * cellH + fontPt * 0.12;
      if (rowNum % 2 === 1) {
        doc.setTextColor(24, 24, 27);
        doc.text(String(rowNum), gridLeft + gridW + 1.8, cy, { align: 'left' });
      } else {
        doc.setTextColor(82, 82, 91);
        doc.text(String(rowNum), gridLeft - 1.8, cy, { align: 'right' });
      }
    }

    for (let stitchNum = 1; stitchNum <= cols; stitchNum++) {
      const shouldDraw =
        colStep === 1 || stitchNum === 1 || stitchNum === cols || stitchNum % colStep === 0;
      if (!shouldDraw) continue;

      const c = cols - stitchNum;
      const cx = gridLeft + (c + 0.5) * cellW;
      if (stitchNum % 10 === 0 || stitchNum === 1) {
        doc.setTextColor(24, 24, 27);
      } else {
        doc.setTextColor(82, 82, 91);
      }
      doc.text(String(stitchNum), cx, gridTop + gridH + 3.4, { align: 'center' });
    }
  }

  // 4. Bottom 2-Column Block: LÉGENDE DES COULEURS + ABRÉVIATIONS (like Seascape p.3)
  let bottomY = Math.max(gridTop + gridH + axisMarginBottom + 5, 206);
  if (bottomY > 236) bottomY = gridTop + gridH + axisMarginBottom + 4;

  const legW = 95;
  const abbrX = margin + legW + 8;
  const abbrW = contentW - legW - 8;

  let legY = drawThinRuleSectionHeader(doc, 'Légende des couleurs & symboles', margin, bottomY, legW);
  const legCols = yarnRoles.length > 6 ? 2 : 1;
  const legItemW = legCols === 2 ? legW / 2 - 2 : legW;

  yarnRoles.forEach((entry, idx) => {
    const colIdx = legCols === 2 ? Math.floor(idx / Math.ceil(yarnRoles.length / 2)) : 0;
    const rowIdx = legCols === 2 ? idx % Math.ceil(yarnRoles.length / 2) : idx;
    const ix = margin + colIdx * (legItemW + 3);
    const iy = legY + rowIdx * 5.6;
    if (iy > 276) return;

    const sw = 4;
    doc.setFillColor(entry.color.rgb.r, entry.color.rgb.g, entry.color.rgb.b);
    doc.setDrawColor(63, 63, 70);
    doc.setLineWidth(0.2);
    doc.rect(ix, iy - 3, sw, sw, 'FD');

    drawPdfSymbol(
      doc,
      entry.color.symbolId,
      ix,
      iy - 3,
      sw,
      sw,
      getContrastingStroke(entry.color.rgb)
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(24, 24, 27);
    doc.text(
      sanitizePdfText(`${entry.roleCode} (${entry.color.code})`),
      ix + sw + 2,
      iy
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(82, 82, 91);
    const detail =
      legCols === 2
        ? `${entry.color.count} m.`
        : `${entry.color.hex} · ${entry.color.count.toLocaleString('fr-FR')} m. (${entry.percentage} %)`;
    doc.text(sanitizePdfText(detail), ix + legItemW, iy, { align: 'right' });
  });

  let abbrY = drawThinRuleSectionHeader(doc, 'Abréviations', abbrX, bottomY, abbrW);
  PATTERN_ABBREVIATIONS.forEach((item) => {
    if (abbrY > 276) return;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(24, 24, 27);
    doc.text(sanitizePdfText(`${item.abbr} :`), abbrX, abbrY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(63, 63, 70);
    const lines = doc.splitTextToSize(sanitizePdfText(item.meaning), abbrW - 18);
    doc.text(lines, abbrX + 18, abbrY, { lineHeightFactor: 1.25 });
    abbrY += lines.length * 3.4 + 1.4;
  });

  drawPageFooter(doc, meta.title, 2, 2);

  return doc.output('blob');
}
