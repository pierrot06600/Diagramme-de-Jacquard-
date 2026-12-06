import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeKnittingChart } from './chartAnalysis';
import { PaletteColor } from '../types/knitting';

const makePalette = (count: number): PaletteColor[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `c-${i}`,
    code: String.fromCharCode(65 + i),
    hex: `#0${i}0${i}0${i}`,
    rgb: { r: i * 30, g: i * 30, b: i * 30 },
    count: 10,
    symbolId: i,
  }));

test('analyzeKnittingChart recommends jacquard when max colors per row <= 2 and short runs', () => {
  // 6x2 grid alternating 2 colors every 2 stitches
  const indices = new Uint16Array([
    0, 0, 1, 1, 0, 0,
    1, 1, 0, 0, 1, 1,
  ]);
  const analysis = analyzeKnittingChart(indices, makePalette(2), 6, 2);
  assert.equal(analysis.totalStitches, 12);
  assert.equal(analysis.maxColorsPerRow, 2);
  assert.equal(analysis.maxRunLength, 2);
  assert.equal(analysis.recommendation, 'jacquard');
});

test('analyzeKnittingChart recommends intarsia or hybrid when rows have 4+ colors', () => {
  const indices = new Uint16Array([
    0, 0, 0, 1, 2, 3, 0, 0, 0, 0, 0, 0,
    0, 0, 1, 1, 2, 3, 3, 0, 0, 0, 0, 0,
  ]);
  const analysis = analyzeKnittingChart(indices, makePalette(4), 12, 2);
  assert.equal(analysis.maxColorsPerRow, 4);
  assert.equal(analysis.rowsWithThreePlusColors, 2);
  assert.equal(analysis.recommendation, 'intarsia');
});
