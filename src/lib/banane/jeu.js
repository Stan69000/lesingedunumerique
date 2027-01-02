(() => {
  const $ = (id) => document.getElementById(id);
  const scene = $('scene'), fond = $('fond'), final = $('final'), depart = $('depart');
  const plat = (navigator.userAgentData?.platform || navigator.platform || '') + ' ' + navigator.userAgent;
  const k = (...t) => t.map((x) => `<kbd>${x}</kbd>`).join(' + ');
  const mobile = /iPhone|iPad|Android/.test(plat) || (/Mac/.test(plat) && navigator.maxTouchPoints > 1);
  const touches = mobile ? 'Le bouton latéral, une pression brève' : /CrOS/.test(plat) ? k('Recherche', 'L') : /Mac/.test(plat) ? k('ctrl', 'cmd', 'Q') : /Win/.test(plat) ? k('Windows', 'L') : k('Super', 'L');
  const gages = {
    bananes: ['Ton gage : des bananes', 'Pour toute l’équipe, si ça te dit.', 'bananes'],
    chocolats: ['Ton gage : des chocolats', 'Pour toute l’équipe, si ça te dit.', 'chocolats'],
    croissants: ['Ton gage : des croissants', 'Pour toute l’équipe, si ça te dit.', 'croissants'],
    cafe: ['Ton gage : une tournée de café', 'Pour toute l’équipe, si ça te dit.', 'cafés'],
    rien: ['Pas de gage', 'Garde juste le réflexe.', 'bananes'],
  };
  const libre = () => $('gage-libre').value.trim();
  const texte = (g) => (g === 'autre' ? [libre() ? 'Ton gage : ' + libre() : 'Ton gage : une surprise', libre() ? 'Si ça te dit, bien sûr.' : 'À inventer ensemble, si ça te dit.', 'cadeaux'] : gages[g]);
  const choisi = () => new FormData($('jeu')).get('gage');
  const objet = (g) => (g === 'rien' ? 'bananes' : g);
  const enMain = (g) => { const d = $('m-' + objet(g)).content.firstElementChild; document.querySelectorAll('.banane-haut .objet, .final .objet, #fond .objet').forEach((o) => { o.replaceChildren(...[...d.childNodes].map((x) => x.cloneNode(true))); }); };
  function montrerGage() { const g = choisi(); enMain(g); $('libre').hidden = g !== 'autre'; $('pluie-de').textContent = texte(g)[2]; $('annonce').textContent = g === 'rien' ? 'Octet rappellera le geste, sans demander de gage.' : `Octet annoncera : « ${texte(g)[0]} ».`; }
  const etapes = ['Comptage des bananes', 'Mûrissement des dossiers', 'Épluchage de la corbeille', 'Recherche du propriétaire de ce bureau', 'Toujours personne. Je reprends une banane', 'Remplacement de la souris par une liane', 'Négociation avec les autres singes', 'Presque fini. Il ne manque plus que toi'];
  // Hors de <main>, la scène reste utilisable pendant que le reste du site est inerte.
  document.body.append(scene);
  let figes = [];
  const figer = () => { figes = [...document.body.children].filter((x) => x !== scene && !x.inert); figes.forEach((x) => { x.inert = true; }); };
  const liberer = () => { figes.forEach((x) => { x.inert = false; }); figes = []; };
  let minuteurs = [], arme = false, retour = null;
  const plus = (f, ms) => minuteurs.push(setInterval(f, ms));
  const tpl = (id) => $(id).innerHTML;

  const decors = {
    pluie() {
      fond.style.background = 'var(--bleu)';
      let h = '<div class="pluie">';
      for (let i = 0; i < 30; i++) { const d = 5 + (i * 7 % 6); h += `<i style="left:${(i * 37) % 100 - 3}%;--y:${(i * 23) % 92}%;animation-duration:${d}s;animation-delay:-${(i * 1.7) % d}s">${tpl(objet(choisi()) !== 'bananes' ? 'g-' + choisi() : i % 5 === 3 ? 't-peau' : 't-banane')}</i>`; }
      fond.innerHTML = h + '</div><div class="cri">Banané&nbsp;!</div>';
    },
    maj() {
      fond.style.background = 'var(--nuit)';
      fond.innerHTML = `<div class="maj"><div class="titre">Installation de Banane OS</div><div class="regime">${tpl('t-banane').repeat(10)}</div><p id="etape">${etapes[0]}…</p></div>`;
      const b = fond.querySelectorAll('.regime svg'); let n = 0, e = 0; b[0].classList.add('mure');
      plus(() => { n = (n + 1) % 10; b.forEach((x, i) => x.classList.toggle('mure', i <= n)); }, 1400);
      plus(() => { e = (e + 1) % etapes.length; fond.querySelector('#etape').textContent = etapes[e] + '…'; }, 3200);
    },
    jungle() { fond.style.background = 'var(--nuit)'; fond.innerHTML = tpl('t-jungle') + tpl('t-dodo'); enMain(choisi()); },
  };

  function lancer() {
    const d = new FormData($('jeu'));
    retour = document.activeElement;
    const [titre, note] = texte(d.get('gage')); $('gage').textContent = titre; $('gage-note').textContent = note; $('gage-dessin').innerHTML = d.get('gage') === 'rien' ? '' : tpl('g-' + d.get('gage'));
    $('touches').innerHTML = $('depart-touches').innerHTML = touches;
    final.hidden = true; depart.hidden = false; arme = false;
    scene.classList.remove('fin'); scene.classList.add('ouverte'); figer(); document.body.style.overflow = 'hidden'; scene.focus();
    fond.innerHTML = '';
    document.documentElement.requestFullscreen?.().catch(() => {});
    let n = 3; $('compte').textContent = n;
    const t = setInterval(() => {
      $('compte').textContent = --n;
      if (n > 0) return;
      clearInterval(t); depart.hidden = true; decors[d.get('scene')]();
      minuteurs.push(setTimeout(() => { arme = true; }, 1500));
    }, 1000);
    minuteurs.push(t);
  }
  function reveler() { if (!arme) return; arme = false; stop(); final.hidden = false; scene.classList.add('fin'); $('fermer').focus(); }
  function stop() { minuteurs.forEach((m) => { clearInterval(m); clearTimeout(m); }); minuteurs = []; }
  function quitter() {
    if (!scene.classList.contains('ouverte')) return;
    stop(); arme = false; scene.classList.remove('ouverte'); liberer(); document.body.style.overflow = ''; fond.innerHTML = '';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    retour?.focus();
  }
  let dernier = null;
  scene.addEventListener('pointermove', (e) => { if (dernier && arme && Math.hypot(e.clientX - dernier.x, e.clientY - dernier.y) > 25) reveler(); if (!dernier || !arme) dernier = { x: e.clientX, y: e.clientY }; });
  scene.addEventListener('pointerdown', () => reveler());
  // En capture : les raccourcis du site (recherche) ne doivent pas s'ouvrir par-dessus la scène.
  window.addEventListener('keydown', (e) => {
    if (!scene.classList.contains('ouverte')) return;
    e.stopPropagation();
    if (e.key === 'Escape') return quitter();
    if (e.metaKey || e.ctrlKey || e.altKey || ['Meta', 'Control', 'Alt', 'Shift', 'CapsLock'].includes(e.key)) return;
    if (arme) { e.preventDefault(); reveler(); }
  }, true);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) quitter(); });
  $('fermer').addEventListener('click', quitter);
  $('jeu').addEventListener('submit', (e) => { e.preventDefault(); lancer(); });
  const q = new URLSearchParams(location.hash.slice(1));
  for (const n of ['scene', 'gage']) for (const r of document.getElementsByName(n)) if (r.value === q.get(n)) r.checked = true;
  montrerGage();
  $('gage-libre').addEventListener('input', montrerGage);
  $('jeu').addEventListener('change', () => { montrerGage(); try { history.replaceState(null, '', '#' + new URLSearchParams(new FormData($('jeu')))); } catch {} });
})();
