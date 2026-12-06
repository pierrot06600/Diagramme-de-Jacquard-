import { PaletteColor } from '../types/knitting';
import { colorDistanceSq, getColorCodeLabel, hexToRgb } from './color';
import { recomputePaletteCounts } from './quantize';

const DEFAULT_BLANK_COLORS: string[] = [
  '#FAF2DC', // A: Écru (fond)
  '#192D52', // B: Bleu marine
  '#A61947', // C: Rouge garance
  '#6B8F71', // D: Vert sauge
  '#C78D2E', // E: Ocre doré
  '#27272A', // F: Anthracite
  '#B85038', // G: Terracotta
  '#6B92B0', // H: Bleu glacier
  '#D8A48F', // I: Bois de rose
  '#3F5E4D', // J: Sapin
  '#7D4E57', // K: Prune
  '#E6C775', // L: Miel
  '#4A4E69', // M: Ardoise
  '#9A8C98', // N: Bruyère
  '#C9ADA7', // O: Lin rosé
  '#111827', // P: Noir profond
];

function makePaletteEntry(index: number, hex: string, count: number): PaletteColor {
  const upperHex = hex.toUpperCase();
  return {
    id: `blank-c-${index}`,
    code: getColorCodeLabel(index),
    hex: upperHex,
    rgb: hexToRgb(upperHex),
    count,
    symbolId: index % 16,
  };
}

export function createBlankChart(
  cols: number,
  rows: number,
  colorCount: number
): { palette: PaletteColor[]; indices: Uint16Array } {
  const safeCount = Math.max(2, Math.min(16, Math.round(colorCount)));
  const total = Math.max(0, cols * rows);
  const indices = new Uint16Array(total); // all 0 -> Couleur A (background)

  const palette: PaletteColor[] = Array.from({ length: safeCount }, (_, i) =>
    makePaletteEntry(i, DEFAULT_BLANK_COLORS[i % DEFAULT_BLANK_COLORS.length], i === 0 ? total : 0)
  );

  return { palette, indices };
}

export function resizeBlankChartPalette(
  indices: Uint16Array,
  currentPalette: PaletteColor[],
  targetColorCount: number
): { palette: PaletteColor[]; indices: Uint16Array } {
  const safeCount = Math.max(2, Math.min(16, Math.round(targetColorCount)));
  if (currentPalette.length === 0) {
    return {
      palette: Array.from({ length: safeCount }, (_, i) =>
        makePaletteEntry(i, DEFAULT_BLANK_COLORS[i % DEFAULT_BLANK_COLORS.length], i === 0 ? indices.length : 0)
      ),
      indices: new Uint16Array(indices),
    };
  }

  if (safeCount === currentPalette.length) {
    return { palette: currentPalette, indices };
  }

  if (safeCount > currentPalette.length) {
    const usedHexes = new Set(currentPalette.map((c) => c.hex.toUpperCase()));
    const nextPalette = [...currentPalette];
    for (let i = currentPalette.length; i < safeCount; i++) {
      const candidate =
        DEFAULT_BLANK_COLORS.find((hex) => !usedHexes.has(hex.toUpperCase())) ??
        DEFAULT_BLANK_COLORS[i % DEFAULT_BLANK_COLORS.length];
      usedHexes.add(candidate.toUpperCase());
      nextPalette.push(makePaletteEntry(i, candidate, 0));
    }
    return { palette: nextPalette, indices };
  }

  // Shrinking palette: remap stitches on trimmed indices >= safeCount to nearest kept color
  const kept = currentPalette.slice(0, safeCount).map((c, idx) => ({
    ...c,
    code: getColorCodeLabel(idx),
  }));

  const remap = new Uint16Array(currentPalette.length);
  for (let i = 0; i < currentPalette.length; i++) {
    if (i < safeCount) {
      remap[i] = i;
    } else {
      const removedRgb = currentPalette[i].rgb;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let k = 0; k < kept.length; k++) {
        const d = colorDistanceSq(removedRgb, kept[k].rgb);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = k;
        }
      }
      remap[i] = bestIdx;
    }
  }

  const nextIndices = new Uint16Array(indices.length);
  for (let i = 0; i < indices.length; i++) {
    const oldIdx = indices[i];
    nextIndices[i] = oldIdx < remap.length ? remap[oldIdx] : 0;
  }

  return {
    palette: recomputePaletteCounts(nextIndices, kept),
    indices: nextIndices,
  };
}

export function resizeBlankChartGrid(
  oldIndices: Uint16Array,
  oldCols: number,
  oldRows: number,
  newCols: number,
  newRows: number,
  palette: PaletteColor[]
): { palette: PaletteColor[]; indices: Uint16Array } {
  const nextIndices = new Uint16Array(Math.max(0, newCols * newRows));
  if (oldIndices.length === oldCols * oldRows && oldCols > 0 && oldRows > 0) {
    // Preserve artwork centered horizontally and anchored at bottom (row 1)
    const colOffset = Math.floor((newCols - oldCols) / 2);
    const copyCols = Math.min(oldCols, newCols);
    const copyRows = Math.min(oldRows, newRows);

    for (let rFromBottom = 0; rFromBottom < copyRows; rFromBottom++) {
      const oldR = oldRows - 1 - rFromBottom;
      const newR = newRows - 1 - rFromBottom;
      for (let i = 0; i < copyCols; i++) {
        const oldC = colOffset < 0 ? i - colOffset : i;
        const newC = colOffset > 0 ? i + colOffset : i;
        if (oldC >= 0 && oldC < oldCols && newC >= 0 && newC < newCols) {
          nextIndices[newR * newCols + newC] = oldIndices[oldR * oldCols + oldC];
        }
      }
    }
  }

  return {
    palette: recomputePaletteCounts(nextIndices, palette),
    indices: nextIndices,
  };
}
