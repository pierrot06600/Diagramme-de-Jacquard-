import { PaletteColor, StitchRatio } from '../types/knitting';
import { getContrastingStroke } from './color';
import { drawCanvasSymbol } from './symbols';

export interface RenderChartParams {
  canvas: HTMLCanvasElement;
  indices: Uint16Array;
  palette: PaletteColor[];
  cols: number;
  rows: number;
  stitchRatio: StitchRatio;
  cellWidth: number;
  showGrid: boolean;
  showNumbers: boolean;
  showSymbols: boolean;
  includeLegend?: boolean;
  title?: string;
  pixelRatio?: number;
}

export interface ChartLayoutMetrics {
  marginLeft: number;
  marginRight: number;
  marginTop: number;
  marginBottom: number;
  cellWidth: number;
  cellHeight: number;
  gridWidth: number;
  gridHeight: number;
  totalWidth: number;
  totalHeight: number;
}

export function computeChartMetrics(
  cols: number,
  rows: number,
  cellWidth: number,
  stitchRatio: StitchRatio,
  showNumbers: boolean,
  includeLegend: boolean,
  paletteLength: number
): ChartLayoutMetrics {
  const cellHeight = stitchRatio === '4:5' ? cellWidth * 0.8 : cellWidth;
  const gridWidth = cols * cellWidth;
  const gridHeight = rows * cellHeight;

  const sideMargin = showNumbers ? Math.max(34, Math.round(cellWidth * 1.6)) : 16;
  const marginLeft = includeLegend ? Math.max(40, sideMargin) : sideMargin;
  const marginRight = includeLegend ? Math.max(40, sideMargin) : sideMargin;
  const headerHeight = includeLegend ? 68 : 16;
  const marginTop = showNumbers ? headerHeight + 10 : headerHeight;
  const bottomAxisHeight = showNumbers ? Math.max(30, Math.round(cellWidth * 1.3)) : 16;

  let legendHeight = 0;
  if (includeLegend && paletteLength > 0) {
    const itemsPerRow = Math.max(2, Math.min(4, Math.floor((gridWidth + marginLeft + marginRight - 48) / 210)));
    const legendRows = Math.ceil(paletteLength / itemsPerRow);
    legendHeight = 56 + legendRows * 46 + 24;
  }

  const marginBottom = bottomAxisHeight + legendHeight;

  return {
    marginLeft,
    marginRight,
    marginTop,
    marginBottom,
    cellWidth,
    cellHeight,
    gridWidth,
    gridHeight,
    totalWidth: marginLeft + gridWidth + marginRight,
    totalHeight: marginTop + gridHeight + marginBottom,
  };
}

export function renderKnittingChartCanvas({
  canvas,
  indices,
  palette,
  cols,
  rows,
  stitchRatio,
  cellWidth,
  showGrid,
  showNumbers,
  showSymbols,
  includeLegend = false,
  title = 'Diagramme de jacquard',
  pixelRatio = 1,
}: RenderChartParams): ChartLayoutMetrics {
  const metrics = computeChartMetrics(
    cols,
    rows,
    cellWidth,
    stitchRatio,
    showNumbers,
    includeLegend,
    palette.length
  );

  const dpr = Math.max(1, pixelRatio);
  canvas.width = Math.round(metrics.totalWidth * dpr);
  canvas.height = Math.round(metrics.totalHeight * dpr);
  canvas.style.width = `${metrics.totalWidth}px`;
  canvas.style.height = `${metrics.totalHeight}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return metrics;

  ctx.save();
  ctx.scale(dpr, dpr);

  // Clean paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, metrics.totalWidth, metrics.totalHeight);

  const { marginLeft, marginRight, marginTop, cellHeight, gridWidth, gridHeight } = metrics;

  // Export header title & specs
  if (includeLegend) {
    ctx.fillStyle = '#18181B';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, marginLeft, 22);

    ctx.fillStyle = '#52525B';
    ctx.font = '500 12px "DM Sans", system-ui, sans-serif';
    const ratioLabel = stitchRatio === '4:5' ? 'Jersey tricot (4:5)' : 'Mailles carrées (1:1)';
    const totalStitches = (cols * rows).toLocaleString('fr-FR');
    ctx.fillText(
      `${cols} mailles × ${rows} rangs · ${totalStitches} mailles · ${palette.length} couleurs · ${ratioLabel}`,
      marginLeft,
      48
    );
  }

  // 1. Draw stitch cells
  for (let r = 0; r < rows; r++) {
    const y = marginTop + r * cellHeight;
    for (let c = 0; c < cols; c++) {
      const x = marginLeft + c * cellWidth;
      const colorIdx = indices[r * cols + c] ?? 0;
      const color = palette[colorIdx] ?? palette[0];
      if (!color) continue;

      ctx.fillStyle = color.hex;
      // +0.4 overlap avoids hairline white anti-aliasing seams when gridlines are hidden
      ctx.fillRect(x, y, cellWidth + 0.4, cellHeight + 0.4);

      if (showSymbols && cellWidth >= 8) {
        const stroke = getContrastingStroke(color.rgb);
        drawCanvasSymbol(ctx, color.symbolId, x, y, cellWidth, cellHeight, stroke);
      }
    }
  }

  // 2. Draw stitch gridlines and 10-stitch reading guides (counted from bottom-right!)
  if (showGrid) {
    // Fine inner grid
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.22)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let c = 1; c < cols; c++) {
      const stitchFromRight = cols - c;
      if (stitchFromRight % 10 === 0) continue;
      const x = Math.round(marginLeft + c * cellWidth) + 0.5;
      ctx.moveTo(x, marginTop);
      ctx.lineTo(x, marginTop + gridHeight);
    }
    for (let r = 1; r < rows; r++) {
      const rowFromBottom = rows - r;
      if (rowFromBottom % 10 === 0) continue;
      const y = Math.round(marginTop + r * cellHeight) + 0.5;
      ctx.moveTo(marginLeft, y);
      ctx.lineTo(marginLeft + gridWidth, y);
    }
    ctx.stroke();

    // Bold 10-stitch / 10-row guides counted from right & bottom
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.72)';
    ctx.lineWidth = Math.max(1.5, Math.min(2.4, cellWidth * 0.08));
    ctx.beginPath();
    for (let c = 1; c < cols; c++) {
      const stitchFromRight = cols - c;
      if (stitchFromRight % 10 === 0) {
        const x = Math.round(marginLeft + c * cellWidth) + 0.5;
        ctx.moveTo(x, marginTop);
        ctx.lineTo(x, marginTop + gridHeight);
      }
    }
    for (let r = 1; r < rows; r++) {
      const rowFromBottom = rows - r;
      if (rowFromBottom % 10 === 0) {
        const y = Math.round(marginTop + r * cellHeight) + 0.5;
        ctx.moveTo(marginLeft, y);
        ctx.lineTo(marginLeft + gridWidth, y);
      }
    }
    ctx.stroke();
  }

  // Crisp outer chart border
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    Math.round(marginLeft) + 0.5,
    Math.round(marginTop) + 0.5,
    Math.round(gridWidth),
    Math.round(gridHeight)
  );

  // 3. Knitting numbering (bottom-to-top rows: odd right, even left; right-to-left stitches at bottom)
  if (showNumbers) {
    const fontSize = Math.max(9, Math.min(12, Math.floor(Math.min(cellWidth, cellHeight) * 0.68)));
    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillStyle = '#27272A';

    // Determine label intervals so digits never overlap
    const rowStep = cellHeight >= 14 ? 1 : cellHeight >= 7 ? 5 : 10;
    const colStep = cellWidth >= 22 ? 1 : cellWidth >= 11 ? 5 : 10;

    // Row numbers (1 at bottom -> rows at top)
    ctx.textBaseline = 'middle';
    for (let rowNum = 1; rowNum <= rows; rowNum++) {
      const shouldDraw =
        rowStep === 1 || rowNum === 1 || rowNum === rows || rowNum % rowStep === 0;
      if (!shouldDraw) continue;

      const r = rows - rowNum;
      const cy = marginTop + (r + 0.5) * cellHeight;
      const isOdd = rowNum % 2 === 1;

      if (isOdd) {
        // Odd rows (endroit) on the RIGHT
        ctx.textAlign = 'left';
        ctx.fillStyle = '#18181B';
        ctx.fillText(String(rowNum), marginLeft + gridWidth + 8, cy);
      } else {
        // Even rows (envers) on the LEFT
        ctx.textAlign = 'right';
        ctx.fillStyle = '#52525B';
        ctx.fillText(String(rowNum), marginLeft - 8, cy);
      }
    }

    // Stitch numbers along the bottom (1 at right -> cols at left)
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    for (let stitchNum = 1; stitchNum <= cols; stitchNum++) {
      const shouldDraw =
        colStep === 1 || stitchNum === 1 || stitchNum === cols || stitchNum % colStep === 0;
      if (!shouldDraw) continue;

      const c = cols - stitchNum;
      const cx = marginLeft + (c + 0.5) * cellWidth;
      ctx.fillStyle = stitchNum % 10 === 0 || stitchNum === 1 ? '#18181B' : '#52525B';
      ctx.fillText(String(stitchNum), cx, marginTop + gridHeight + 8);
    }
  }

  // 4. Automatic color legend at the bottom (used in high-res PNG export)
  if (includeLegend && palette.length > 0) {
    const bottomAxisHeight = showNumbers ? Math.max(30, Math.round(cellWidth * 1.3)) : 16;
    const legendStartY = marginTop + gridHeight + bottomAxisHeight + 16;

    // Divider line
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(marginLeft, legendStartY - 8);
    ctx.lineTo(metrics.totalWidth - marginRight, legendStartY - 8);
    ctx.stroke();

    ctx.fillStyle = '#18181B';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Légende des couleurs', marginLeft, legendStartY + 4);

    const availableWidth = metrics.totalWidth - marginLeft - marginRight;
    const itemsPerRow = Math.max(2, Math.min(4, Math.floor(availableWidth / 210)));
    const colWidth = availableWidth / itemsPerRow;

    palette.forEach((color, idx) => {
      const row = Math.floor(idx / itemsPerRow);
      const col = idx % itemsPerRow;
      const ix = marginLeft + col * colWidth;
      const iy = legendStartY + 30 + row * 46;

      // Swatch box
      const swatchSize = 28;
      ctx.fillStyle = color.hex;
      ctx.fillRect(ix, iy, swatchSize, swatchSize);
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = 1;
      ctx.strokeRect(ix + 0.5, iy + 0.5, swatchSize, swatchSize);

      if (showSymbols) {
        drawCanvasSymbol(
          ctx,
          color.symbolId,
          ix,
          iy,
          swatchSize,
          swatchSize,
          getContrastingStroke(color.rgb)
        );
      }

      // Label & counts
      ctx.fillStyle = '#18181B';
      ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`Couleur ${color.code}`, ix + swatchSize + 10, iy + 1);

      ctx.fillStyle = '#52525B';
      ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(
        `${color.hex} · ${color.count.toLocaleString('fr-FR')} m.`,
        ix + swatchSize + 10,
        iy + 16
      );
    });
  }

  ctx.restore();
  return metrics;
}
