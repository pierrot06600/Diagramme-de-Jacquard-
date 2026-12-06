import { ChartAnalysis, PaletteColor, TechniqueRecommendation } from '../types/knitting';

export function analyzeKnittingChart(
  indices: Uint16Array,
  palette: PaletteColor[],
  cols: number,
  rows: number
): ChartAnalysis {
  const totalStitches = cols * rows;
  if (totalStitches === 0 || indices.length === 0 || palette.length === 0) {
    return {
      totalStitches: 0,
      cols,
      rows,
      colorCount: palette.length,
      maxColorsPerRow: 0,
      avgColorsPerRow: 0,
      rowsWithThreePlusColors: 0,
      maxRunLength: 0,
      recommendation: 'jacquard',
      recommendationTitle: 'Jacquard à fils flottants',
      recommendationSummary: 'Importez une image pour analyser la structure des rangs.',
      tips: [],
    };
  }

  let maxColorsPerRow = 0;
  let totalRowColorSum = 0;
  let rowsWithThreePlusColors = 0;
  let maxRunLength = 0;

  for (let r = 0; r < rows; r++) {
    const rowColors = new Set<number>();
    let currentRun = 0;
    let prevColor = -1;

    for (let c = 0; c < cols; c++) {
      const colorIdx = indices[r * cols + c];
      rowColors.add(colorIdx);

      if (colorIdx === prevColor) {
        currentRun++;
      } else {
        if (currentRun > maxRunLength) maxRunLength = currentRun;
        prevColor = colorIdx;
        currentRun = 1;
      }
    }
    if (currentRun > maxRunLength) maxRunLength = currentRun;

    const distinctCount = rowColors.size;
    if (distinctCount > maxColorsPerRow) maxColorsPerRow = distinctCount;
    if (distinctCount >= 3) rowsWithThreePlusColors++;
    totalRowColorSum += distinctCount;
  }

  const avgColorsPerRow = Number((totalRowColorSum / rows).toFixed(1));

  let recommendation: TechniqueRecommendation = 'jacquard';
  let recommendationTitle = 'Jacquard à fils flottants (Stranded)';
  let recommendationSummary = '';

  if (maxColorsPerRow >= 4 || (rowsWithThreePlusColors > rows * 0.25 && maxRunLength > 10)) {
    recommendation = 'intarsia';
    recommendationTitle = 'Intarsia ou technique mixte (avec point de maille)';
    recommendationSummary = `Votre diagramme comporte jusqu'à ${maxColorsPerRow} couleurs sur un même rang (${rowsWithThreePlusColors} rangs avec 3 couleurs ou plus) et des aplats jusqu'à ${maxRunLength} mailles. L'intarsia (avec une bobinette par zone) ou le point de maille (duplicate stitch) pour les petits détails éviteront d'épaissir le tricot avec trop de fils flottants.`;
  } else if (maxColorsPerRow === 3 || maxRunLength > 12) {
    recommendation = 'hybrid';
    recommendationTitle = 'Jacquard à fils flottants + point de maille (ou intarsia)';
    recommendationSummary = `La majorité des rangs utilisent 2 couleurs (moyenne de ${avgColorsPerRow} couleurs/rang), avec ponctuellement jusqu'à ${maxColorsPerRow} couleurs sur un rang et des séquences jusqu'à ${maxRunLength} mailles. Tricotez les 2 couleurs principales en jacquard à fils flottants, et rebrodez la 3ᵉ couleur au point de maille (duplicate stitch) ou utilisez l'intarsia pour les grandes zones unies.`;
  } else {
    recommendation = 'jacquard';
    recommendationTitle = 'Jacquard à fils flottants (Stranded colorwork)';
    recommendationSummary = `Idéal pour le jacquard classique : chaque rang ne dépasse pas ${maxColorsPerRow} couleur${maxColorsPerRow > 1 ? 's' : ''} (moyenne ${avgColorsPerRow}/rang) avec des séquences régulières. Travaillez à deux fils sans couper la laine entre les motifs.`;
  }

  const tips: string[] = [
    'Tension des fils flottants : croisez les fils sur l’envers toutes les 3 à 5 mailles maximum pour garder une élasticité régulière et éviter que le motif ne gondole.',
    'Sens de lecture à plat (aller-retour) : lisez la grille de bas en haut. Les rangs impairs (numérotés à droite, côté endroit) se lisent de droite à gauche ; les rangs pairs (numérotés à gauche, côté envers) se lisent de gauche à droite.',
    'Tricot en rond : si vous tricotez en circulaire, tous les rangs sont sur l’endroit et se lisent toujours de droite à gauche.',
    'Blocage recommandé : après avoir terminé l’ouvrage, lavez et bloquez votre tricot à plat pour détendre les mailles et unifier la tension du jacquard.',
  ];

  if (maxRunLength > 6) {
    tips.unshift(
      `Longueur de fil flottant détectée (${maxRunLength} mailles max.) : veillez à bien fixer le fil inactif tous les 4 à 5 mailles (capture de fil / jacquard tissé) ou utilisez l'intarsia sur les grands aplats.`
    );
  }

  return {
    totalStitches,
    cols,
    rows,
    colorCount: palette.length,
    maxColorsPerRow,
    avgColorsPerRow,
    rowsWithThreePlusColors,
    maxRunLength,
    recommendation,
    recommendationTitle,
    recommendationSummary,
    tips,
  };
}
