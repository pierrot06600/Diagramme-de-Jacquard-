import { ChartAnalysis, PaletteColor, StitchRatio } from '../types/knitting';

export interface GaugeSpec {
  stitchesPer10Cm: number;
  rowsPer10Cm: number;
}

export interface PatternMetadata {
  title: string;
  yarnInfo: string;
  needleInfo: string;
  notes: string;
  gauge: GaugeSpec;
  includeSymbolsInPdf: boolean;
  includeGridInPdf: boolean;
  includeNumbersInPdf: boolean;
}

export interface YarnRoleEntry {
  roleCode: string; // CP, CC1, CC2...
  color: PaletteColor;
  percentage: number;
}

export interface PatternAbbreviation {
  abbr: string;
  meaning: string;
}

export const PATTERN_ABBREVIATIONS: PatternAbbreviation[] = [
  { abbr: 'CP', meaning: 'Couleur principale (fil de fond)' },
  { abbr: 'CC1, CC2…', meaning: 'Couleurs contrastantes du motif' },
  { abbr: 'm.', meaning: 'Maille(s)' },
  { abbr: 'rg(s)', meaning: 'Rang(s) ou tour(s)' },
  { abbr: 'End', meaning: 'Tricoter à l’endroit (côté motif)' },
  { abbr: 'Env', meaning: 'Tricoter à l’envers (retour à plat)' },
  { abbr: 'Flottant', meaning: 'Fil inactif passé sur l’envers (croiser tous les 3–5 m.)' },
  { abbr: 'Blocage', meaning: 'Mise en forme humide à plat après tricot' },
];

/**
 * Formats a pattern title in the spaced editorial style (e.g. "S E A S C A P E").
 */
export function formatSpacedPatternTitle(rawTitle: string): string {
  const cleaned = rawTitle
    .replace(/\.(png|jpe?g|webp)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toUpperCase();
  const base = cleaned || 'DIAGRAMME JACQUARD';
  return base
    .split(/\s+/)
    .map((word) => word.split('').join(' '))
    .join('   ');
}

/**
 * Maps palette index to traditional French knitting pattern yarn roles:
 * index 0 -> CP (Couleur Principale), 1 -> CC1, 2 -> CC2, etc.
 */
export function getYarnRoleCode(index: number): string {
  if (index <= 0) return 'CP';
  return `CC${index}`;
}

/**
 * Sorts/maps palette colors so the most frequent color is CP (Couleur Principale)
 * while preserving the original symbol and letter code for grid lookup.
 */
export function buildYarnRoleEntries(
  palette: PaletteColor[],
  totalStitches: number
): YarnRoleEntry[] {
  if (palette.length === 0) return [];
  const sorted = [...palette].sort((a, b) => b.count - a.count);
  return sorted.map((color, idx) => ({
    roleCode: getYarnRoleCode(idx),
    color,
    percentage: totalStitches > 0 ? Number(((color.count / totalStitches) * 100).toFixed(1)) : 0,
  }));
}

/**
 * Computes estimated finished motif dimensions in cm from stitch/row count and gauge.
 */
export function computeMotifDimensionsCm(
  cols: number,
  rows: number,
  gauge: GaugeSpec
): { widthCm: number; heightCm: number } {
  const safeStitches = Math.max(1, gauge.stitchesPer10Cm);
  const safeRows = Math.max(1, gauge.rowsPer10Cm);
  return {
    widthCm: Number(((cols / safeStitches) * 10).toFixed(1)),
    heightCm: Number(((rows / safeRows) * 10).toFixed(1)),
  };
}

/**
 * Builds structured reading instructions tailored to the chart dimensions and stitch ratio.
 */
export function buildPatternReadingSteps(
  analysis: ChartAnalysis,
  stitchRatio: StitchRatio
): string[] {
  const steps = [
    `Monter ou préparer ${analysis.cols} mailles pour la largeur complète du motif (${analysis.rows} rangs au total).`,
    'Lire la grille de bas en haut, en commençant au rang 1 (en bas à droite).',
    'En aller-retour (à plat) : tricoter les rangs impairs (numérotés à droite, côté endroit) de droite à gauche en jersey endroit ; tricoter les rangs pairs (numérotés à gauche, côté envers) de gauche à droite à l’envers.',
    'En circulaire (en rond) : tous les tours sont sur l’endroit et se lisent systématiquement de droite à gauche.',
    'Croiser les fils flottants sur l’envers toutes les 3 à 5 mailles pour préserver la souplesse du tricot.',
  ];
  if (stitchRatio === '4:5') {
    steps.push(
      'Les proportions 4:5 de la grille sont déjà calibrées pour un jersey standard (ex. 24 m. × 30 rgs = 10 cm).'
    );
  }
  return steps;
}

/**
 * Normalizes strings for standard PDF WinAnsiEncoding (cp1252) fonts
 * so no unsupported Unicode arrows/superscripts render as garbled glyphs.
 */
export function sanitizePdfText(input: string): string {
  return input
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u1d49/g, 'e')
    .replace(/\u202f/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...');
}
