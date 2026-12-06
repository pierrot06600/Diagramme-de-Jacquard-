import { ChartAnalysis, PaletteColor, StitchRatio } from '../types/knitting';
import { getContrastingStroke } from '../utils/color';
import {
  buildPatternReadingSteps,
  buildYarnRoleEntries,
  computeMotifDimensionsCm,
  formatSpacedPatternTitle,
  PATTERN_ABBREVIATIONS,
  PatternMetadata,
} from '../utils/patternSheet';
import { KNITTING_SYMBOLS } from '../utils/symbols';

interface PatternSheetPagesProps {
  chartImageUrl: string | null;
  sourceThumbnailUrl: string | null;
  analysis: ChartAnalysis;
  palette: PaletteColor[];
  stitchRatio: StitchRatio;
  meta: PatternMetadata;
  isPrintMode?: boolean;
}

export function PatternSheetPages({
  chartImageUrl,
  sourceThumbnailUrl,
  analysis,
  palette,
  stitchRatio,
  meta,
  isPrintMode = false,
}: PatternSheetPagesProps) {
  const spacedTitle = formatSpacedPatternTitle(meta.title);
  const yarnRoles = buildYarnRoleEntries(palette, analysis.totalStitches);
  const dimsCm = computeMotifDimensionsCm(analysis.cols, analysis.rows, meta.gauge);
  const readingSteps = buildPatternReadingSteps(analysis, stitchRatio);

  const pageClass = isPrintMode
    ? 'bg-white text-zinc-900 px-1 py-1'
    : 'mx-auto w-full max-w-[760px] bg-white text-zinc-900 shadow-md border border-zinc-200 px-7 py-7 sm:px-10 sm:py-9';

  return (
    <div className={isPrintMode ? 'space-y-0' : 'space-y-6'}>
      {/* PAGE 1: FICHE PATRON & INSTRUCTIONS */}
      <article
        aria-label="Page 1 de la fiche patron"
        className={`${pageClass} ${isPrintMode ? 'break-after-page' : ''}`}
      >
        {/* Spaced Editorial Title */}
        <header className="mb-6 text-center">
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-widest text-zinc-900">
            {spacedTitle}
          </h2>
          <div className="mx-auto mt-2 h-[2px] w-16 bg-[#23466E]" />
        </header>

        {/* Two-column editorial grid matching Seascape p.1 */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 print:grid-cols-2">
          {/* LEFT COLUMN */}
          <div className="space-y-5">
            {/* Thumbnail + Intro */}
            <div className="flex items-start gap-3.5">
              {sourceThumbnailUrl && (
                <div className="w-24 shrink-0 overflow-hidden border border-zinc-300 bg-zinc-50 p-1">
                  <img
                    src={sourceThumbnailUrl}
                    alt={`Aperçu du motif : ${meta.title}`}
                    className="h-24 w-full object-contain"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1 text-[11px] leading-relaxed text-zinc-700 space-y-2">
                <p>
                  Ce diagramme de jacquard a été préparé sur{' '}
                  <strong className="font-semibold text-zinc-900">
                    {analysis.cols} mailles et {analysis.rows} rangs
                  </strong>{' '}
                  ({analysis.totalStitches.toLocaleString('fr-FR')} mailles au total) avec{' '}
                  {palette.length} couleur{palette.length > 1 ? 's' : ''}.
                </p>
                <p>
                  La grille respecte le ratio{' '}
                  {stitchRatio === '4:5' ? 'jersey tricot (4:5)' : 'carré (1:1)'} afin
                  d’éviter toute déformation verticale lors du tricotage.
                </p>
              </div>
            </div>

            {/* LAINE & COULEURS */}
            <section className="space-y-2">
              <h3 className="border-b border-zinc-700 pb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                Laine &amp; Couleurs
              </h3>
              {meta.yarnInfo.trim() && (
                <p className="text-[11px] leading-relaxed text-zinc-700">
                  {meta.yarnInfo}
                </p>
              )}
              <ul className="space-y-1.5 pt-0.5">
                {yarnRoles.map(({ roleCode, color, percentage }) => {
                  const sym = KNITTING_SYMBOLS[color.symbolId % KNITTING_SYMBOLS.length];
                  return (
                    <li
                      key={color.id}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="inline-flex h-4 w-4 shrink-0 items-center justify-center border border-zinc-700 text-[9px] font-bold"
                          style={{
                            backgroundColor: color.hex,
                            color: getContrastingStroke(color.rgb),
                          }}
                          aria-hidden="true"
                        >
                          {meta.includeSymbolsInPdf ? sym.char : ''}
                        </span>
                        <span className="font-semibold text-zinc-900 truncate">
                          {roleCode} — Couleur {color.code}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] tabular-nums text-zinc-600 shrink-0">
                        {color.hex} · {color.count.toLocaleString('fr-FR')} m. ({percentage} %)
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* MATÉRIEL & TECHNIQUE */}
            <section className="space-y-2">
              <h3 className="border-b border-zinc-700 pb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                Matériel &amp; Technique
              </h3>
              {meta.needleInfo.trim() && (
                <div className="text-[11px] leading-relaxed text-zinc-700">
                  <p className="font-semibold text-zinc-900">Aiguilles &amp; accessoires :</p>
                  <p>{meta.needleInfo}</p>
                </div>
              )}
              <div className="text-[11px] leading-relaxed text-zinc-700">
                <p className="font-semibold text-zinc-900">
                  Technique conseillée : {analysis.recommendationTitle}
                </p>
                <p className="mt-0.5">{analysis.recommendationSummary}</p>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-5">
            {/* ÉCHANTILLON */}
            <section className="space-y-1.5">
              <h3 className="border-b border-zinc-700 pb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                Échantillon
              </h3>
              <p className="text-[11px] text-zinc-800">
                {meta.gauge.stitchesPer10Cm} m. et {meta.gauge.rowsPer10Cm} rangs = 10 cm en jersey.
              </p>
              <p className="text-[11px] text-zinc-600">
                Taille estimée du motif :{' '}
                <strong className="font-semibold text-zinc-900">
                  {dimsCm.widthCm} cm (larg.) × {dimsCm.heightCm} cm (haut.)
                </strong>
              </p>
            </section>

            {/* GRILLE & REPÈRES */}
            <section className="space-y-1.5">
              <h3 className="border-b border-zinc-700 pb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                Grille &amp; Repères
              </h3>
              <p className="text-[11px] text-zinc-800">
                Grille : {analysis.cols} mailles × {analysis.rows} rangs (
                {analysis.totalStitches.toLocaleString('fr-FR')} m.)
              </p>
              <p className="text-[11px] text-zinc-600">
                Couleurs / rang : {analysis.maxColorsPerRow} max (moy.{' '}
                {analysis.avgColorsPerRow}) · Plus long aplat : {analysis.maxRunLength} m.
              </p>
            </section>

            {/* NOTES (Shaded header + light tint box) */}
            <section>
              <h3 className="bg-zinc-200 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                Notes
              </h3>
              <div className="bg-zinc-100/90 px-2.5 py-2.5 text-[11px] leading-relaxed text-zinc-700">
                {meta.notes.trim() ||
                  'Veillez à maintenir une tension souple sur les fils flottants à l’envers du travail. Bloquez votre ouvrage à plat après avoir rentré les fils pour révéler la régularité des mailles.'}
              </div>
            </section>

            {/* INSTRUCTIONS / LECTURE DU DIAGRAMME */}
            <section className="space-y-2">
              <h3 className="bg-zinc-200 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                Instructions / Lecture du diagramme
              </h3>
              <ol className="space-y-1.5 text-[11px] leading-relaxed text-zinc-700">
                {readingSteps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-[10px] font-bold text-zinc-900 pt-0.5">
                      {i + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>

        {/* Page 1 Footer */}
        <footer className="mt-7 flex items-center justify-between border-t border-zinc-300 pt-2 text-[10px] text-zinc-500">
          <span>Fiche patron générée par Maille &amp; Diagramme | {meta.title}</span>
          <span className="font-mono">p.1/2</span>
        </footer>
      </article>

      {/* PAGE 2: DIAGRAMME COMPLET + LÉGENDE + ABRÉVIATIONS */}
      <article aria-label="Page 2 de la fiche patron" className={pageClass}>
        <header className="mb-4 text-center">
          <h2 className="font-display text-base sm:text-lg font-bold tracking-widest text-zinc-900">
            {spacedTitle}
          </h2>
        </header>

        <section className="space-y-3">
          <h3 className="bg-zinc-200 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
            Diagramme principal ({analysis.cols} m. × {analysis.rows} rgs)
          </h3>

          <div className="flex justify-center py-1">
            {chartImageUrl ? (
              <img
                src={chartImageUrl}
                alt={`Diagramme de jacquard ${analysis.cols} par ${analysis.rows}`}
                className="max-h-[430px] print:max-h-[155mm] w-auto max-w-full object-contain"
              />
            ) : (
              <div className="flex h-48 w-full items-center justify-center border border-dashed border-zinc-300 text-xs text-zinc-500">
                Préparation du diagramme...
              </div>
            )}
          </div>
        </section>

        {/* Bottom 2-Column Legend & Abbreviations matching Seascape p.3 */}
        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-12 print:grid-cols-12">
          <section className="md:col-span-7 print:col-span-7 space-y-2">
            <h3 className="border-b border-zinc-700 pb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
              Légende des couleurs &amp; symboles
            </h3>
            <div
              className={`grid gap-x-4 gap-y-1.5 ${
                yarnRoles.length > 6 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {yarnRoles.map(({ roleCode, color, percentage }) => {
                const sym = KNITTING_SYMBOLS[color.symbolId % KNITTING_SYMBOLS.length];
                return (
                  <div
                    key={color.id}
                    className="flex items-center justify-between gap-2 text-[10.5px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center border border-zinc-700 text-[9px] font-bold"
                        style={{
                          backgroundColor: color.hex,
                          color: getContrastingStroke(color.rgb),
                        }}
                        aria-hidden="true"
                      >
                        {sym.char}
                      </span>
                      <span className="font-semibold text-zinc-900 truncate">
                        {roleCode} ({color.code})
                      </span>
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-zinc-600 shrink-0">
                      {color.hex} · {color.count.toLocaleString('fr-FR')} m. ({percentage}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="md:col-span-5 print:col-span-5 space-y-2">
            <h3 className="border-b border-zinc-700 pb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
              Abréviations
            </h3>
            <dl className="space-y-1 text-[10px] leading-snug text-zinc-700">
              {PATTERN_ABBREVIATIONS.map((item) => (
                <div key={item.abbr} className="flex gap-1.5">
                  <dt className="w-16 shrink-0 font-bold text-zinc-900">{item.abbr} :</dt>
                  <dd className="min-w-0 flex-1">{item.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* Page 2 Footer */}
        <footer className="mt-6 flex items-center justify-between border-t border-zinc-300 pt-2 text-[10px] text-zinc-500">
          <span>Fiche patron générée par Maille &amp; Diagramme | {meta.title}</span>
          <span className="font-mono">p.2/2</span>
        </footer>
      </article>
    </div>
  );
}
