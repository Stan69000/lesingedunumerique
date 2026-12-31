import { HAUTEUR, LARGEUR, paysage, remplir } from '../lib/images-cachees.mjs';

export const pinceau = (c: HTMLCanvasElement) => c.getContext('2d')!;
export const poser = (c: HTMLCanvasElement, image: Uint8ClampedArray) =>
  pinceau(c).putImageData(new ImageData(image as Uint8ClampedArray<ArrayBuffer>, LARGEUR, HAUTEUR), 0, 0);

export function planche(image: Uint8ClampedArray) {
  const c = document.createElement('canvas');
  c.width = LARGEUR;
  c.height = HAUTEUR;
  poser(c, image);
  return c;
}

export const encre = (image: Uint8ClampedArray, i: number, seuil: number) =>
  (image[i] * .3 + image[i + 1] * .6 + image[i + 2] * .1 > seuil ? '#0b1120' : '#f1f5f9');

/** Position du pointeur dans un dessin de 800 × 608. */
export function pointer(c: HTMLCanvasElement, e: PointerEvent): [number, number] {
  const b = c.getBoundingClientRect();
  return [(e.clientX - b.left) / b.width * 800, (e.clientY - b.top) / b.height * 608];
}

/** Paysage de couverture : la loupe montre le vrai dernier bit de bleu, où une phrase est rangée. */
export function suivreLoupe(couverture: HTMLCanvasElement) {
  const source = paysage();
  const fond = planche(source);
  const phrase = remplir(source, 'Bravo, vous avez trouvé la phrase cachée par Octet. ');
  function loupe(mx: number, my: number) {
    const g = pinceau(couverture);
    const rayon = 128, cote = 32;
    g.imageSmoothingEnabled = false;
    g.drawImage(fond, 0, 0, 800, 608);
    g.save();
    g.beginPath(); g.arc(mx, my, rayon, 0, 7); g.clip();
    g.fillStyle = '#0b1120'; g.fill();
    g.font = '700 17px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const cx = mx / 8, cy = my / 8;
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      const px = Math.floor(cx) + i, py = Math.floor(cy) + j;
      const k = (Math.min(HAUTEUR - 1, Math.max(0, py)) * LARGEUR + Math.min(LARGEUR - 1, Math.max(0, px))) * 4;
      const X = mx + (px - cx) * cote, Y = my + (py - cy) * cote;
      g.fillStyle = `rgb(${phrase[k]},${phrase[k + 1]},${phrase[k + 2]})`; g.fillRect(X, Y, 31, 31);
      g.fillStyle = encre(phrase, k, 125); g.fillText(String(phrase[k + 2] & 1), X + 16, Y + 17);
    }
    g.restore();
    for (const [r, l, c] of [[rayon, 9, '#f1f5f9'], [rayon + 6, 3, '#0b1120']] as const) {
      g.lineWidth = l; g.strokeStyle = c; g.beginPath(); g.arc(mx, my, r, 0, 7); g.stroke();
    }
  }
  loupe(300, 235);
  document.fonts?.ready.then(() => loupe(300, 235));
  for (const type of ['pointermove', 'pointerdown'] as const) couverture.addEventListener(type, (e) => loupe(...pointer(couverture, e)));
}
