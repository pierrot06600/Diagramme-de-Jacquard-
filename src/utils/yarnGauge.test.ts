import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGauge10x10,
  calculateMetersPer100g,
  classifyYarnCategory,
  estimateYarnConsumption,
} from './yarnGauge';

test('calculateMetersPer100g and classifyYarnCategory categorize standard yarns accurately', () => {
  assert.equal(calculateMetersPer100g(238, 100), 238);
  assert.equal(calculateMetersPer100g(125, 50), 250);
  assert.equal(classifyYarnCategory(238), 'DK (Double Knit)');
  assert.equal(classifyYarnCategory(400), 'Fingering');
  assert.equal(classifyYarnCategory(100), 'Bulky (Épaisse)');
});

test('calculateGauge10x10 responds monotonically to needle size and yarn weight', () => {
  const dk4mm = calculateGauge10x10({
    yarnType: 'merino',
    lengthMeters: 238,
    weightGrams: 100,
    needleMm: 4,
  });
  assert.ok(dk4mm.stitchesPer10Cm >= 22 && dk4mm.stitchesPer10Cm <= 25);
  assert.ok(dk4mm.rowsPer10Cm >= 28 && dk4mm.rowsPer10Cm <= 32);

  // Larger needles yield looser gauge (fewer stitches per 10 cm)
  const dk55mm = calculateGauge10x10({
    yarnType: 'merino',
    lengthMeters: 238,
    weightGrams: 100,
    needleMm: 5.5,
  });
  assert.ok(dk55mm.stitchesPer10Cm < dk4mm.stitchesPer10Cm);

  // Thicker bulky yarn on 6.5mm yields much fewer stitches than fingering on 3mm
  const bulky = calculateGauge10x10({
    yarnType: 'merino',
    lengthMeters: 100,
    weightGrams: 100,
    needleMm: 6.5,
  });
  const fingering = calculateGauge10x10({
    yarnType: 'merino',
    lengthMeters: 400,
    weightGrams: 100,
    needleMm: 3,
  });
  assert.ok(bulky.stitchesPer10Cm < 18);
  assert.ok(fingering.stitchesPer10Cm > 26);
});

test('estimateYarnConsumption computes non-zero meters, grams, and skeins', () => {
  const specs = { yarnType: 'merino' as const, lengthMeters: 238, weightGrams: 100, needleMm: 4 };
  const gauge = calculateGauge10x10(specs);
  const est = estimateYarnConsumption(4500, gauge, specs);
  assert.ok(est.meters > 30);
  assert.ok(est.grams >= 10);
  assert.ok(est.skeins >= 1);
});
