import tulipImg from '../assets/images/sample_botanical_tulip_1796576025940.jpg';
import foxImg from '../assets/images/sample_nordic_fox_1796576025683.jpg';
import mountainImg from '../assets/images/sample_mountain_chalet_1796576025698.jpg';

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
    src: tulipImg,
    defaultColors: 5,
  },
  {
    id: 'fox',
    label: 'Renard',
    src: foxImg,
    defaultColors: 5,
  },
  {
    id: 'mountain',
    label: 'Montagne',
    src: mountainImg,
    defaultColors: 5,
  },
];
