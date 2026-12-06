import {
  GridDimensions,
  PaletteColor,
  RGB,
  SamplingMode,
  StitchRatio,
} from '../types/knitting';
import { colorDistanceSq, getColorCodeLabel, rgbToHex } from './color';

export function calculateGridDimensions(
  imgWidth: number,
  imgHeight: number,
  targetCols: number,
  ratio: StitchRatio
): GridDimensions {
  const cols = Math.max(10, Math.min(200, Math.round(targetCols)));
  if (imgWidth <= 0 || imgHeight <= 0) {
    return { cols, rows: cols };
  }
  const aspect = imgHeight / imgWidth;
  // For standard stockinette jersey (4 stitches : 5 rows), rows are shorter than stitches,
  // so we need 5/4 (1.25x) as many rows to prevent vertical squashing when knitted.
  const ratioMultiplier = ratio === '4:5' ? 5 / 4 : 1;
  const rows = Math.max(1, Math.round(cols * aspect * ratioMultiplier));
  return { cols, rows };
}

/**
 * Samples raw RGBA image buffer into a cols * rows grid of RGB pixels.
 * Transparent pixels are composited onto a crisp white background (#FFFFFF).
 */
export function sampleImageGrid(
  rgbaData: Uint8ClampedArray,
  imgWidth: number,
  imgHeight: number,
  cols: number,
  rows: number,
  mode: SamplingMode
): RGB[] {
  const result: RGB[] = new Array(cols * rows);

  for (let row = 0; row < rows; row++) {
    const yStart = Math.floor((row * imgHeight) / rows);
    const yEnd = Math.max(yStart + 1, Math.floor(((row + 1) * imgHeight) / rows));

    for (let col = 0; col < cols; col++) {
      const xStart = Math.floor((col * imgWidth) / cols);
      const xEnd = Math.max(xStart + 1, Math.floor(((col + 1) * imgWidth) / cols));
      const cellIndex = row * cols + col;

      if (mode === 'nearest') {
        const cx = Math.min(imgWidth - 1, Math.floor((xStart + xEnd) / 2));
        const cy = Math.min(imgHeight - 1, Math.floor((yStart + yEnd) / 2));
        const idx = (cy * imgWidth + cx) * 4;
        result[cellIndex] = compositeOverWhite(
          rgbaData[idx],
          rgbaData[idx + 1],
          rgbaData[idx + 2],
          rgbaData[idx + 3]
        );
      } else if (mode === 'average') {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let count = 0;

        for (let y = yStart; y < yEnd; y++) {
          for (let x = xStart; x < xEnd; x++) {
            const idx = (y * imgWidth + x) * 4;
            const c = compositeOverWhite(
              rgbaData[idx],
              rgbaData[idx + 1],
              rgbaData[idx + 2],
              rgbaData[idx + 3]
            );
            sumR += c.r;
            sumG += c.g;
            sumB += c.b;
            count++;
          }
        }

        result[cellIndex] = {
          r: Math.round(sumR / count),
          g: Math.round(sumG / count),
          b: Math.round(sumB / count),
        };
      } else {
        // 'dominant': quantize into 5-bit per channel buckets (32x32x32) to pick sharpest mode color
        const buckets = new Map<
          number,
          { count: number; sumR: number; sumG: number; sumB: number }
        >();
        // Stride for very large source images so cell sampling stays fast
        const stepY = Math.max(1, Math.floor((yEnd - yStart) / 16));
        const stepX = Math.max(1, Math.floor((xEnd - xStart) / 16));

        for (let y = yStart; y < yEnd; y += stepY) {
          for (let x = xStart; x < xEnd; x += stepX) {
            const idx = (y * imgWidth + x) * 4;
            const c = compositeOverWhite(
              rgbaData[idx],
              rgbaData[idx + 1],
              rgbaData[idx + 2],
              rgbaData[idx + 3]
            );
            const key =
              ((c.r >> 3) << 10) | ((c.g >> 3) << 5) | (c.b >> 3);
            const entry = buckets.get(key);
            if (entry) {
              entry.count++;
              entry.sumR += c.r;
              entry.sumG += c.g;
              entry.sumB += c.b;
            } else {
              buckets.set(key, {
                count: 1,
                sumR: c.r,
                sumG: c.g,
                sumB: c.b,
              });
            }
          }
        }

        let bestBucket: {
          count: number;
          sumR: number;
          sumG: number;
          sumB: number;
        } | null = null;
        for (const b of buckets.values()) {
          if (!bestBucket || b.count > bestBucket.count) {
            bestBucket = b;
          }
        }

        result[cellIndex] = bestBucket
          ? {
              r: Math.round(bestBucket.sumR / bestBucket.count),
              g: Math.round(bestBucket.sumG / bestBucket.count),
              b: Math.round(bestBucket.sumB / bestBucket.count),
            }
          : { r: 255, g: 255, b: 255 };
      }
    }
  }

  return result;
}

function compositeOverWhite(r: number, g: number, b: number, a: number): RGB {
  if (a >= 250) return { r, g, b };
  const alpha = a / 255;
  return {
    r: Math.round(r * alpha + 255 * (1 - alpha)),
    g: Math.round(g * alpha + 255 * (1 - alpha)),
    b: Math.round(b * alpha + 255 * (1 - alpha)),
  };
}

/**
 * Deterministic K-Means++ quantization with farthest-first seeding and perceptual distance.
 * Preserves vibrant minority accent colors while keeping smooth clusters accurate.
 */
export function quantizeGridColors(
  pixels: RGB[],
  maxColors: number
): { palette: PaletteColor[]; indices: Uint16Array } {
  const k = Math.max(1, Math.min(16, Math.round(maxColors)));
  const total = pixels.length;

  if (total === 0) {
    return { palette: [], indices: new Uint16Array(0) };
  }

  // Deduplicate identical colors with weights for faster & cleaner K-means
  const colorMap = new Map<number, { rgb: RGB; weight: number }>();
  for (let i = 0; i < total; i++) {
    const p = pixels[i];
    const key = (p.r << 16) | (p.g << 8) | p.b;
    const existing = colorMap.get(key);
    if (existing) {
      existing.weight++;
    } else {
      colorMap.set(key, { rgb: p, weight: 1 });
    }
  }

  const uniqueColors = Array.from(colorMap.values());

  // If image already has <= k unique colors, return exact palette sorted by stitch count desc
  if (uniqueColors.length <= k) {
    uniqueColors.sort((a, b) => b.weight - a.weight);
    const keyToIndex = new Map<number, number>();
    const palette: PaletteColor[] = uniqueColors.map((entry, idx) => {
      const key = (entry.rgb.r << 16) | (entry.rgb.g << 8) | entry.rgb.b;
      keyToIndex.set(key, idx);
      return {
        id: `color-${idx}`,
        code: getColorCodeLabel(idx),
        hex: rgbToHex(entry.rgb),
        rgb: { ...entry.rgb },
        count: entry.weight,
        symbolId: idx,
      };
    });

    const indices = new Uint16Array(total);
    for (let i = 0; i < total; i++) {
      const p = pixels[i];
      const key = (p.r << 16) | (p.g << 8) | p.b;
      indices[i] = keyToIndex.get(key) ?? 0;
    }
    return { palette, indices };
  }

  // Deterministic seeding:
  // 1st centroid: most frequent unique color
  uniqueColors.sort((a, b) => b.weight - a.weight);
  const centroids: RGB[] = [{ ...uniqueColors[0].rgb }];

  // Subsequent centroids: maximize minDistance^2 * sqrt(weight) so distinct accents AND major blocks are captured
  const minDistSq = new Float64Array(uniqueColors.length);
  for (let i = 0; i < uniqueColors.length; i++) {
    minDistSq[i] = colorDistanceSq(uniqueColors[i].rgb, centroids[0]);
  }

  while (centroids.length < k) {
    let bestIdx = 0;
    let bestScore = -1;
    for (let i = 0; i < uniqueColors.length; i++) {
      const score = minDistSq[i] * Math.sqrt(uniqueColors[i].weight);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    const chosen = { ...uniqueColors[bestIdx].rgb };
    centroids.push(chosen);
    for (let i = 0; i < uniqueColors.length; i++) {
      const d = colorDistanceSq(uniqueColors[i].rgb, chosen);
      if (d < minDistSq[i]) {
        minDistSq[i] = d;
      }
    }
  }

  // K-Means iterations on weighted unique colors
  const uniqueAssignments = new Uint16Array(uniqueColors.length);
  const maxIterations = 16;

  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false;
    const sumR = new Float64Array(k);
    const sumG = new Float64Array(k);
    const sumB = new Float64Array(k);
    const weights = new Float64Array(k);

    for (let i = 0; i < uniqueColors.length; i++) {
      const c = uniqueColors[i].rgb;
      let bestCluster = 0;
      let bestDist = Infinity;
      for (let j = 0; j < k; j++) {
        const d = colorDistanceSq(c, centroids[j]);
        if (d < bestDist) {
          bestDist = d;
          bestCluster = j;
        }
      }
      if (uniqueAssignments[i] !== bestCluster) {
        uniqueAssignments[i] = bestCluster;
        changed = true;
      }
      const w = uniqueColors[i].weight;
      sumR[bestCluster] += c.r * w;
      sumG[bestCluster] += c.g * w;
      sumB[bestCluster] += c.b * w;
      weights[bestCluster] += w;
    }

    for (let j = 0; j < k; j++) {
      if (weights[j] > 0) {
        centroids[j] = {
          r: Math.round(sumR[j] / weights[j]),
          g: Math.round(sumG[j] / weights[j]),
          b: Math.round(sumB[j] / weights[j]),
        };
      }
    }

    if (!changed && iter > 0) {
      break;
    }
  }

  // Map every pixel to its nearest centroid and count final stitches
  const lookup = new Map<number, number>();
  for (let i = 0; i < uniqueColors.length; i++) {
    const c = uniqueColors[i].rgb;
    const key = (c.r << 16) | (c.g << 8) | c.b;
    lookup.set(key, uniqueAssignments[i]);
  }

  const rawCounts = new Int32Array(k);
  const rawIndices = new Uint16Array(total);
  for (let i = 0; i < total; i++) {
    const p = pixels[i];
    const key = (p.r << 16) | (p.g << 8) | p.b;
    const cluster = lookup.get(key) ?? 0;
    rawIndices[i] = cluster;
    rawCounts[cluster]++;
  }

  // Drop empty clusters if any, and sort remaining clusters by stitch count descending
  const activeClusters = centroids
    .map((rgb, idx) => ({ rgb, oldIdx: idx, count: rawCounts[idx] }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  const remap = new Uint16Array(k);
  const palette: PaletteColor[] = activeClusters.map((c, newIdx) => {
    remap[c.oldIdx] = newIdx;
    return {
      id: `color-${newIdx}-${rgbToHex(c.rgb)}`,
      code: getColorCodeLabel(newIdx),
      hex: rgbToHex(c.rgb),
      rgb: c.rgb,
      count: c.count,
      symbolId: newIdx,
    };
  });

  const indices = new Uint16Array(total);
  for (let i = 0; i < total; i++) {
    indices[i] = remap[rawIndices[i]];
  }

  return { palette, indices };
}

/**
 * Removes or merges a palette color at `removeIndex`.
 * If `explicitTargetIndex` is omitted, automatically reassigns pixels to the perceptually closest remaining color.
 */
export function mergeOrDeletePaletteColor(
  indices: Uint16Array,
  palette: PaletteColor[],
  removeIndex: number,
  explicitTargetIndex?: number
): { palette: PaletteColor[]; indices: Uint16Array } {
  if (palette.length <= 1 || removeIndex < 0 || removeIndex >= palette.length) {
    return { palette, indices };
  }

  let targetOldIndex = explicitTargetIndex;
  if (
    targetOldIndex === undefined ||
    targetOldIndex === removeIndex ||
    targetOldIndex < 0 ||
    targetOldIndex >= palette.length
  ) {
    const removedRgb = palette[removeIndex].rgb;
    let bestDist = Infinity;
    targetOldIndex = removeIndex === 0 ? 1 : 0;
    for (let i = 0; i < palette.length; i++) {
      if (i === removeIndex) continue;
      const dist = colorDistanceSq(removedRgb, palette[i].rgb);
      if (dist < bestDist) {
        bestDist = dist;
        targetOldIndex = i;
      }
    }
  }

  // Build new palette and index remapping
  const newPalette: PaletteColor[] = [];
  const oldToNew = new Uint16Array(palette.length);

  for (let i = 0; i < palette.length; i++) {
    if (i === removeIndex) continue;
    oldToNew[i] = newPalette.length;
    newPalette.push({
      ...palette[i],
      count: 0,
    });
  }
  oldToNew[removeIndex] = oldToNew[targetOldIndex];

  const newIndices = new Uint16Array(indices.length);
  for (let i = 0; i < indices.length; i++) {
    const mapped = oldToNew[indices[i]];
    newIndices[i] = mapped;
    newPalette[mapped].count++;
  }

  // Re-label codes cleanly A, B, C...
  for (let i = 0; i < newPalette.length; i++) {
    newPalette[i].code = getColorCodeLabel(i);
  }

  return { palette: newPalette, indices: newIndices };
}

export function recomputePaletteCounts(
  indices: Uint16Array,
  palette: PaletteColor[]
): PaletteColor[] {
  const counts = new Int32Array(palette.length);
  for (let i = 0; i < indices.length; i++) {
    const idx = indices[i];
    if (idx < counts.length) counts[idx]++;
  }
  return palette.map((c, idx) => ({
    ...c,
    count: counts[idx],
  }));
}
