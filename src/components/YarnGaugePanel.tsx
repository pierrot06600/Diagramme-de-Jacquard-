import { CalculatedGauge, YarnSpecs, YarnType } from '../types/knitting';
import { computeMotifDimensionsCm } from '../utils/patternSheet';
import {
  estimateYarnConsumption,
  YARN_TYPE_OPTIONS,
} from '../utils/yarnGauge';
import { InfoTooltip } from './InfoTooltip';

interface YarnGaugePanelProps {
  specs: YarnSpecs;
  gauge: CalculatedGauge;
  cols: number;
  rows: number;
  onChangeSpecs: (updater: (prev: YarnSpecs) => YarnSpecs) => void;
}

export function YarnGaugePanel({
  specs,
  gauge,
  cols,
  rows,
  onChangeSpecs,
}: YarnGaugePanelProps) {
  const dimsCm = computeMotifDimensionsCm(cols, rows, {
    stitchesPer10Cm: gauge.stitchesPer10Cm,
    rowsPer10Cm: gauge.rowsPer10Cm,
  });
  const totalEst = estimateYarnConsumption(cols * rows, gauge, specs);

  return (
    <section id="laine" aria-labelledby="yarn-gauge-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h2 id="yarn-gauge-heading" className="text-sm font-semibold text-zinc-900">
            4. Laine, aiguilles &amp; échantillon
          </h2>
          <InfoTooltip
            label="Explication sur le calcul d'échantillon 10×10"
            text="L'échantillon 10 × 10 cm (mailles et rangs) est calculé automatiquement à partir de la densité de votre fil (mètres pour 100 g), de la matière et du diamètre d'aiguilles."
          />
        </div>
      </div>

      {/* Type de laine */}
      <div className="space-y-1">
        <label htmlFor="yarn-type-select" className="block text-xs font-medium text-zinc-700">
          Type de laine
        </label>
        <select
          id="yarn-type-select"
          value={specs.yarnType}
          onChange={(e) =>
            onChangeSpecs((prev) => ({
              ...prev,
              yarnType: e.target.value as YarnType,
            }))
          }
          className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#23466E] focus:outline-none"
        >
          {YARN_TYPE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Longueur, Grammage & Taille d'aiguille */}
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1">
          <label htmlFor="yarn-length-input" className="block text-[11px] font-medium text-zinc-700">
            Longueur (m)
          </label>
          <input
            id="yarn-length-input"
            type="number"
            min={20}
            max={2000}
            step={5}
            value={specs.lengthMeters}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) {
                onChangeSpecs((prev) => ({
                  ...prev,
                  lengthMeters: Math.max(10, Math.min(2500, val)),
                }));
              }
            }}
            className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-zinc-900 focus:border-[#23466E] focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="yarn-weight-input" className="block text-[11px] font-medium text-zinc-700">
            Grammage (g)
          </label>
          <input
            id="yarn-weight-input"
            type="number"
            min={10}
            max={500}
            step={5}
            value={specs.weightGrams}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) {
                onChangeSpecs((prev) => ({
                  ...prev,
                  weightGrams: Math.max(5, Math.min(1000, val)),
                }));
              }
            }}
            className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-zinc-900 focus:border-[#23466E] focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="needle-size-input" className="block text-[11px] font-medium text-zinc-700">
            Aiguille (mm)
          </label>
          <input
            id="needle-size-input"
            type="number"
            min={1.5}
            max={15}
            step={0.25}
            value={specs.needleMm}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) {
                onChangeSpecs((prev) => ({
                  ...prev,
                  needleMm: Math.max(1.5, Math.min(15, val)),
                }));
              }
            }}
            className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-zinc-900 focus:border-[#23466E] focus:outline-none"
          />
        </div>
      </div>

      {/* Calculated 10x10 Gauge Card */}
      <div
        data-testid="calculated-gauge-card"
        className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-3 space-y-2"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span>Catégorie : {gauge.weightCategory}</span>
          <span className="font-mono tabular-nums">{gauge.metersPer100g} m / 100 g</span>
        </div>

        <div className="flex items-baseline justify-between gap-2 border-t border-zinc-200/80 pt-2">
          <span className="text-xs font-medium text-zinc-700">Échantillon 10 × 10 cm</span>
          <span
            data-testid="calculated-gauge-value"
            className="font-mono text-sm font-bold tabular-nums text-[#23466E]"
          >
            {gauge.stitchesPer10Cm} m. × {gauge.rowsPer10Cm} rgs
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-600 tabular-nums">
          <span>Motif tricoté : {dimsCm.widthCm} × {dimsCm.heightCm} cm</span>
          <span>~{totalEst.grams} g ({totalEst.meters} m)</span>
        </div>
      </div>
    </section>
  );
}
