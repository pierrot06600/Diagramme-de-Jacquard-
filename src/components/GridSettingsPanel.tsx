import { SamplingMode, StitchRatio } from '../types/knitting';
import { InfoTooltip } from './InfoTooltip';

interface GridSettingsPanelProps {
  cols: number;
  rows: number;
  stitchRatio: StitchRatio;
  samplingMode: SamplingMode;
  onChangeCols: (cols: number) => void;
  onChangeRatio: (ratio: StitchRatio) => void;
  onChangeSampling: (mode: SamplingMode) => void;
}

export function GridSettingsPanel({
  cols,
  rows,
  stitchRatio,
  samplingMode,
  onChangeCols,
  onChangeRatio,
  onChangeSampling,
}: GridSettingsPanelProps) {
  const totalStitches = cols * rows;

  return (
    <section id="reglages" aria-labelledby="grid-settings-heading" className="space-y-4">
      <h2 id="grid-settings-heading" className="text-sm font-semibold text-zinc-900">
        2. Grille et pixellisation
      </h2>

      {/* Largeur en mailles */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="grid-width-slider" className="text-xs font-medium text-zinc-700">
            Largeur de la grille
          </label>
          <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900">
            {cols} mailles
          </span>
        </div>
        <input
          id="grid-width-slider"
          type="range"
          min={20}
          max={150}
          step={1}
          value={cols}
          onChange={(e) => onChangeCols(Number(e.target.value))}
          className="studio-slider w-full"
        />
        <div className="flex items-center justify-between text-[11px] text-zinc-500 tabular-nums">
          <span>20 m.</span>
          <span>
            {rows} rangs · {totalStitches.toLocaleString('fr-FR')} mailles
          </span>
          <span>150 m.</span>
        </div>
      </div>

      {/* Ratio des mailles */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-zinc-700">Ratio des mailles</span>
          <InfoTooltip
            label="Explication sur le ratio des mailles"
            text="En tricot jersey, une maille est légèrement plus large que haute (environ 4 mailles = 5 rangs). Le mode 4:5 ajoute des rangs pour éviter que votre motif ne soit écrasé au tricot. Le mode 1:1 convient au point de croix ou au crochet."
          />
        </div>
        <div
          role="group"
          aria-label="Ratio des mailles"
          className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1"
        >
          <button
            type="button"
            onClick={() => onChangeRatio('4:5')}
            aria-pressed={stitchRatio === '4:5'}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              stitchRatio === '4:5'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Jersey tricot (4:5)
          </button>
          <button
            type="button"
            onClick={() => onChangeRatio('1:1')}
            aria-pressed={stitchRatio === '1:1'}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              stitchRatio === '1:1'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Carrées (1:1)
          </button>
        </div>
      </div>

      {/* Lissage / netteté */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-zinc-700">Échantillonnage</span>
          <InfoTooltip
            label="Explication sur le niveau de lissage"
            text="Moyenne adoucit les transitions (idéal pour les photos). Dominante ou Plus proche voisin conservent des contours francs (idéal pour les illustrations et le pixel art)."
          />
        </div>
        <div
          role="group"
          aria-label="Niveau de lissage ou netteté"
          className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-1"
        >
          <button
            type="button"
            onClick={() => onChangeSampling('average')}
            aria-pressed={samplingMode === 'average'}
            className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              samplingMode === 'average'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Moyenne
          </button>
          <button
            type="button"
            onClick={() => onChangeSampling('dominant')}
            aria-pressed={samplingMode === 'dominant'}
            className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              samplingMode === 'dominant'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Dominante
          </button>
          <button
            type="button"
            onClick={() => onChangeSampling('nearest')}
            aria-pressed={samplingMode === 'nearest'}
            className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              samplingMode === 'nearest'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Voisin net
          </button>
        </div>
      </div>
    </section>
  );
}
