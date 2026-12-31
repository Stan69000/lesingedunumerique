// Décryptage « Ce que cachent les images ». Le paysage est calculé ici plutôt que
// relu sur un canvas : certains navigateurs faussent exprès cette lecture pour
// protéger la vie privée, et le message caché deviendrait illisible.

export const LARGEUR = 100;
export const HAUTEUR = 76;

/** Paysage en gros pixels (RGBA), toujours identique. */
export function paysage() {
  const image = new Uint8ClampedArray(LARGEUR * HAUTEUR * 4).fill(255);
  let graine = 123;
  const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  const rect = (x0, y0, l, h, couleur) => {
    const x = Math.floor(x0), y = Math.floor(y0), n = parseInt(couleur.slice(1), 16);
    for (let j = Math.max(0, y); j < Math.min(HAUTEUR, y + h); j++) {
      for (let i = Math.max(0, x); i < Math.min(LARGEUR, x + l); i++) {
        image.set([n >> 16, (n >> 8) & 255, n & 255], (j * LARGEUR + i) * 4);
      }
    }
  };
  const ciel = ['#0c2943', '#123959', '#155174', '#206983', '#4a9297', '#f2a060', '#ffbb62'];
  for (let y = 0; y < HAUTEUR; y++) rect(0, y, LARGEUR, 1, ciel[Math.min(6, Math.floor(y / 7))]);
  for (let i = 0; i < 80; i++) rect(hasard() * LARGEUR, hasard() * 31, 1, 1, ['#5687a3', '#96c7be', '#ffda7c'][i % 3]);
  for (let i = -14; i <= 14; i++) {
    const l = Math.round(Math.sqrt(196 - i * i));
    rect(53 - l, 32 + i, 2 * l + 1, 1, i < 3 ? '#ffe392' : '#ffb545');
  }
  for (let i = 0; i < 12; i++) rect(hasard() * 90, 33 + hasard() * 11, Math.floor(hasard() * 18 + 4), 1, '#ffb96a');
  for (let x = 0; x < LARGEUR; x++) {
    rect(x, 39 - Math.abs(x - 53) * .27 + 4 * Math.sin(x * .2) + 2 * hasard(), 1, 48, '#256382');
    rect(x, 45 - Math.abs(x - 53) * .32 + 3 * Math.sin(x * .15) + hasard() * 2, 1, 42, '#124463');
    rect(x, 49, 1, 28, '#358a97');
  }
  for (let i = 0; i < 195; i++) {
    const y = 49 + hasard() * 27;
    rect(hasard() * LARGEUR, y, Math.floor(hasard() * 8 + 1), 1, i % 2 ? '#50b3aa' : '#216e89');
    if (i % 4 === 0) rect(48 + hasard() * 10, y, Math.floor(hasard() * 7 + 1), 1, i % 3 ? '#ffd66f' : '#fc9660');
  }
  for (let x = 0; x < LARGEUR; x++) {
    const y = 74 - (Math.abs(x - 53) / 50) ** 1.5 * 26 + Math.sin(x * .25);
    rect(x, y, 1, 35, '#0c2943');
    if (x % 4 === 0 && (x < 38 || x > 73)) {
      const h = 5 + hasard() * 14;
      for (let i = 0; i < h; i++) rect(x - Math.floor(i * .24), y - h + i, 2 * Math.floor(i * .24) + 1, 1, '#0c2943');
    }
  }
  return image;
}

const bleu = (pixel) => pixel * 4 + 2;

function poser(image, octets) {
  octets.forEach((octet, n) => {
    for (let b = 0; b < 8; b++) {
      const i = bleu(n * 8 + b);
      image[i] = (image[i] & 254) | ((octet >> (7 - b)) & 1);
    }
  });
}

/** Une phrase répétée sur toute l'image, pour la loupe d'ouverture. */
export function remplir(source, phrase) {
  const image = new Uint8ClampedArray(source);
  const motif = new TextEncoder().encode(phrase);
  poser(image, Array.from({ length: (LARGEUR * HAUTEUR) / 8 }, (_, n) => motif[n % motif.length]));
  return image;
}

/** Range un mot dans le dernier bit de bleu : sa taille sur un octet, puis son texte. */
export function cacher(source, mot) {
  const octets = new TextEncoder().encode(mot);
  if (octets.length > 255) throw new RangeError('Mot trop long');
  const image = new Uint8ClampedArray(source);
  poser(image, [octets.length, ...octets]);
  return image;
}

const octet = (image, n) => {
  let v = 0;
  for (let b = 0; b < 8; b++) v = (v << 1) | (image[bleu(n * 8 + b)] & 1);
  return v;
};

export const lire = (image) =>
  new TextDecoder().decode(Uint8Array.from({ length: octet(image, 0) }, (_, i) => octet(image, i + 1)));

/** Pixels modifiés entre deux images. */
export function differences(a, b) {
  const pixels = [];
  for (let p = 0; p < a.length / 4; p++) if (a[bleu(p)] !== b[bleu(p)]) pixels.push(p);
  return pixels;
}

/** Les groupes de huit pixels, un par caractère, dans l'ordre de l'image. */
export function groupes(image) {
  const taille = octet(image, 0);
  let n = 1;
  return [
    { nom: `Taille : ${taille} groupe${taille > 1 ? 's' : ''} de huit`, debut: 0, fin: 8 },
    ...[...lire(image)].map((c) => {
      const debut = n * 8;
      n += new TextEncoder().encode(c).length;
      return { nom: c === ' ' ? '(espace)' : c, debut, fin: n * 8 };
    }),
  ];
}

const dessin = (lignes, x0, y0) => lignes.flatMap((ligne, y) => [...ligne].flatMap((c, x) => (c === '1'
  ? [0, 1, LARGEUR, LARGEUR + 1].map((d) => (y0 + y * 2) * LARGEUR + x0 + x * 2 + d) : [])));

/** Cœur caché dans le soleil. */
export const COEUR = dessin(['01010', '11111', '11111', '01110', '00100'], 48, 22);

export const FORMES = {
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
};

export const LETTRES = [
  { lettre: 'B', x: 14, y: 12, lieu: 'dans le ciel, à gauche' },
  { lettre: 'R', x: 53, y: 26, lieu: 'dans le soleil' },
  { lettre: 'A', x: 85, y: 38, lieu: 'dans la montagne, à droite' },
  { lettre: 'V', x: 55, y: 61, lieu: 'dans l’eau du lac' },
  { lettre: 'O', x: 12, y: 64, lieu: 'en bas à gauche, dans la forêt' },
];
export const pixelsLettre = ({ lettre, x, y }) => dessin(FORMES[lettre], x - 5, y - 7);

/** Ajoute du bleu à certains pixels. */
export function bleuir(source, pixels, crans) {
  const image = new Uint8ClampedArray(source);
  for (const p of pixels) image[bleu(p)] += crans;
  return image;
}
