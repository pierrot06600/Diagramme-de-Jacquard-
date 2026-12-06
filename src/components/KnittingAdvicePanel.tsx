import {
  CalculatedGauge,
  ChartAnalysis,
  PaletteColor,
  StitchRatio,
  YarnSpecs,
} from '../types/knitting';
import { getContrastingStroke } from '../utils/color';
import { computeMotifDimensionsCm } from '../utils/patternSheet';
import { KNITTING_SYMBOLS } from '../utils/symbols';
import {
  estimateYarnConsumption,
  formatNeedleSummary,
  formatYarnSummary,
} from '../utils/yarnGauge';

interface KnittingAdvicePanelProps {
  analysis: ChartAnalysis;
  palette: PaletteColor[];
  stitchRatio: StitchRatio;
  yarnSpecs: YarnSpecs;
  calculatedGauge: CalculatedGauge;
}

export function KnittingAdvicePanel({
  analysis,
  palette,
  stitchRatio,
  yarnSpecs,
  calculatedGauge,
}: KnittingAdvicePanelProps) {
  const dimsCm = computeMotifDimensionsCm(analysis.cols, analysis.rows, {
    stitchesPer10Cm: calculatedGauge.stitchesPer10Cm,
    rowsPer10Cm: calculatedGauge.rowsPer10Cm,
  });

  return (
    <div id="conseils" className="space-y-6">
      {/* 4-column summary metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-xs text-zinc-500">Échantillon 10×10</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#23466E]">
            {calculatedGauge.stitchesPer10Cm} × {calculatedGauge.rowsPer10Cm}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-xs text-zinc-500">Taille estimée</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-900">
            {dimsCm.widthCm} × {dimsCm.heightCm} cm
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-xs text-zinc-500">Total de mailles</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-900">
            {analysis.totalStitches.toLocaleString('fr-FR')}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-xs text-zinc-500">Max couleurs / rang</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-900">
            {analysis.maxColorsPerRow}
          </p>
        </div>
      </div>

      {/* Yarn & Needle Summary */}
      <section
        aria-labelledby="yarn-gauge-summary-heading"
        className="rounded-lg border border-zinc-200 bg-white p-5 space-y-2"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="yarn-gauge-summary-heading" className="text-base font-semibold text-zinc-900">
            Laine &amp; échantillon calculé
          </h3>
          <span className="font-mono text-xs tabular-nums text-zinc-500">
            {formatNeedleSummary(yarnSpecs.needleMm)} · {calculatedGauge.metersPer100g} m / 100 g
          </span>
        </div>
        <p className="text-sm leading-relaxed text-zinc-700">
          {formatYarnSummary(yarnSpecs, calculatedGauge)} — Échantillon estimé à{' '}
          <strong className="font-semibold text-zinc-900">
            {calculatedGauge.stitchesPer10Cm} mailles et {calculatedGauge.rowsPer10Cm} rangs pour 10 × 10 cm
          </strong>{' '}
          en jersey ({analysis.cols} m. × {analysis.rows} rgs ≈ {dimsCm.widthCm} × {dimsCm.heightCm} cm).
        </p>
      </section>

      {/* Technique recommendation */}
      <section
        aria-labelledby="technique-heading"
        className="rounded-lg border border-zinc-200 bg-white p-5 space-y-2.5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="technique-heading" className="text-base font-semibold text-zinc-900">
            Technique recommandée : {analysis.recommendationTitle}
          </h3>
          <span className="font-mono text-xs tabular-nums text-zinc-500">
            Ratio {stitchRatio === '4:5' ? 'Jersey 4:5' : 'Carré 1:1'} · Plus long aplat : {analysis.maxRunLength} m.
          </span>
        </div>
        <p className="text-sm leading-relaxed text-zinc-700">
          {analysis.recommendationSummary}
        </p>
      </section>

      {/* Practical knitting tips */}
      <section
        aria-labelledby="tips-heading"
        className="rounded-lg border border-zinc-200 bg-white p-5 space-y-3"
      >
        <h3 id="tips-heading" className="text-base font-semibold text-zinc-900">
          Conseils de tricot et lecture du diagramme
        </h3>
        <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-700">
          {analysis.tips.map((tip, i) => (
            <li key={i} className="flex gap-3 border-t border-zinc-100 pt-2.5 first:border-t-0 first:pt-0">
              <span className="font-mono text-xs font-semibold tabular-nums text-[#23466E] pt-0.5">
                0{i + 1}.
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Yarn proportion table */}
      {palette.length > 0 && (
        <section
          aria-labelledby="yarn-table-heading"
          className="rounded-lg border border-zinc-200 bg-white overflow-hidden"
        >
          <div className="border-b border-zinc-200 px-5 py-3.5">
            <h3 id="yarn-table-heading" className="text-sm font-semibold text-zinc-900">
              Répartition des pelotes
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-zinc-500">
                  <th className="px-5 py-2.5 font-medium">Couleur</th>
                  <th className="px-4 py-2.5 font-medium">Symbole</th>
                  <th className="px-4 py-2.5 font-medium">Code hex</th>
                  <th className="px-4 py-2.5 text-right font-medium">Mailles</th>
                  <th className="px-4 py-2.5 text-right font-medium">Conso. estimée</th>
                  <th className="px-5 py-2.5 text-right font-medium">Part</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {palette.map((color) => {
                  const sym = KNITTING_SYMBOLS[color.symbolId % KNITTING_SYMBOLS.length];
                  const pct =
                    analysis.totalStitches > 0
                      ? ((color.count / analysis.totalStitches) * 100).toFixed(1)
                      : '0.0';
                  const est = estimateYarnConsumption(color.count, calculatedGauge, yarnSpecs);
                  return (
                    <tr key={color.id} className="hover:bg-zinc-50/50">
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-4 w-4 shrink-0 rounded-xs border border-zinc-300"
                            style={{ backgroundColor: color.hex }}
                            aria-hidden="true"
                          />
                          <span className="font-medium text-zinc-900">
                            Couleur {color.code}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-xs border border-zinc-200 text-xs font-bold"
                          style={{
                            backgroundColor: color.hex,
                            color: getContrastingStroke(color.rgb),
                          }}
                        >
                          {sym.char}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-zinc-600">
                        {color.hex}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-900">
                        {color.count.toLocaleString('fr-FR')}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-700">
                        {color.count > 0 ? `~${est.grams} g (${est.meters} m)` : '—'}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono tabular-nums text-zinc-600">
                        {pct} %
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
