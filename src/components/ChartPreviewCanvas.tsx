import {
  Grid3X3,
  Hash,
  Maximize2,
  MousePointer,
  Paintbrush,
  Shapes,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChartToolMode,
  PaletteColor,
  StitchRatio,
} from '../types/knitting';
import {
  ChartLayoutMetrics,
  renderKnittingChartCanvas,
} from '../utils/canvasRenderer';
import { getContrastingStroke } from '../utils/color';
import { KNITTING_SYMBOLS } from '../utils/symbols';

interface ChartPreviewCanvasProps {
  indices: Uint16Array;
  palette: PaletteColor[];
  cols: number;
  rows: number;
  stitchRatio: StitchRatio;
  showGrid: boolean;
  showNumbers: boolean;
  showSymbols: boolean;
  toolMode: ChartToolMode;
  activePaintColorIndex: number;
  canUndo: boolean;
  onToggleGrid: () => void;
  onToggleNumbers: () => void;
  onToggleSymbols: () => void;
  onChangeToolMode: (mode: ChartToolMode) => void;
  onPaintCell: (cellIndex: number) => void;
  onCommitPaintStroke: () => void;
  onUndoPaint: () => void;
  onSelectPaintColor: (idx: number) => void;
}

export function ChartPreviewCanvas({
  indices,
  palette,
  cols,
  rows,
  stitchRatio,
  showGrid,
  showNumbers,
  showSymbols,
  toolMode,
  activePaintColorIndex,
  canUndo,
  onToggleGrid,
  onToggleNumbers,
  onToggleSymbols,
  onChangeToolMode,
  onPaintCell,
  onCommitPaintStroke,
  onUndoPaint,
  onSelectPaintColor,
}: ChartPreviewCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const metricsRef = useRef<ChartLayoutMetrics | null>(null);
  const isPaintingRef = useRef(false);
  const lastPaintedCellRef = useRef<number | null>(null);

  const [zoomScale, setZoomScale] = useState<number>(1);
  const [fitSize, setFitSize] = useState<{ width: number; height: number }>({
    width: 720,
    height: 540,
  });
  const [hoveredCell, setHoveredCell] = useState<{
    rowNum: number;
    stitchNum: number;
    colorIndex: number;
  } | null>(null);

  // Measure container width and available viewport height so 100% zoom fits the whole grid cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = el.clientWidth;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
      const targetH = Math.max(360, Math.min(600, Math.round(vh * 0.62)));
      if (w > 120) {
        setFitSize({ width: w - 32, height: targetH - 32 });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  const baseCellWidth = useMemo(() => {
    const availableForGridW = Math.max(220, fitSize.width - 96);
    const availableForGridH = Math.max(200, fitSize.height - 64);
    const maxByWidth = availableForGridW / Math.max(1, cols);
    const rowFactor = stitchRatio === '4:5' ? 0.8 : 1;
    const maxByHeight = availableForGridH / (Math.max(1, rows) * rowFactor);
    const ideal = Math.min(maxByWidth, maxByHeight);
    return Math.max(3.5, Math.min(28, ideal));
  }, [fitSize, cols, rows, stitchRatio]);

  const cellWidth = useMemo(() => {
    return Math.max(3.5, Math.min(44, baseCellWidth * zoomScale));
  }, [baseCellWidth, zoomScale]);

  // Render Canvas whenever chart state or display options change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || cols <= 0 || rows <= 0 || palette.length === 0) return;

    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    metricsRef.current = renderKnittingChartCanvas({
      canvas,
      indices,
      palette,
      cols,
      rows,
      stitchRatio,
      cellWidth,
      showGrid,
      showNumbers,
      showSymbols,
      includeLegend: false,
      pixelRatio: dpr,
    });
  }, [
    indices,
    palette,
    cols,
    rows,
    stitchRatio,
    cellWidth,
    showGrid,
    showNumbers,
    showSymbols,
  ]);

  const getCellFromPointer = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): { r: number; c: number; cellIdx: number } | null => {
    const canvas = canvasRef.current;
    const m = metricsRef.current;
    if (!canvas || !m) return null;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const gx = x - m.marginLeft;
    const gy = y - m.marginTop;
    if (gx < 0 || gy < 0 || gx >= m.gridWidth || gy >= m.gridHeight) {
      return null;
    }

    const c = Math.min(cols - 1, Math.max(0, Math.floor(gx / m.cellWidth)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor(gy / m.cellHeight)));
    return { r, c, cellIdx: r * cols + c };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = getCellFromPointer(e);
    if (!hit) return;

    if (toolMode === 'paint') {
      e.currentTarget.setPointerCapture(e.pointerId);
      isPaintingRef.current = true;
      lastPaintedCellRef.current = hit.cellIdx;
      onPaintCell(hit.cellIdx);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = getCellFromPointer(e);
    if (!hit) {
      setHoveredCell(null);
      return;
    }

    const rowNum = rows - hit.r;
    const stitchNum = cols - hit.c;
    const colorIndex = indices[hit.cellIdx] ?? 0;
    setHoveredCell({ rowNum, stitchNum, colorIndex });

    if (isPaintingRef.current && toolMode === 'paint') {
      if (lastPaintedCellRef.current !== hit.cellIdx) {
        lastPaintedCellRef.current = hit.cellIdx;
        onPaintCell(hit.cellIdx);
      }
    }
  };

  const handlePointerUp = () => {
    if (isPaintingRef.current) {
      isPaintingRef.current = false;
      lastPaintedCellRef.current = null;
      onCommitPaintStroke();
    }
  };

  const hoveredColor =
    hoveredCell !== null ? palette[hoveredCell.colorIndex] : null;
  const activePaintColor = palette[activePaintColorIndex] ?? palette[0];

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-2.5">
        {/* Display toggles */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleGrid}
            aria-pressed={showGrid}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              showGrid
                ? 'border-[#23466E]/40 bg-[#23466E]/8 text-[#23466E]'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Grille</span>
          </button>

          <button
            type="button"
            onClick={onToggleNumbers}
            aria-pressed={showNumbers}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              showNumbers
                ? 'border-[#23466E]/40 bg-[#23466E]/8 text-[#23466E]'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
            }`}
          >
            <Hash className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Numéros</span>
          </button>

          <button
            type="button"
            onClick={onToggleSymbols}
            aria-pressed={showSymbols}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              showSymbols
                ? 'border-[#23466E]/40 bg-[#23466E]/8 text-[#23466E]'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
            }`}
          >
            <Shapes className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Symboles</span>
          </button>
        </div>

        {/* Tool mode + Zoom */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Outil sur la grille"
            className="flex items-center gap-1 rounded-md bg-zinc-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeToolMode('inspect')}
              aria-pressed={toolMode === 'inspect'}
              className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
                toolMode === 'inspect'
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <MousePointer className="h-3 w-3" aria-hidden="true" />
              <span>Inspecter</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeToolMode('paint')}
              aria-pressed={toolMode === 'paint'}
              className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
                toolMode === 'paint'
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Paintbrush className="h-3 w-3" aria-hidden="true" />
              <span>Retoucher</span>
            </button>
          </div>

          {canUndo && (
            <button
              type="button"
              onClick={onUndoPaint}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
              title="Annuler la dernière retouche"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Annuler</span>
            </button>
          )}

          <div className="flex items-center gap-1 border-l border-zinc-200 pl-2">
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              aria-label="Dézoomer la grille"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
            >
              <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoomScale(1)}
              aria-label="Ajuster le zoom à 100%"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 font-mono text-[11px] font-medium tabular-nums text-zinc-700 transition-colors hover:bg-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
            >
              <Maximize2 className="h-3 w-3 text-zinc-400" aria-hidden="true" />
              <span>{Math.round(zoomScale * 100)} %</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
              aria-label="Zoomer sur la grille"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Paint color bar when retouch mode is active */}
      {toolMode === 'paint' && activePaintColor && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-700">
              Couleur active au pinceau :
            </span>
            <span className="font-semibold text-zinc-900">
              Couleur {activePaintColor.code}
            </span>
            <span className="font-mono text-[11px] text-zinc-500">
              {activePaintColor.hex}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {palette.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectPaintColor(idx)}
                aria-label={`Peindre avec la couleur ${c.code}`}
                aria-pressed={idx === activePaintColorIndex}
                className={`flex h-6 w-6 items-center justify-center rounded-sm border text-[10px] font-bold transition-transform ${
                  idx === activePaintColorIndex
                    ? 'scale-110 border-zinc-900 ring-2 ring-[#23466E]'
                    : 'border-zinc-300 hover:scale-105'
                }`}
                style={{
                  backgroundColor: c.hex,
                  color: getContrastingStroke(c.rgb),
                }}
              >
                {c.code}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Scrollable interactive Canvas container */}
      <div
        ref={containerRef}
        className="relative flex min-h-[420px] max-h-[70vh] w-full flex-col overflow-auto rounded-lg border border-zinc-200 bg-white p-4"
      >
        <div className="m-auto">
          <canvas
            ref={canvasRef}
            data-testid="knitting-chart-canvas"
            data-cols={cols}
            data-rows={rows}
            data-colors={palette.length}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              setHoveredCell(null);
              handlePointerUp();
            }}
            className={`block ${
              toolMode === 'paint' ? 'cursor-crosshair' : 'cursor-default'
            }`}
          />
        </div>
      </div>

      {/* Stitch coordinate inspector line */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-zinc-500">
        <div className="min-h-[18px] font-mono tabular-nums">
          {hoveredCell && hoveredColor ? (
            <span className="text-zinc-800">
              Rang {hoveredCell.rowNum} (
              {hoveredCell.rowNum % 2 === 1 ? 'endroit · droite → gauche' : 'envers · gauche → droite'}) · Maille {hoveredCell.stitchNum} · Couleur {hoveredColor.code} ({hoveredColor.hex})
            </span>
          ) : (
            <span>
              Survolez la grille pour inspecter le rang, la maille et la couleur.
            </span>
          )}
        </div>
        <span className="font-mono text-[11px] tabular-nums text-zinc-500">
          Rangs impairs à droite · Rangs pairs à gauche
        </span>
      </div>

      {/* Automatic Color Legend */}
      {palette.length > 0 && (
        <section
          aria-labelledby="legend-heading"
          className="rounded-lg border border-zinc-200 bg-white p-4"
        >
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="legend-heading" className="text-sm font-semibold text-zinc-900">
              Légende automatique du diagramme
            </h3>
            <span className="text-xs text-zinc-500 tabular-nums">
              {palette.length} couleur{palette.length > 1 ? 's' : ''} ·{' '}
              {(cols * rows).toLocaleString('fr-FR')} mailles au total
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {palette.map((color) => {
              const sym = KNITTING_SYMBOLS[color.symbolId % KNITTING_SYMBOLS.length];
              const pct =
                cols * rows > 0
                  ? Math.round((color.count / (cols * rows)) * 100)
                  : 0;
              return (
                <div
                  key={color.id}
                  className="flex items-center gap-3 rounded-md border border-zinc-200/80 bg-zinc-50/50 px-3 py-2"
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-zinc-300 text-xs font-bold"
                    style={{
                      backgroundColor: color.hex,
                      color: getContrastingStroke(color.rgb),
                    }}
                    aria-hidden="true"
                  >
                    {showSymbols ? sym.char : color.code}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-900">
                        Couleur {color.code}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                        {color.hex}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] tabular-nums text-zinc-500">
                      {color.count.toLocaleString('fr-FR')} mailles · {pct} %
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
