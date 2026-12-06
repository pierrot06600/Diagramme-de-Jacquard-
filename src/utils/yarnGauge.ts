import { CalculatedGauge, YarnSpecs, YarnType } from '../types/knitting';

export interface YarnTypeOption {
  id: YarnType;
  label: string;
  stitchFactor: number;
  rowFactor: number;
}

export const YARN_TYPE_OPTIONS: YarnTypeOption[] = [
  { id: 'merino', label: 'Mérinos / Laine lisse', stitchFactor: 1.02, rowFactor: 1.02 },
  { id: 'cotton', label: 'Coton / Lin', stitchFactor: 1.04, rowFactor: 1.05 },
  { id: 'alpaca', label: 'Alpaga / Mohair', stitchFactor: 0.96, rowFactor: 0.97 },
  { id: 'tweed', label: 'Laine tweed / Rustique', stitchFactor: 1.0, rowFactor: 1.02 },
  { id: 'acrylic', label: 'Acrylique / Mélange', stitchFactor: 1.0, rowFactor: 1.0 },
];

export function calculateMetersPer100g(lengthMeters: number, weightGrams: number): number {
  const safeLength = Math.max(10, lengthMeters);
  const safeWeight = Math.max(5, weightGrams);
  return Math.round((safeLength / safeWeight) * 100);
}

export function classifyYarnCategory(metersPer100g: number): string {
  if (metersPer100g >= 550) return 'Dentelle (Lace)';
  if (metersPer100g >= 350) return 'Fingering';
  if (metersPer100g >= 260) return 'Sport';
  if (metersPer100g >= 190) return 'DK (Double Knit)';
  if (metersPer100g >= 130) return 'Worsted / Aran';
  if (metersPer100g >= 80) return 'Bulky (Épaisse)';
  return 'Super Bulky';
}

/**
 * Estimates a 10x10 cm jersey knitting gauge (stitches & rows) from yarn weight,
 * yardage, fiber type, and needle diameter (mm).
 */
export function calculateGauge10x10(specs: YarnSpecs): CalculatedGauge {
  const metersPer100g = calculateMetersPer100g(specs.lengthMeters, specs.weightGrams);
  const weightCategory = classifyYarnCategory(metersPer100g);

  const safeNeedle = Math.max(1.5, Math.min(20, specs.needleMm));
  const typeOpt =
    YARN_TYPE_OPTIONS.find((t) => t.id === specs.yarnType) ?? YARN_TYPE_OPTIONS[0];

  // Empirical calibration combining needle diameter and yarn thickness (m/100g)
  const needleStitches = 76 / Math.pow(safeNeedle, 0.85);
  const yarnStitches = 1.48 * Math.sqrt(metersPer100g);
  const rawStitches = (needleStitches * 0.6 + yarnStitches * 0.4) * typeOpt.stitchFactor;

  const stitchesPer10Cm = Math.max(5, Math.min(50, Math.round(rawStitches)));
  const rawRows = stitchesPer10Cm * 1.28 * (typeOpt.rowFactor / typeOpt.stitchFactor);
  const rowsPer10Cm = Math.max(6, Math.min(68, Math.round(rawRows)));

  return {
    stitchesPer10Cm,
    rowsPer10Cm,
    metersPer100g,
    weightCategory,
  };
}

/**
 * Estimates yarn consumption in meters and grams for a given stitch count and gauge.
 * Accounts for ~15% jacquard float overhead.
 */
export function estimateYarnConsumption(
  stitchCount: number,
  gauge: CalculatedGauge,
  specs: YarnSpecs
): { meters: number; grams: number; skeins: number } {
  if (stitchCount <= 0) {
    return { meters: 0, grams: 0, skeins: 0 };
  }
  const safeSts = Math.max(1, gauge.stitchesPer10Cm);
  const safeRows = Math.max(1, gauge.rowsPer10Cm);
  // Area in 10x10cm squares = stitchCount / (sts * rows)
  // Average yarn per 10x10cm jersey swatch scales inversely with needle & stitch density:
  // ~ (10 / sts) * 4.2 cm per stitch including loop + stranded float allowance
  const stitchWidthCm = 10 / safeSts;
  const rowHeightCm = 10 / safeRows;
  const loopLengthCm = (2 * stitchWidthCm + 2.2 * rowHeightCm) * 1.15;
  const totalMeters = Math.max(1, Math.round((stitchCount * loopLengthCm) / 100));

  const metersPerGram = Math.max(0.1, gauge.metersPer100g / 100);
  const grams = Math.max(1, Math.round(totalMeters / metersPerGram));
  const safeSkeinLen = Math.max(10, specs.lengthMeters);
  const skeins = Math.max(1, Math.ceil(totalMeters / safeSkeinLen));

  return { meters: totalMeters, grams, skeins };
}

export function getYarnTypeLabel(yarnType: YarnType): string {
  return YARN_TYPE_OPTIONS.find((t) => t.id === yarnType)?.label ?? 'Mérinos / Laine lisse';
}

export function formatYarnSummary(specs: YarnSpecs, gauge: CalculatedGauge): string {
  return `${getYarnTypeLabel(specs.yarnType)} — ${specs.lengthMeters} m / ${specs.weightGrams} g (${gauge.weightCategory})`;
}

export function formatNeedleSummary(needleMm: number): string {
  const formatted = Number.isInteger(needleMm)
    ? String(needleMm)
    : needleMm.toFixed(2).replace(/0$/, '').replace('.', ',');
  return `Aiguilles ${formatted} mm`;
}
