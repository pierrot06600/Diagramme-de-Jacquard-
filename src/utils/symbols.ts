export interface SymbolDef {
  id: number;
  name: string;
  char: string;
}

export const KNITTING_SYMBOLS: SymbolDef[] = [
  { id: 0, name: 'Point', char: '·' },
  { id: 1, name: 'Croix', char: '×' },
  { id: 2, name: 'Triangle plein', char: '▲' },
  { id: 3, name: 'Carré plein', char: '■' },
  { id: 4, name: 'Losange plein', char: '◆' },
  { id: 5, name: 'Cercle', char: '○' },
  { id: 6, name: 'Plus', char: '+' },
  { id: 7, name: 'Barre oblique', char: '╱' },
  { id: 8, name: 'Disque', char: '●' },
  { id: 9, name: 'Triangle bas', char: '▼' },
  { id: 10, name: 'Barre inverse', char: '╲' },
  { id: 11, name: 'Carré vide', char: '□' },
  { id: 12, name: 'Losange vide', char: '◇' },
  { id: 13, name: 'Égal', char: '=' },
  { id: 14, name: 'Triangle vide', char: '△' },
  { id: 15, name: 'Étoile', char: '✳' },
];

export function drawCanvasSymbol(
  ctx: CanvasRenderingContext2D,
  symbolId: number,
  x: number,
  y: number,
  w: number,
  h: number,
  strokeColor: string
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const size = Math.min(w, h) * 0.3;
  if (size < 1.5) return;

  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = Math.max(1, Math.min(2.2, Math.min(w, h) * 0.085));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const id = ((symbolId % 16) + 16) % 16;

  switch (id) {
    case 0: {
      // Centered dot
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1.3, size * 0.42), 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 1: {
      // Cross X
      ctx.beginPath();
      ctx.moveTo(cx - size, cy - size);
      ctx.lineTo(cx + size, cy + size);
      ctx.moveTo(cx + size, cy - size);
      ctx.lineTo(cx - size, cy + size);
      ctx.stroke();
      break;
    }
    case 2: {
      // Filled triangle up
      ctx.beginPath();
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx + size, cy + size * 0.85);
      ctx.lineTo(cx - size, cy + size * 0.85);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 3: {
      // Filled square
      ctx.fillRect(cx - size * 0.85, cy - size * 0.85, size * 1.7, size * 1.7);
      break;
    }
    case 4: {
      // Filled diamond
      ctx.beginPath();
      ctx.moveTo(cx, cy - size * 1.05);
      ctx.lineTo(cx + size * 1.05, cy);
      ctx.lineTo(cx, cy + size * 1.05);
      ctx.lineTo(cx - size * 1.05, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 5: {
      // Hollow circle
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 6: {
      // Plus +
      ctx.beginPath();
      ctx.moveTo(cx - size, cy);
      ctx.lineTo(cx + size, cy);
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx, cy + size);
      ctx.stroke();
      break;
    }
    case 7: {
      // Forward slash /
      ctx.beginPath();
      ctx.moveTo(cx - size, cy + size);
      ctx.lineTo(cx + size, cy - size);
      ctx.stroke();
      break;
    }
    case 8: {
      // Filled disc
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 9: {
      // Filled triangle down
      ctx.beginPath();
      ctx.moveTo(cx - size, cy - size * 0.85);
      ctx.lineTo(cx + size, cy - size * 0.85);
      ctx.lineTo(cx, cy + size);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 10: {
      // Backslash \
      ctx.beginPath();
      ctx.moveTo(cx - size, cy - size);
      ctx.lineTo(cx + size, cy + size);
      ctx.stroke();
      break;
    }
    case 11: {
      // Hollow square
      ctx.strokeRect(cx - size * 0.85, cy - size * 0.85, size * 1.7, size * 1.7);
      break;
    }
    case 12: {
      // Hollow diamond
      ctx.beginPath();
      ctx.moveTo(cx, cy - size * 1.05);
      ctx.lineTo(cx + size * 1.05, cy);
      ctx.lineTo(cx, cy + size * 1.05);
      ctx.lineTo(cx - size * 1.05, cy);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 13: {
      // Double bar =
      ctx.beginPath();
      ctx.moveTo(cx - size, cy - size * 0.45);
      ctx.lineTo(cx + size, cy - size * 0.45);
      ctx.moveTo(cx - size, cy + size * 0.45);
      ctx.lineTo(cx + size, cy + size * 0.45);
      ctx.stroke();
      break;
    }
    case 14: {
      // Hollow triangle up
      ctx.beginPath();
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx + size, cy + size * 0.85);
      ctx.lineTo(cx - size, cy + size * 0.85);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 15:
    default: {
      // Asterisk *
      ctx.beginPath();
      ctx.moveTo(cx - size, cy);
      ctx.lineTo(cx + size, cy);
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx, cy + size);
      ctx.moveTo(cx - size * 0.72, cy - size * 0.72);
      ctx.lineTo(cx + size * 0.72, cy + size * 0.72);
      ctx.moveTo(cx + size * 0.72, cy - size * 0.72);
      ctx.lineTo(cx - size * 0.72, cy + size * 0.72);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}
