import { Download, ImagePlus, Printer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChartPreviewCanvas } from './components/ChartPreviewCanvas';
import { GridSettingsPanel } from './components/GridSettingsPanel';
import { ImageImportPanel } from './components/ImageImportPanel';
import { KnittingAdvicePanel } from './components/KnittingAdvicePanel';
import { PalettePanel } from './components/PalettePanel';
import { PdfExportModal } from './components/PdfExportModal';
import { PrintSheet } from './components/PrintSheet';
import { YarnGaugePanel } from './components/YarnGaugePanel';
import { SAMPLE_MOTIFS, SampleMotif } from './data/sampleMotifs';
import {
  ChartToolMode,
  PaletteColor,
  SamplingMode,
  StitchRatio,
  YarnSpecs,
} from './types/knitting';
import {
  createBlankChart,
  resizeBlankChartGrid,
  resizeBlankChartPalette,
} from './utils/blankChart';
import { renderKnittingChartCanvas } from './utils/canvasRenderer';
import { analyzeKnittingChart } from './utils/chartAnalysis';
import { hexToRgb } from './utils/color';
import {
  calculateGridDimensions,
  mergeOrDeletePaletteColor,
  quantizeGridColors,
  recomputePaletteCounts,
  sampleImageGrid,
} from './utils/quantize';
import { PatternMetadata } from './utils/patternSheet';
import {
  calculateGauge10x10,
  formatNeedleSummary,
  formatYarnSummary,
} from './utils/yarnGauge';

interface SourceImageBuffer {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

type ActiveTab = 'chart' | 'advice';

export default function App() {
  const [imageSrc, setImageSrc] = useState<string | null>(SAMPLE_MOTIFS[0].src);
  const [imageName, setImageName] = useState<string>(SAMPLE_MOTIFS[0].label);
  const [sourceBuffer, setSourceBuffer] = useState<SourceImageBuffer | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  // Grid & sampling settings
  const [targetCols, setTargetCols] = useState<number>(60);
  const [stitchRatio, setStitchRatio] = useState<StitchRatio>('4:5');
  const [samplingMode, setSamplingMode] = useState<SamplingMode>('dominant');
  const [maxColors, setMaxColors] = useState<number>(5);

  // Quantized chart state
  const [palette, setPalette] = useState<PaletteColor[]>([]);
  const [indices, setIndices] = useState<Uint16Array>(new Uint16Array(0));
  const [isPaletteModified, setIsPaletteModified] = useState<boolean>(false);

  // Preview & interaction options
  const [activeTab, setActiveTab] = useState<ActiveTab>('chart');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [showSymbols, setShowSymbols] = useState<boolean>(false);
  const [toolMode, setToolMode] = useState<ChartToolMode>('inspect');
  const [activePaintColorIndex, setActivePaintColorIndex] = useState<number>(0);

  // Paint undo history & blank grid dimension tracker
  const [undoStack, setUndoStack] = useState<Uint16Array[]>([]);
  const strokeSnapshotRef = useRef<Uint16Array | null>(null);
  const blankDimsRef = useRef<{ cols: number; rows: number }>({ cols: 60, rows: 75 });

  // Yarn specs & automatic 10x10 cm gauge calculation
  const [yarnSpecs, setYarnSpecs] = useState<YarnSpecs>({
    yarnType: 'merino',
    lengthMeters: 238,
    weightGrams: 100,
    needleMm: 4,
  });
  const calculatedGauge = useMemo(() => calculateGauge10x10(yarnSpecs), [yarnSpecs]);

  // Print snapshot image URL & PDF export modal state
  const [printImageUrl, setPrintImageUrl] = useState<string | null>(null);
  const [sourceThumbnailUrl, setSourceThumbnailUrl] = useState<string | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState<boolean>(false);
  const [patternMeta, setPatternMeta] = useState<PatternMetadata>({
    title: SAMPLE_MOTIFS[0].label,
    yarnInfo: formatYarnSummary(
      { yarnType: 'merino', lengthMeters: 238, weightGrams: 100, needleMm: 4 },
      calculateGauge10x10({ yarnType: 'merino', lengthMeters: 238, weightGrams: 100, needleMm: 4 })
    ),
    needleInfo: formatNeedleSummary(4),
    notes: '',
    gauge: { stitchesPer10Cm: 24, rowsPer10Cm: 30 },
    includeSymbolsInPdf: false,
    includeGridInPdf: true,
    includeNumbersInPdf: true,
  });

  // Sync yarn/needle/gauge updates into pattern metadata
  useEffect(() => {
    setPatternMeta((prev) => ({
      ...prev,
      yarnInfo: formatYarnSummary(yarnSpecs, calculatedGauge),
      needleInfo: formatNeedleSummary(yarnSpecs.needleMm),
      gauge: {
        stitchesPer10Cm: calculatedGauge.stitchesPer10Cm,
        rowsPer10Cm: calculatedGauge.rowsPer10Cm,
      },
    }));
  }, [yarnSpecs, calculatedGauge]);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  // Decode imageSrc into RGBA buffer whenever imageSrc changes
  useEffect(() => {
    if (!imageSrc) {
      setSourceBuffer(null);
      setNaturalSize(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      // Cap decoding canvas at 1200px max dimension for ultra-fast sampling
      const maxDim = 1200;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const ctx = offscreen.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);

      const thumbMax = 320;
      const tScale = Math.min(1, thumbMax / Math.max(w, h));
      const tw = Math.max(1, Math.round(w * tScale));
      const th = Math.max(1, Math.round(h * tScale));
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = tw;
      thumbCanvas.height = th;
      const tCtx = thumbCanvas.getContext('2d');
      if (tCtx) {
        tCtx.fillStyle = '#FFFFFF';
        tCtx.fillRect(0, 0, tw, th);
        tCtx.drawImage(offscreen, 0, 0, tw, th);
        setSourceThumbnailUrl(thumbCanvas.toDataURL('image/jpeg', 0.88));
      } else {
        setSourceThumbnailUrl(null);
      }

      setImportError(null);
      setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
      setSourceBuffer({
        data: imageData.data,
        width: w,
        height: h,
      });
    };
    img.onerror = () => {
      if (cancelled) return;
      setImportError(
        'Impossible de lire cette image. Vérifiez le format (PNG, JPG ou WEBP).'
      );
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  const gridDims = useMemo(() => {
    if (!sourceBuffer) {
      return { cols: targetCols, rows: stitchRatio === '4:5' ? Math.round(targetCols * 1.25) : targetCols };
    }
    return calculateGridDimensions(
      sourceBuffer.width,
      sourceBuffer.height,
      targetCols,
      stitchRatio
    );
  }, [sourceBuffer, targetCols, stitchRatio]);

  // Recompute sampled & quantized chart whenever image buffer or core settings change
  const runQuantization = useCallback(() => {
    if (!sourceBuffer) return;
    const sampled = sampleImageGrid(
      sourceBuffer.data,
      sourceBuffer.width,
      sourceBuffer.height,
      gridDims.cols,
      gridDims.rows,
      samplingMode
    );
    const quantized = quantizeGridColors(sampled, maxColors);
    setPalette(quantized.palette);
    setIndices(quantized.indices);
    setIsPaletteModified(false);
    setUndoStack([]);
    setActivePaintColorIndex(0);
  }, [sourceBuffer, gridDims.cols, gridDims.rows, samplingMode, maxColors]);

  useEffect(() => {
    runQuantization();
  }, [runQuantization]);

  // Keep blank grid dimensions in sync when user changes grid width/ratio in freehand mode
  const paletteRef = useRef<PaletteColor[]>(palette);
  paletteRef.current = palette;

  useEffect(() => {
    if (imageSrc !== null) return;
    const prevDims = blankDimsRef.current;
    if (prevDims.cols === gridDims.cols && prevDims.rows === gridDims.rows) return;
    blankDimsRef.current = { cols: gridDims.cols, rows: gridDims.rows };
    setIndices((prevIndices) => {
      const resized = resizeBlankChartGrid(
        prevIndices,
        prevDims.cols,
        prevDims.rows,
        gridDims.cols,
        gridDims.rows,
        paletteRef.current
      );
      setPalette(resized.palette);
      return resized.indices;
    });
    setUndoStack([]);
  }, [imageSrc, gridDims.cols, gridDims.rows]);

  const handleSelectFile = (file: File) => {
    const validMime = ['image/png', 'image/jpeg', 'image/webp'].includes(file.type);
    const validExt = /\.(png|jpe?g|webp)$/i.test(file.name);
    if (!validMime && !validExt) {
      setImportError(
        'Format non pris en charge. Veuillez importer une image PNG, JPG ou WEBP.'
      );
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setImportError(null);
    setImageSrc(url);
    setImageName(file.name);
    setPatternMeta((prev) => ({
      ...prev,
      title: file.name.replace(/\.(png|jpe?g|webp)$/i, ''),
    }));
  };

  const handleSelectSample = (sample: SampleMotif) => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setImportError(null);
    setImageSrc(sample.src);
    setImageName(sample.label);
    setMaxColors(sample.defaultColors);
    setPatternMeta((prev) => ({
      ...prev,
      title: sample.label,
    }));
  };

  const initBlankChart = useCallback(
    (colsCount: number, rowsCount: number, colorCount: number) => {
      const blank = createBlankChart(colsCount, rowsCount, colorCount);
      blankDimsRef.current = { cols: colsCount, rows: rowsCount };
      setPalette(blank.palette);
      setIndices(blank.indices);
      setIsPaletteModified(false);
      setUndoStack([]);
      setToolMode('paint');
      setActivePaintColorIndex(Math.min(1, blank.palette.length - 1));
    },
    []
  );

  const handleStartBlankGrid = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    const blankCols = targetCols;
    const blankRows = stitchRatio === '4:5' ? Math.round(targetCols * 1.25) : targetCols;
    setImageSrc(null);
    setImageName('Motif personnalisé');
    setSourceBuffer(null);
    setSourceThumbnailUrl(null);
    setNaturalSize(null);
    setImportError(null);
    setPatternMeta((prev) => ({
      ...prev,
      title: 'Motif personnalisé',
    }));
    initBlankChart(blankCols, blankRows, maxColors);
  };

  const handleClearImage = () => {
    handleStartBlankGrid();
  };

  const handleChangeMaxColors = (nextCount: number) => {
    setMaxColors(nextCount);
    if (imageSrc === null) {
      const resized = resizeBlankChartPalette(indices, palette, nextCount);
      setPalette(resized.palette);
      setIndices(resized.indices);
      setActivePaintColorIndex((prev) =>
        Math.max(0, Math.min(resized.palette.length - 1, prev))
      );
    }
  };

  const handleUpdateColorHex = (index: number, newHex: string) => {
    const upperHex = newHex.toUpperCase();
    const rgb = hexToRgb(upperHex);
    setPalette((prev) =>
      prev.map((c, i) => (i === index ? { ...c, hex: upperHex, rgb } : c))
    );
    setIsPaletteModified(true);
  };

  const handleMergeOrDeleteColor = (removeIndex: number, targetIndex?: number) => {
    const result = mergeOrDeletePaletteColor(
      indices,
      palette,
      removeIndex,
      targetIndex
    );
    setPalette(result.palette);
    setIndices(result.indices);
    setIsPaletteModified(true);
    setUndoStack([]);
    setActivePaintColorIndex((prev) =>
      Math.max(0, Math.min(result.palette.length - 1, prev))
    );
  };

  const handlePaintCell = (cellIdx: number) => {
    if (cellIdx < 0 || cellIdx >= indices.length) return;
    if (!strokeSnapshotRef.current) {
      strokeSnapshotRef.current = new Uint16Array(indices);
    }
    if (indices[cellIdx] === activePaintColorIndex) return;

    const next = new Uint16Array(indices);
    next[cellIdx] = activePaintColorIndex;
    setIndices(next);
    setPalette((prev) => recomputePaletteCounts(next, prev));
    setIsPaletteModified(true);
  };

  const handleCommitPaintStroke = () => {
    if (strokeSnapshotRef.current) {
      const snapshot = strokeSnapshotRef.current;
      strokeSnapshotRef.current = null;
      setUndoStack((prev) => [...prev.slice(-19), snapshot]);
    }
  };

  const handleUndoPaint = () => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setIndices(last);
      setPalette((p) => recomputePaletteCounts(last, p));
      return prev.slice(0, -1);
    });
  };

  const analysis = useMemo(() => {
    return analyzeKnittingChart(indices, palette, gridDims.cols, gridDims.rows);
  }, [indices, palette, gridDims.cols, gridDims.rows]);

  const buildHighResExportCanvas = (): HTMLCanvasElement => {
    const exportCanvas = document.createElement('canvas');
    const cellW = gridDims.cols <= 65 ? 28 : gridDims.cols <= 105 ? 22 : 18;
    renderKnittingChartCanvas({
      canvas: exportCanvas,
      indices,
      palette,
      cols: gridDims.cols,
      rows: gridDims.rows,
      stitchRatio,
      cellWidth: cellW,
      showGrid,
      showNumbers,
      showSymbols,
      includeLegend: true,
      title: imageName ? `Diagramme de jacquard — ${imageName}` : 'Diagramme de jacquard',
      pixelRatio: 2,
    });
    return exportCanvas;
  };

  const handleDownloadPng = () => {
    if (indices.length === 0 || palette.length === 0) return;
    const exportCanvas = buildHighResExportCanvas();
    exportCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `diagramme-jacquard-${gridDims.cols}x${gridDims.rows}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  const buildFallbackChartThumbnail = (): string | null => {
    if (indices.length === 0 || palette.length === 0) return null;
    const canvas = document.createElement('canvas');
    renderKnittingChartCanvas({
      canvas,
      indices,
      palette,
      cols: gridDims.cols,
      rows: gridDims.rows,
      stitchRatio,
      cellWidth: 6,
      showGrid: false,
      showNumbers: false,
      showSymbols: false,
      includeLegend: false,
      pixelRatio: 1,
    });
    return canvas.toDataURL('image/jpeg', 0.9);
  };

  const handleOpenPdfModal = () => {
    if (indices.length === 0 || palette.length === 0) return;
    if (!sourceBuffer) {
      setSourceThumbnailUrl(buildFallbackChartThumbnail());
    }
    setPatternMeta((prev) => ({
      ...prev,
      title: prev.title || imageName || 'Motif personnalisé',
      includeSymbolsInPdf: showSymbols,
      includeGridInPdf: showGrid,
      includeNumbersInPdf: showNumbers,
      yarnInfo: formatYarnSummary(yarnSpecs, calculatedGauge),
      needleInfo: formatNeedleSummary(yarnSpecs.needleMm),
      gauge: {
        stitchesPer10Cm: calculatedGauge.stitchesPer10Cm,
        rowsPer10Cm: calculatedGauge.rowsPer10Cm,
      },
    }));
    setIsPdfModalOpen(true);
  };

  const handleRequestBrowserPrint = (chartUrl: string) => {
    setPrintImageUrl(chartUrl);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 100);
    });
  };

  const scrollToSection = (id: string, tab?: ActiveTab) => {
    if (tab) setActiveTab(tab);
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const hasChart = Boolean(indices.length > 0 && palette.length > 0);

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-[#F6F6F4] text-zinc-900">
        {/* Top Bar Contract: 3 zones separated by gap-8 */}
        <header className="border-b border-zinc-200 bg-white">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3.5 sm:gap-8 sm:px-6">
            {/* Zone 1: Single-line brand wordmark */}
            <a
              href="#top"
              className="font-display text-base sm:text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0"
            >
              Maille &amp; Diagramme
            </a>

            {/* Zone 2: Concise single-line navigation links */}
            <nav
              aria-label="Navigation principale"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600"
            >
              <button
                type="button"
                onClick={() => scrollToSection('import')}
                className="transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Importer
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('palette')}
                className="transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Palette
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('workspace', 'chart')}
                className="transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Diagramme
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('workspace', 'advice')}
                className="transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Conseils tricot
              </button>
            </nav>

            {/* Zone 3: Single primary action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={!hasChart}
                className="inline-flex items-center gap-2 rounded-lg bg-[#23466E] px-3 sm:px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3757] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Télécharger le diagramme (PNG)</span>
                <span className="sm:hidden">Exporter PNG</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main 2-Zone Studio Layout */}
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start">
          {/* Left Zone: Control Panel */}
          <aside
            aria-label="Panneau de réglages du diagramme"
            className="w-full shrink-0 rounded-xl border border-zinc-200 bg-white p-5 space-y-6 lg:w-[360px] xl:w-[380px]"
          >
            <ImageImportPanel
              imageSrc={imageSrc}
              imageName={imageName}
              naturalSize={naturalSize}
              errorMessage={importError}
              onSelectFile={handleSelectFile}
              onSelectSample={handleSelectSample}
              onStartBlankGrid={handleStartBlankGrid}
              onClearImage={handleClearImage}
            />

            <hr className="border-zinc-200" />

            <GridSettingsPanel
              cols={gridDims.cols}
              rows={gridDims.rows}
              stitchRatio={stitchRatio}
              samplingMode={samplingMode}
              onChangeCols={setTargetCols}
              onChangeRatio={setStitchRatio}
              onChangeSampling={setSamplingMode}
            />

            <hr className="border-zinc-200" />

            <PalettePanel
              maxColors={maxColors}
              palette={palette}
              totalStitches={gridDims.cols * gridDims.rows}
              activePaintColorIndex={activePaintColorIndex}
              isPaintMode={toolMode === 'paint'}
              isModified={isPaletteModified}
              onChangeMaxColors={handleChangeMaxColors}
              onUpdateColorHex={handleUpdateColorHex}
              onMergeOrDeleteColor={handleMergeOrDeleteColor}
              onSelectPaintColor={(idx) => {
                setActivePaintColorIndex(idx);
                setToolMode('paint');
              }}
              onResetPalette={() => {
                if (sourceBuffer) {
                  runQuantization();
                } else {
                  initBlankChart(gridDims.cols, gridDims.rows, maxColors);
                }
              }}
            />

            <hr className="border-zinc-200" />

            <YarnGaugePanel
              specs={yarnSpecs}
              gauge={calculatedGauge}
              cols={gridDims.cols}
              rows={gridDims.rows}
              onChangeSpecs={setYarnSpecs}
            />
          </aside>

          {/* Right Zone: Interactive Preview & Advice */}
          <section
            id="workspace"
            aria-label="Prévisualisation interactive du diagramme"
            className="min-w-0 flex-1 space-y-4"
          >
            {/* Workspace Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-3.5 py-3 sm:px-4">
              <div
                role="tablist"
                aria-label="Vues de l'espace de prévisualisation"
                className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-zinc-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'chart'}
                  onClick={() => setActiveTab('chart')}
                  className={`rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
                    activeTab === 'chart'
                      ? 'bg-white text-zinc-900 shadow-2xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Diagramme interactif
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'advice'}
                  onClick={() => setActiveTab('advice')}
                  className={`rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
                    activeTab === 'advice'
                      ? 'bg-white text-zinc-900 shadow-2xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Conseils tricot
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {hasChart && (
                  <p className="hidden sm:block font-mono text-xs tabular-nums text-zinc-500">
                    {gridDims.cols} × {gridDims.rows} mailles · {palette.length} couleurs
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleOpenPdfModal}
                  disabled={!hasChart}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Exporter en PDF / Imprimer</span>
                </button>
              </div>
            </div>

            {/* Active Workspace Content */}
            {!hasChart ? (
              <div className="flex min-h-[480px] flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-500">
                  <ImagePlus className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Aucune image sélectionnée
                </h2>
                <p className="mt-1 max-w-md text-sm text-zinc-500">
                  Importez une image (PNG, JPG ou WEBP) dans le panneau de gauche
                  ou choisissez l’un des modèles prêts à tricoter pour générer votre
                  grille de jacquard.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {SAMPLE_MOTIFS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectSample(s)}
                      className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-[#23466E] hover:text-[#23466E] whitespace-nowrap shrink-0"
                    >
                      Charger « {s.label} »
                    </button>
                  ))}
                </div>
              </div>
            ) : activeTab === 'chart' ? (
              <ChartPreviewCanvas
                indices={indices}
                palette={palette}
                cols={gridDims.cols}
                rows={gridDims.rows}
                stitchRatio={stitchRatio}
                showGrid={showGrid}
                showNumbers={showNumbers}
                showSymbols={showSymbols}
                toolMode={toolMode}
                activePaintColorIndex={activePaintColorIndex}
                canUndo={undoStack.length > 0}
                onToggleGrid={() => setShowGrid((v) => !v)}
                onToggleNumbers={() => setShowNumbers((v) => !v)}
                onToggleSymbols={() => setShowSymbols((v) => !v)}
                onChangeToolMode={setToolMode}
                onPaintCell={handlePaintCell}
                onCommitPaintStroke={handleCommitPaintStroke}
                onUndoPaint={handleUndoPaint}
                onSelectPaintColor={(idx) => {
                  setActivePaintColorIndex(idx);
                  setToolMode('paint');
                }}
              />
            ) : (
              <KnittingAdvicePanel
                analysis={analysis}
                palette={palette}
                stitchRatio={stitchRatio}
                yarnSpecs={yarnSpecs}
                calculatedGauge={calculatedGauge}
              />
            )}
          </section>
        </main>
      </div>

      {/* PDF & Print preview modal */}
      <PdfExportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        indices={indices}
        palette={palette}
        cols={gridDims.cols}
        rows={gridDims.rows}
        stitchRatio={stitchRatio}
        analysis={analysis}
        meta={patternMeta}
        onChangeMeta={setPatternMeta}
        sourceThumbnailDataUrl={sourceThumbnailUrl}
        sourceAspectRatio={
          naturalSize && naturalSize.height > 0
            ? naturalSize.width / naturalSize.height
            : 1
        }
        onRequestBrowserPrint={handleRequestBrowserPrint}
      />

      {/* A4 Print-only view */}
      <PrintSheet
        printImageUrl={printImageUrl}
        sourceThumbnailUrl={sourceThumbnailUrl}
        analysis={analysis}
        palette={palette}
        stitchRatio={stitchRatio}
        meta={patternMeta}
      />
    </>
  );
}
