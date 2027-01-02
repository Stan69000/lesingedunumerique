import { banane, peau } from './octet.mjs';
export const alea = (g) => () => { g |= 0; g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const feuille = (L, l, fond, nervure, r) => {
  const n = 7; let haut = `M0 0 C${L * .08} ${-l * .6} ${L * .15} ${-l} ${L * .25} ${-l}`, bas = '';
  const pts = []; for (let i = 0; i < n; i++) { const t = .25 + .7 * (i + 1) / n; pts.push([L * t, l * Math.sqrt(Math.max(0, 1 - ((t - .25) / .76) ** 2))]); }
  pts.forEach(([x, y]) => { if (r() > .45) haut += ` L${x - L * .035} ${-y * .55}`; haut += ` L${x} ${-y}`; });
  pts.reverse().forEach(([x, y]) => { bas += ` L${x} ${y}`; if (r() > .45) bas += ` L${x - L * .035} ${y * .55}`; });
  let v = ''; for (let i = 1; i < 9; i++) { const x = L * i / 10; const y = l * .72 * Math.sqrt(1 - (i / 10.5) ** 2); v += `M${x} 0 L${x + L * .07} ${-y} M${x} 0 L${x + L * .07} ${y} `; }
  return `<path d="${haut} L${L} 0${bas} L${L * .25} ${l} C${L * .15} ${l} ${L * .08} ${l * .6} 0 0Z" fill="${fond}" stroke="${fond}" stroke-width="${L * .008}" stroke-linejoin="round"/><path d="M0 0 L${L * .95} 0" stroke="${nervure}" stroke-width="${L * .014}" stroke-linecap="round"/><path d="${v}" stroke="${nervure}" stroke-width="${L * .004}" fill="none" opacity=".7"/>`;
};

export const jungle = (W, H, graine = 7, { coeur = false, yeux = true } = {}) => {
  const r = alea(graine), u = Math.min(W, H);
  const plans = [['#0e3541', '#15495a', .74, .1], ['#0f5a55', '#1b7a70', .5, .0], ['#11756a', '#249483', .38, -.08]];
  let s = `<defs><radialGradient id="ciel${graine}" cx="50%" cy="46%" r="70%"><stop offset="0" stop-color="#1f6f78"/><stop offset=".45" stop-color="#10384a"/><stop offset="1" stop-color="#0b1120"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#ciel${graine})"/>`;
  if (coeur) s += `<circle cx="${W / 2}" cy="${H * .44}" r="${u * .3}" fill="#ffe89a" opacity=".13"/><circle cx="${W / 2}" cy="${H * .44}" r="${u * .22}" fill="#ffe89a" opacity=".16"/>`;
  for (let i = 0; i < 26; i++) s += `<circle cx="${r() * W}" cy="${r() * H * .9}" r="${u * (.0015 + r() * .0028)}" fill="#ffe89a" opacity="${.35 + r() * .5}"/>`;
  plans.forEach(([c, n, taille, retrait], k) => {
    const pas = u * .17, tour = [];
    for (let x = -pas / 2; x < W + pas; x += pas) { tour.push([x, -u * .03, 90]); tour.push([x, H + u * .03, -90]); }
    for (let y = pas; y < H; y += pas) { tour.push([-u * .03, y, 0]); tour.push([W + u * .03, y, 180]); }
    let g = '';
    tour.forEach(([x, y, a]) => { const L = u * taille * (.62 + r() * .5); g += `<g class="feuille" transform="translate(${x + (r() - .5) * pas} ${y + (r() - .5) * pas * .4}) rotate(${a + (r() - .5) * 64})">${feuille(L, L * (.15 + r() * .05), c, n, r)}</g>`; });
    s += `<g class="plan plan${k}">${g}</g>`;
    if (k === 2 && yeux) [[.1, .3], [.87, .24], [.9, .72], [.15, .76]].forEach(([x, y]) => { const e = u * .011; s += `<g class="regard" transform="translate(${x * W} ${y * H})"><ellipse rx="${e * 5}" ry="${e * 3.2}" fill="#081a22"/><circle cx="${-e * 1.7}" r="${e * 1.25}" fill="#ffe89a"/><circle cx="${e * 1.7}" r="${e * 1.25}" fill="#ffe89a"/><circle cx="${-e * 1.5}" r="${e * .55}" fill="#081a22"/><circle cx="${e * 1.9}" r="${e * .55}" fill="#081a22"/></g>`; });
  });
  return s;
};

export const cadenas = (attr = '') => `<g ${attr} stroke="#14100d" stroke-width="2.6" stroke-linejoin="round"><path d="M-12 -4 V-13 C-12 -29 12 -29 12 -13 V-4" fill="none" stroke="#14100d" stroke-width="9.5"/><path d="M-12 -4 V-13 C-12 -29 12 -29 12 -13 V-4" fill="none" stroke="#dbe7f3" stroke-width="4.6"/><rect x="-19" y="-5" width="38" height="29" rx="6" fill="#2dd4bf"/><circle cy="7" r="4" fill="#14100d" stroke="none"/><path d="M0 7 V15" stroke-width="4" stroke-linecap="round"/></g>`;

export const motif = (W, H, graine, pas, libre) => {
  const r = alea(graine), cases = []; let s = '', k = 0;
  for (let y = 0, l = 0; y < H + pas; y += pas * .86, l++) for (let x = (l % 2) * pas / 2; x < W + pas; x += pas) cases.push([x, y]);
  const dedans = cases.map((c, i) => [c, i]).filter(([[x, y]]) => x > W * .62 && x < W * .9 && y > H * .6 && y < H * .86 && !libre(x, y));
  const elu = dedans[Math.floor(dedans.length / 2)]?.[1];
  cases.forEach(([x, y], i) => { if (libre(x, y)) return; const e = pas / 92; const t = `transform="translate(${x} ${y}) rotate(${i === elu ? -8 : Math.floor(r() * 360)}) scale(${e})"`; s += i === elu ? cadenas(t) : (k++ % 6 === 4 ? peau(t) : banane(t)); });
  return s;
};

export const rayons = (cx, cy, R, coul) => { let d = ''; for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, b = a + Math.PI / 18; d += `M${cx} ${cy} L${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)} L${cx + R * Math.cos(b)} ${cy + R * Math.sin(b)}Z`; } return `<path d="${d}" fill="${coul}"/>`; };
