export type StitchRatio = '4:5' | '1:1';

export type SamplingMode = 'average' | 'dominant' | 'nearest';

export type ChartToolMode = 'inspect' | 'paint';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface PaletteColor {
  id: string;
  code: string; // 'A', 'B', 'C', ...
  hex: string;
  rgb: RGB;
  count: number;
  symbolId: number;
}

export interface GridDimensions {
  cols: number;
  rows: number;
}

export type TechniqueRecommendation = 'jacquard' | 'intarsia' | 'hybrid';

export interface ChartAnalysis {
  totalStitches: number;
  cols: number;
  rows: number;
  colorCount: number;
  maxColorsPerRow: number;
  avgColorsPerRow: number;
  rowsWithThreePlusColors: number;
  maxRunLength: number;
  recommendation: TechniqueRecommendation;
  recommendationTitle: string;
  recommendationSummary: string;
  tips: string[];
}

export interface DisplayOptions {
  showGrid: boolean;
  showNumbers: boolean;
  showSymbols: boolean;
  zoom: number;
}

export type YarnType = 'merino' | 'cotton' | 'alpaca' | 'tweed' | 'acrylic';

export interface YarnSpecs {
  yarnType: YarnType;
  lengthMeters: number;
  weightGrams: number;
  needleMm: number;
}

export interface CalculatedGauge {
  stitchesPer10Cm: number;
  rowsPer10Cm: number;
  metersPer100g: number;
  weightCategory: string;
}

