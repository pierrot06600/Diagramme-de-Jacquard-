import { ChartAnalysis, PaletteColor, StitchRatio } from '../types/knitting';
import { PatternMetadata } from '../utils/patternSheet';
import { PatternSheetPages } from './PatternSheetPages';

interface PrintSheetProps {
  printImageUrl: string | null;
  sourceThumbnailUrl: string | null;
  analysis: ChartAnalysis;
  palette: PaletteColor[];
  stitchRatio: StitchRatio;
  meta: PatternMetadata;
}

export function PrintSheet({
  printImageUrl,
  sourceThumbnailUrl,
  analysis,
  palette,
  stitchRatio,
  meta,
}: PrintSheetProps) {
  if (!printImageUrl) return null;

  return (
    <div className="print-only hidden bg-white text-zinc-900">
      <PatternSheetPages
        chartImageUrl={printImageUrl}
        sourceThumbnailUrl={sourceThumbnailUrl}
        analysis={analysis}
        palette={palette}
        stitchRatio={stitchRatio}
        meta={meta}
        isPrintMode={true}
      />
    </div>
  );
}
