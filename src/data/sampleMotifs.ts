export interface SampleMotif {
  id: string;
  label: string;
  src: string;
  defaultColors: number;
}

export const SAMPLE_MOTIFS: SampleMotif[] = [
  {
    id: 'tulip',
    label: 'Tulipes',
    src: '/src/assets/images/sample_botanical_tulip_1796576025940.jpg',
    defaultColors: 5,
  },
  {
    id: 'fox',
    label: 'Renard',
    src: '/src/assets/images/sample_nordic_fox_1796576025683.jpg',
    defaultColors: 5,
  },
  {
    id: 'mountain',
    label: 'Montagne',
    src: '/src/assets/images/sample_mountain_chalet_1796576025698.jpg',
    defaultColors: 5,
  },
];
