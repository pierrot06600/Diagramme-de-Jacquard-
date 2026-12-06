import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGridDimensions,
  mergeOrDeletePaletteColor,
  quantizeGridColors,
  sampleImageGrid,
} from './quantize';
import { hexToRgb, rgbToHex } from './color';

test('calculateGridDimensions preserves square 1:1 ratio', () => {
  const dims = calculateGridDimensions(800, 800, 60, '1:1');
  assert.deepEqual(dims, { cols: 60, rows: 60 });
});

test('calculateGridDimensions adjusts rows for 4:5 knitting gauge so motif is not squashed', () => {
  // Square image with 4:5 stitch gauge (4 stitches = 5 rows) should produce 75 rows for 60 cols
  const dims = calculateGridDimensions(1000, 1000, 60, '4:5');
  assert.deepEqual(dims, { cols: 60, rows: 75 });
});

test('sampleImageGrid supports average, dominant, and nearest sampling', () => {
  // 2x2 image: top-left red, others blue -> 1x1 grid
  const rgba = new Uint8ClampedArray([
    255, 0, 0, 255,
    0, 0, 255, 255,
    0, 0, 255, 255,
    0, 0, 255, 255,
  ]);

  const avg = sampleImageGrid(rgba, 2, 2, 1, 1, 'average');
  assert.equal(avg.length, 1);
  assert.ok(avg[0].r > 50 && avg[0].r < 80);
  assert.ok(avg[0].b > 180);

  const dom = sampleImageGrid(rgba, 2, 2, 1, 1, 'dominant');
  assert.deepEqual(dom[0], { r: 0, g: 0, b: 255 });

  const nearest = sampleImageGrid(rgba, 2, 2, 2, 2, 'nearest');
  assert.equal(nearest.length, 4);
  assert.deepEqual(nearest[0], { r: 255, g: 0, b: 0 });
  assert.deepEqual(nearest[3], { r: 0, g: 0, b: 255 });
});

test('quantizeGridColors reduces colors deterministically and counts stitches', () => {
  const pixels = [
    { r: 250, g: 10, b: 10 },
    { r: 252, g: 12, b: 12 },
    { r: 248, g: 8, b: 8 },
    { r: 10, g: 20, b: 240 },
    { r: 12, g: 22, b: 242 },
    { r: 245, g: 245, b: 245 },
  ];

  const { palette, indices } = quantizeGridColors(pixels, 3);
  assert.equal(palette.length, 3);
  assert.equal(indices.length, 6);
  const totalCount = palette.reduce((acc, p) => acc + p.count, 0);
  assert.equal(totalCount, 6);
  assert.equal(palette[0].code, 'A');
  assert.equal(palette[1].code, 'B');
  assert.equal(palette[2].code, 'C');
});

test('mergeOrDeletePaletteColor reassigns deleted color to nearest remaining color', () => {
  const pixels = [
    { r: 255, g: 0, b: 0 },
    { r: 255, g: 0, b: 0 },
    { r: 220, g: 30, b: 30 }, // slightly different red
    { r: 0, g: 0, b: 255 },
  ];
  const { palette, indices } = quantizeGridColors(pixels, 3);
  assert.equal(palette.length, 3);

  // Find index of dark red (#DC1E1E)
  const removeIdx = palette.findIndex((p) => p.hex === '#DC1E1E');
  assert.ok(removeIdx !== -1);

  const merged = mergeOrDeletePaletteColor(indices, palette, removeIdx);
  assert.equal(merged.palette.length, 2);
  const redEntry = merged.palette.find((p) => p.hex === '#FF0000');
  assert.ok(redEntry);
  assert.equal(redEntry.count, 3);
  assert.deepEqual(
    merged.palette.map((p) => p.code),
    ['A', 'B']
  );
});

test('rgbToHex and hexToRgb round-trip accurately', () => {
  const hex = rgbToHex({ r: 35, g: 70, b: 110 });
  assert.equal(hex, '#23466E');
  assert.deepEqual(hexToRgb(hex), { r: 35, g: 70, b: 110 });
});
