export const infos = {
  id: 'pere-noel-ia',
  collection: 'Les aventures d’Octet',
  tome: 'Tome 2',
  titre: 'Le Père Noël a-t-il besoin d’une IA ?',
  accroche: 'Une nouvelle assistante, des carottes à la place d’un cadeau, et cinq jours avant Noël.',
  public: 'Dès 7 ans, à lire seul ou en famille',
  mots: { bouton: 'À toi de jouer', invite: 'Touche une réponse, on en parle ensemble.', changer: 'Tu peux changer d’avis autant que tu veux.' },
};

export const premierePage = 2;
export const uneLigneParParagraphe = true;
export const raccords = [];

const bandeau = [7.4, 18.7, 83, 33.2];
const octet = { commun: 'octet.webp' };
const im = (alt, decoupe = bandeau) => ({ illustrations: [{ decoupe, alt }] });

export const liminaires = [
  { nom: 'Couverture', illustrations: [{ decoupe: [0.6, 0.6, 98.8, 98.8], alt: 'Couverture : dans l’atelier, Maya, Nino, Sam, Octet, le Père Noël, le lutin Bricolo et le robot ÉTOILE entourent un cadeau qui brille.' }],
    blocs: [{ type: 'titre', lignes: ['Le Père Noël a-t-il besoin d’une IA ?'] }, { type: 'texte', lignes: ['Conte illustré interactif', 'Édition de Noël 2026'] }] },
];

export const finales = [
  { nom: 'Quatrième de couverture', illustrations: [{ decoupe: [2, 48.5, 96, 40], alt: 'Octet et ÉTOILE tiennent un cadeau lumineux, Maya, Nino et Sam regardent derrière eux.' }],
    blocs: [
      { type: 'texte', lignes: ['Cette année, le Père Noël a une nouvelle assistante : ÉTOILE, une intelligence artificielle capable de préparer des milliers de cadeaux !'] },
      { type: 'texte', lignes: ['Mais lorsque des carottes remplacent des baskets et que des souhaits restent sans réponse, Maya, Nino, Sam et Octet comprennent que quelque chose ne tourne pas rond.'] },
      { type: 'titre', lignes: ['Réussiront-ils à sauver Noël ?'] },
      { type: 'texte', lignes: ['Une aventure pleine de magie, d’humour et de surprises, pour découvrir comment l’intelligence artificielle peut nous aider… sans réfléchir à notre place !'] }] },
];

const regles = [['IMAGINE', 1, 'regle', 'imagine'], ['VÉRIFIE', 1, 'regle', 'observe'], ['CHOISIS', 1, 'regle', 'verifie']];

export const pages = {
  1: { encadres: regles },
  2: im('Maya, Nino, Sam et Octet, émerveillés, regardent l’étoile du sapin qui éternue.'),
  3: im('Les amis ouvrent une enveloppe argentée d’où sort une lumière dorée. Dehors, un traîneau et des rennes attendent.'),
  4: im('Le Père Noël accueille les enfants les bras grands ouverts, dans un atelier rempli de lutins et de cadeaux.'),
  5: im('Bricolo présente ÉTOILE, un petit robot doré à l’écran souriant, surmonté d’une étoile.'),
  6: im('Une grande boîte rouge déborde de carottes. Nino se tient les joues, Sam rit, ÉTOILE a l’air très fière.'),
  7: { octet, jeu: { type: 'choisir', de: 'ÉTOILE a offert', a: 'C. Que les lapins',
    question: 'ÉTOILE a offert des carottes à Léo. Qu’a-t-elle oublié de vérifier ?',
    choix: [
      { lettre: 'A', texte: 'Que son idée corresponde à son souhait.', octet: 'ÉTOILE a relié « lapin » et « carottes ». Mais Léo voulait courir et jouer avec ses copains. En relisant sa lettre, on trouve ce qu’il espère vraiment.' },
      { lettre: 'B', texte: 'Que les carottes soient assez grandes.', octet: 'Même avec des carottes géantes, pas facile de courir plus vite ! Et si on relisait la lettre de Léo ? Que demande-t-il vraiment ?' },
      { lettre: 'C', texte: 'Que les lapins aiment Noël.', octet: 'Voilà une question que je n’avais jamais posée à un lapin ! Mais la lettre parle surtout de Léo. Qu’aimerait-il faire ?' },
    ] } },
  8: im('Des rangées de petits robots identiques remplissent l’entrepôt. Sam est ravi, Maya et Nino font la moue.'),
  9: im('Une énorme machine à chocolat pleine de tuyaux et de boutons. Sam la regarde, la main au menton. Dans une bulle, son souvenir : sa grand-mère et lui partagent un chocolat chaud.', [7.4, 18.7, 85, 33.4]),
  10: im('Sous une lumière rouge, les enfants ouvrent un vieux coffre. Nino y prend une enveloppe rouge.'),
  11: im('Maya lit la lettre de Mila. Le Père Noël, Nino, Sam et ÉTOILE écoutent, émus.'),
  12: im('Maya et Sam, pensifs, relisent la lettre de Mila.'),
  13: { octet, jeu: { type: 'imaginer', de: 'Que pourrais-tu', a: 'Que pourrais-tu',
    question: 'Que pourrais-tu imaginer pour aider Mila à partager un moment avec sa famille ?',
    questions: ['Ton idée'], bouton: 'Un coup de pouce, Octet ?',
    invite: 'Écris, dessine sur une feuille ou raconte à voix haute. Tout compte !',
    pouces: ['Papi habite loin. Comment pourrait-il raconter son histoire sans faire tout le voyage ?', 'Que pourraient-ils faire tous les trois, en même temps ?', 'Et si l’histoire du petit renne devenait autre chose qu’une histoire qu’on écoute ?', 'À qui faudrait-il demander son avis avant de décider ?'] } },
  14: im('Autour de la table, tout le monde propose des idées. Une « Invitation pour Mila » est en train de naître.'),
  15: im('Panique à l’atelier : les cadeaux s’empilent, un lutin accourt avec une longue liste, ÉTOILE est toute triste.'),
  16: im('Chacun a sa mission : ÉTOILE coche une liste sur un écran, Maya et Nino lisent les lettres, Octet tient une liste.'),
  17: im('Deux dessins côte à côte. Le cadeau proposé : une échelle. Le vrai souhait : observer les étoiles avec un télescope.', [10, 18.6, 79.9, 31.9]),
  18: { octet, jeu: { type: 'reperer', de: 'Quelles missions', a: '☐ Proposer une idée',
    question: 'Quelles missions peut-on confier à ÉTOILE ?',
    choix: [
      { texte: 'Compter les paquets de l’entrepôt', octet: 'Compter longtemps sans s’ennuyer, une machine sait bien le faire. Un lutin peut quand même vérifier le total.' },
      { texte: 'Retrouver une lettre parmi des milliers', octet: 'Chercher dans une montagne de lettres, voilà où ÉTOILE fait gagner beaucoup de temps.' },
      { texte: 'Choisir seule ce qui rend Mila heureuse', octet: 'Hmm… ÉTOILE ne connaît Mila que par quelques mots. Qui pourrait mieux savoir ce qui la rend heureuse ?' },
      { texte: 'Proposer une idée à vérifier', octet: 'Proposer, oui ! Ensuite, quelqu’un regarde si l’idée convient et la corrige si besoin.' },
    ] } },
  19: im('Toute l’équipe entoure la carte décorée « Invitation pour Mila ».'),
  20: im('Par la fenêtre, les amis regardent le traîneau et les rennes s’envoler dans la nuit enneigée.'),
  21: { ...im('Mila et sa maman, blotties sur le canapé, parlent en vidéo avec Papi. Mila a dessiné le petit renne.'), encadres: [['FIN', 1, 'fin']] },
  22: { encadres: regles },
  23: { octet, jeu: { type: 'imaginer', de: 'Qu’est-ce qu’ÉTOILE', a: 'Quelle aventure',
    question: 'Quatre questions pour en parler',
    questions: ['Qu’est-ce qu’ÉTOILE réussissait bien ?', 'Pourquoi s’est-elle trompée sur certains cadeaux ?', 'Qu’aurais-tu proposé pour aider Mila ?', 'Quelle aventure imaginerais-tu pour Octet ?'],
    invite: 'Tu peux répondre à une seule question, ou à toutes. Et comparer avec quelqu’un d’autre !' } },
  24: { illustrations: [{ decoupe: [55, 29, 34.8, 22.4], petite: true, alt: 'Octet lève le doigt et sourit.' }], encadres: [['CHOISIS :', 1, 'panneau'], ['FIN', 1, 'fin']] },
};
