import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildYarnRoleEntries,
  computeMotifDimensionsCm,
  formatSpacedPatternTitle,
  getYarnRoleCode,
  sanitizePdfText,
} from './patternSheet';
import { PaletteColor } from '../types/knitting';

test('formatSpacedPatternTitle formats filenames and spaces uppercase letters', () => {
  assert.equal(
    formatSpacedPatternTitle('Renard_nordique.jpg'),
    'R E N A R D   N O R D I Q U E'
  );
  assert.equal(formatSpacedPatternTitle('   '), 'D I A G R A M M E   J A C Q U A R D');
});

test('getYarnRoleCode and buildYarnRoleEntries assign CP to dominant yarn color', () => {
  assert.equal(getYarnRoleCode(0), 'CP');
  assert.equal(getYarnRoleCode(1), 'CC1');
  assert.equal(getYarnRoleCode(2), 'CC2');

  const palette: PaletteColor[] = [
    { id: '1', code: 'A', hex: '#D97706', rgb: { r: 217, g: 119, b: 6 }, count: 200, symbolId: 0 },
    { id: '2', code: 'B', hex: '#FFFFFF', rgb: { r: 255, g: 255, b: 255 }, count: 800, symbolId: 1 },
  ];
  const entries = buildYarnRoleEntries(palette, 1000);
  assert.equal(entries[0].roleCode, 'CP');
  assert.equal(entries[0].color.code, 'B');
  assert.equal(entries[0].percentage, 80);
  assert.equal(entries[1].roleCode, 'CC1');
  assert.equal(entries[1].percentage, 20);
});

test('computeMotifDimensionsCm calculates finished size from gauge', () => {
  const dims = computeMotifDimensionsCm(60, 75, {
    stitchesPer10Cm: 24,
    rowsPer10Cm: 30,
  });
  assert.deepEqual(dims, { widthCm: 25, heightCm: 25 });
});

test('sanitizePdfText converts unsupported arrows and non-breaking spaces for WinAnsi PDF fonts', () => {
  assert.equal(
    sanitizePdfText('droite → gauche · 3ᵉ couleur\u202f!'),
    'droite -> gauche · 3e couleur !'
  );
});
