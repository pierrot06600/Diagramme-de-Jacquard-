import { GitMerge, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PaletteColor } from '../types/knitting';
import { getContrastingStroke } from '../utils/color';
import { KNITTING_SYMBOLS } from '../utils/symbols';
import { InfoTooltip } from './InfoTooltip';

interface PalettePanelProps {
  maxColors: number;
  palette: PaletteColor[];
  totalStitches: number;
  activePaintColorIndex: number;
  isPaintMode: boolean;
  isModified: boolean;
  onChangeMaxColors: (count: number) => void;
  onUpdateColorHex: (index: number, hex: string) => void;
  onMergeOrDeleteColor: (removeIndex: number, targetIndex?: number) => void;
  onSelectPaintColor: (index: number) => void;
  onResetPalette: () => void;
}

export function PalettePanel({
  maxColors,
  palette,
  totalStitches,
  activePaintColorIndex,
  isPaintMode,
  isModified,
  onChangeMaxColors,
  onUpdateColorHex,
  onMergeOrDeleteColor,
  onSelectPaintColor,
  onResetPalette,
}: PalettePanelProps) {
  const [mergingIndex, setMergingIndex] = useState<number | null>(null);

  return (
    <section id="palette" aria-labelledby="palette-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h2 id="palette-heading" className="text-sm font-semibold text-zinc-900">
            3. Couleurs et pelotes
          </h2>
          <InfoTooltip
            label="Explication sur la réduction des couleurs"
            text="Cliquez sur une pastille pour ajuster sa teinte à celle de votre pelote de laine. Vous pouvez aussi fusionner ou supprimer une couleur en trop : ses mailles seront réattribuées automatiquement."
          />
        </div>
        {isModified && (
          <button
            type="button"
            onClick={() => {
              setMergingIndex(null);
              onResetPalette();
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#23466E] transition-colors hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Réinitialiser</span>
          </button>
        )}
      </div>

      {/* Nombre maximum de couleurs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="color-count-slider" className="text-xs font-medium text-zinc-700">
            Nombre maximum de couleurs
          </label>
          <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900">
            {maxColors} couleurs
          </span>
        </div>
        <input
          id="color-count-slider"
          type="range"
          min={2}
          max={16}
          step={1}
          value={maxColors}
          onChange={(e) => {
            setMergingIndex(null);
            onChangeMaxColors(Number(e.target.value));
          }}
          className="studio-slider w-full"
        />
        <div className="flex items-center justify-between text-[11px] text-zinc-500 tabular-nums">
          <span>2</span>
          <span>{palette.length} retenue{palette.length > 1 ? 's' : ''}</span>
          <span>16</span>
        </div>
      </div>

      {/* Palette interactive */}
      {palette.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span>Cliquez sur une pastille pour modifier la teinte</span>
            {isPaintMode && (
              <span className="font-medium text-[#23466E]">Pinceau actif</span>
            )}
          </div>

          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
            {palette.map((color, idx) => {
              const pct =
                totalStitches > 0
                  ? Math.round((color.count / totalStitches) * 100)
                  : 0;
              const sym = KNITTING_SYMBOLS[color.symbolId % KNITTING_SYMBOLS.length];
              const stroke = getContrastingStroke(color.rgb);
              const isSelectedForPaint = isPaintMode && activePaintColorIndex === idx;
              const isMergingThis = mergingIndex === idx;

              return (
                <li
                  key={color.id}
                  className={`p-2 transition-colors ${
                    isSelectedForPaint ? 'bg-[#23466E]/6' : 'hover:bg-zinc-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {/* Color swatch with native color picker */}
                    <label
                      className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-300 shadow-2xs transition-transform hover:scale-105 focus-within:ring-2 focus-within:ring-[#23466E]"
                      style={{ backgroundColor: color.hex }}
                      title={`Modifier la couleur ${color.code} (${color.hex})`}
                    >
                      <span
                        className="pointer-events-none text-xs font-bold select-none"
                        style={{ color: stroke }}
                        aria-hidden="true"
                      >
                        {sym.char}
                      </span>
                      <input
                        type="color"
                        value={color.hex}
                        onChange={(e) => onUpdateColorHex(idx, e.target.value)}
                        aria-label={`Modifier la couleur ${color.code}`}
                        className="sr-only"
                      />
                    </label>

                    {/* Info button (selects color for brush if in paint mode) */}
                    <button
                      type="button"
                      onClick={() => onSelectPaintColor(idx)}
                      className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
                      aria-label={`Sélectionner la couleur ${color.code} (${color.hex})`}
                    >
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xs font-semibold text-zinc-900">
                          {color.code}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                          {color.hex}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] tabular-nums text-zinc-500">
                        {color.count.toLocaleString('fr-FR')} m. · {pct} %
                      </p>
                    </button>

                    {/* Merge & Delete actions */}
                    {palette.length > 1 && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setMergingIndex(isMergingThis ? null : idx)
                          }
                          aria-label={`Fusionner la couleur ${color.code}`}
                          aria-expanded={isMergingThis}
                          title={`Fusionner la couleur ${color.code} avec une autre`}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
                            isMergingThis
                              ? 'border-[#23466E] bg-[#23466E] text-white'
                              : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                          }`}
                        >
                          <GitMerge className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMergingIndex(null);
                            onMergeOrDeleteColor(idx);
                          }}
                          aria-label={`Supprimer la couleur ${color.code} et réattribuer`}
                          title={`Supprimer ${color.code} (réattribuer à la couleur la plus proche)`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Inline merge target selector */}
                  {isMergingThis && palette.length > 1 && (
                    <div className="mt-2 border-t border-zinc-100 pt-2">
                      <p className="mb-1.5 text-[11px] font-medium text-zinc-600">
                        Fusionner {color.code} vers :
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {palette.map((target, tIdx) => {
                          if (tIdx === idx) return null;
                          return (
                            <button
                              key={target.id}
                              type="button"
                              onClick={() => {
                                setMergingIndex(null);
                                onMergeOrDeleteColor(idx, tIdx);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-medium text-zinc-800 transition-colors hover:border-[#23466E] hover:bg-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
                            >
                              <span
                                className="h-3 w-3 rounded-xs border border-zinc-300"
                                style={{ backgroundColor: target.hex }}
                                aria-hidden="true"
                              />
                              <span>Couleur {target.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
