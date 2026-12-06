import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBlankChart,
  resizeBlankChartGrid,
  resizeBlankChartPalette,
} from './blankChart';

test('createBlankChart initializes background color A with full stitch count', () => {
  const { palette, indices } = createBlankChart(10, 12, 4);
  assert.equal(palette.length, 4);
  assert.equal(indices.length, 120);
  assert.equal(palette[0].count, 120);
  assert.equal(palette[1].count, 0);
  assert.deepEqual(
    palette.map((c) => c.code),
    ['A', 'B', 'C', 'D']
  );
});

test('resizeBlankChartPalette preserves painted stitches when expanding or shrinking', () => {
  const base = createBlankChart(4, 4, 3);
  base.indices[0] = 2; // painted with C
  base.indices[1] = 1; // painted with B

  const expanded = resizeBlankChartPalette(base.indices, base.palette, 5);
  assert.equal(expanded.palette.length, 5);
  assert.equal(expanded.indices[0], 2);
  assert.equal(expanded.indices[1], 1);

  const shrunk = resizeBlankChartPalette(expanded.indices, expanded.palette, 2);
  assert.equal(shrunk.palette.length, 2);
  assert.ok(shrunk.indices[0] < 2);
  assert.equal(shrunk.indices[1], 1);
});

test('resizeBlankChartGrid preserves bottom-anchored artwork when dimensions change', () => {
  const base = createBlankChart(4, 4, 2);
  // Paint bottom-left corner (row 3, col 0)
  base.indices[3 * 4 + 0] = 1;
  const resized = resizeBlankChartGrid(base.indices, 4, 4, 6, 6, base.palette);
  // Bottom row is index 5, horizontal offset is +1
  assert.equal(resized.indices[5 * 6 + 1], 1);
  assert.equal(resized.palette[1].count, 1);
  assert.equal(resized.palette[0].count, 35);
});
