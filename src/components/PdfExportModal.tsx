import { Check, Download, Printer, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ChartAnalysis, PaletteColor, StitchRatio } from '../types/knitting';
import { renderKnittingChartCanvas } from '../utils/canvasRenderer';
import { PatternMetadata } from '../utils/patternSheet';
import { buildKnittingPatternPdfBlob } from '../utils/pdfExporter';
import { PatternSheetPages } from './PatternSheetPages';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  indices: Uint16Array;
  palette: PaletteColor[];
  cols: number;
  rows: number;
  stitchRatio: StitchRatio;
  analysis: ChartAnalysis;
  meta: PatternMetadata;
  onChangeMeta: (updater: (prev: PatternMetadata) => PatternMetadata) => void;
  sourceThumbnailDataUrl: string | null;
  sourceAspectRatio: number;
  onRequestBrowserPrint: (chartPreviewUrl: string) => void;
}

export function PdfExportModal({
  isOpen,
  onClose,
  indices,
  palette,
  cols,
  rows,
  stitchRatio,
  analysis,
  meta,
  onChangeMeta,
  sourceThumbnailDataUrl,
  sourceAspectRatio,
  onRequestBrowserPrint,
}: PdfExportModalProps) {
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [printHintVisible, setPrintHintVisible] = useState(false);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Reset transient feedback when reopened
  useEffect(() => {
    if (isOpen) {
      setPdfDownloaded(false);
      setPrintHintVisible(false);
    }
  }, [isOpen]);

  // Generate crisp chart preview PNG (without legend, since Page 2 displays the legend cleanly)
  const chartPreviewUrl = useMemo(() => {
    if (!isOpen || cols <= 0 || rows <= 0 || palette.length === 0) return null;
    const canvas = document.createElement('canvas');
    const cellW = cols <= 65 ? 24 : cols <= 105 ? 18 : 14;
    renderKnittingChartCanvas({
      canvas,
      indices,
      palette,
      cols,
      rows,
      stitchRatio,
      cellWidth: cellW,
      showGrid: meta.includeGridInPdf,
      showNumbers: meta.includeNumbersInPdf,
      showSymbols: meta.includeSymbolsInPdf,
      includeLegend: false,
      pixelRatio: 2,
    });
    return canvas.toDataURL('image/png');
  }, [
    isOpen,
    indices,
    palette,
    cols,
    rows,
    stitchRatio,
    meta.includeGridInPdf,
    meta.includeNumbersInPdf,
    meta.includeSymbolsInPdf,
  ]);

  if (!isOpen) return null;

  const handleDownloadPdf = () => {
    const blob = buildKnittingPatternPdfBlob({
      indices,
      palette,
      cols,
      rows,
      stitchRatio,
      analysis,
      meta,
      sourceThumbnailDataUrl,
      sourceAspectRatio,
    });
    const safeSlug =
      meta.title
        .toLowerCase()
        .replace(/\.(png|jpe?g|webp)$/i, '')
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/(^-|-$)/g, '') || 'jacquard';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patron-${safeSlug}-${cols}x${rows}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setPdfDownloaded(true);
    setTimeout(() => setPdfDownloaded(false), 3500);
  };

  const handlePrint = () => {
    if (!chartPreviewUrl) return;
    onRequestBrowserPrint(chartPreviewUrl);
    // In sandboxed iframes window.print() is often silently blocked by the browser;
    // show a helpful non-blocking hint so the user knows Télécharger le PDF always works.
    if (window.self !== window.top) {
      setPrintHintVisible(true);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-3 sm:p-6"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-modal-title"
        className="flex max-h-[92vh] w-full max-w-[1200px] flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-3 sm:px-6">
          <div>
            <h2 id="pdf-modal-title" className="text-sm sm:text-base font-bold text-zinc-900">
              Aperçu de la fiche patron (PDF / Impression)
            </h2>
            <p className="text-xs text-zinc-500">
              Format A4 · 2 pages (fiche technique + diagramme vectoriel et légende)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Imprimer</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#23466E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3757] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
            >
              {pdfDownloaded ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>PDF téléchargé</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Télécharger le PDF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l'aperçu PDF"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {printHintVisible && (
          <div
            role="status"
            className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6"
          >
            Si la fenêtre d’impression du navigateur ne s’ouvre pas dans cet aperçu intégré,
            cliquez sur <strong>« Télécharger le PDF »</strong> puis imprimez le fichier généré.
          </div>
        )}

        {/* Modal Body: Settings sidebar + A4 Preview canvas */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          {/* Left Customization Sidebar */}
          <div className="w-full shrink-0 border-b border-zinc-200 bg-zinc-50/70 p-4 space-y-4 lg:w-72 lg:overflow-y-auto lg:border-b-0 lg:border-r">
            <div className="space-y-1">
              <label htmlFor="pdf-pattern-title" className="block text-xs font-semibold text-zinc-800">
                Titre du patron
              </label>
              <input
                id="pdf-pattern-title"
                type="text"
                value={meta.title}
                onChange={(e) =>
                  onChangeMeta((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Ex. Pull Seascape"
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#23466E] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pdf-yarn-info" className="block text-xs font-semibold text-zinc-800">
                Laine / Fil suggéré
              </label>
              <input
                id="pdf-yarn-info"
                type="text"
                value={meta.yarnInfo}
                onChange={(e) =>
                  onChangeMeta((prev) => ({ ...prev, yarnInfo: e.target.value }))
                }
                placeholder="Ex. Merino DK (238 m / 100 g)"
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#23466E] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pdf-needle-info" className="block text-xs font-semibold text-zinc-800">
                Aiguilles
              </label>
              <input
                id="pdf-needle-info"
                type="text"
                value={meta.needleInfo}
                onChange={(e) =>
                  onChangeMeta((prev) => ({ ...prev, needleInfo: e.target.value }))
                }
                placeholder="Ex. Aiguilles circulaires 4 mm"
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#23466E] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-800">
                Échantillon (pour 10 × 10 cm)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="pdf-gauge-stitches" className="block text-[11px] text-zinc-600">
                    Mailles
                  </label>
                  <input
                    id="pdf-gauge-stitches"
                    type="number"
                    min={5}
                    max={60}
                    value={meta.gauge.stitchesPer10Cm}
                    onChange={(e) =>
                      onChangeMeta((prev) => ({
                        ...prev,
                        gauge: {
                          ...prev.gauge,
                          stitchesPer10Cm: Math.max(5, Math.min(60, Number(e.target.value) || 24)),
                        },
                      }))
                    }
                    className="mt-0.5 w-full rounded-md border border-zinc-300 bg-white px-2 py-1 font-mono text-xs text-zinc-900 focus:border-[#23466E] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pdf-gauge-rows" className="block text-[11px] text-zinc-600">
                    Rangs
                  </label>
                  <input
                    id="pdf-gauge-rows"
                    type="number"
                    min={5}
                    max={80}
                    value={meta.gauge.rowsPer10Cm}
                    onChange={(e) =>
                      onChangeMeta((prev) => ({
                        ...prev,
                        gauge: {
                          ...prev.gauge,
                          rowsPer10Cm: Math.max(5, Math.min(80, Number(e.target.value) || 30)),
                        },
                      }))
                    }
                    className="mt-0.5 w-full rounded-md border border-zinc-300 bg-white px-2 py-1 font-mono text-xs text-zinc-900 focus:border-[#23466E] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="pdf-notes" className="block text-xs font-semibold text-zinc-800">
                Notes du tricoteur
              </label>
              <textarea
                id="pdf-notes"
                rows={3}
                value={meta.notes}
                onChange={(e) =>
                  onChangeMeta((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Ajoutez vos notes de projet, taille ou remarques..."
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#23466E] focus:outline-none"
              />
            </div>

            <fieldset className="space-y-2 border-t border-zinc-200 pt-3">
              <legend className="text-xs font-semibold text-zinc-800">
                Options de la grille PDF
              </legend>
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={meta.includeSymbolsInPdf}
                  onChange={(e) =>
                    onChangeMeta((prev) => ({
                      ...prev,
                      includeSymbolsInPdf: e.target.checked,
                    }))
                  }
                  className="h-3.5 w-3.5 rounded border-zinc-300 accent-[#23466E]"
                />
                <span>Symboles dans les mailles</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={meta.includeGridInPdf}
                  onChange={(e) =>
                    onChangeMeta((prev) => ({
                      ...prev,
                      includeGridInPdf: e.target.checked,
                    }))
                  }
                  className="h-3.5 w-3.5 rounded border-zinc-300 accent-[#23466E]"
                />
                <span>Grille et repères 10×10</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={meta.includeNumbersInPdf}
                  onChange={(e) =>
                    onChangeMeta((prev) => ({
                      ...prev,
                      includeNumbersInPdf: e.target.checked,
                    }))
                  }
                  className="h-3.5 w-3.5 rounded border-zinc-300 accent-[#23466E]"
                />
                <span>Numéros de rangs et mailles</span>
              </label>
            </fieldset>
          </div>

          {/* Right Live A4 Preview */}
          <div className="flex-1 bg-zinc-200/75 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto">
            <PatternSheetPages
              chartImageUrl={chartPreviewUrl}
              sourceThumbnailUrl={sourceThumbnailDataUrl}
              analysis={analysis}
              palette={palette}
              stitchRatio={stitchRatio}
              meta={meta}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
