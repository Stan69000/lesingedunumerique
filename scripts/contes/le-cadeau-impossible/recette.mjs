// Tout ce qui est propre à cette histoire. Le lecteur, lui, ne change pas.
// decoupe : [gauche, haut, largeur, hauteur] en % de la page.
export const infos = {
  id: 'le-cadeau-impossible',
  collection: 'Les aventures d’Octet',
  tome: 'Tome 1',
  titre: 'Le cadeau impossible',
  accroche: 'Un cadeau gratuit. Un compte à rebours. Et quelque chose qui cloche.',
  public: 'À partir de 8 ans, seul ou en famille',
  mots: { bouton: 'À vous de jouer', invite: 'Touchez une réponse, on en parle ensemble.', changer: 'Vous pouvez changer d’avis autant que vous voulez.' },
};

export const premierePage = 5;

// Lignes que le fichier texte coupe alors que le livre les enchaîne, ou l'inverse.
export const raccords = [
  ['officiel des\nRoyaumes', 'officiel des Royaumes'],
  ['— Attendez.\nL’adresse', '— Attendez.\n\nL’adresse'],
  ['offrir un truc.\n\nPas entrer', 'offrir un truc. Pas entrer'],
  ['le mot de passe.\n\nSi ça demande', 'le mot de passe. Si ça demande'],
  ['en essorant sa manche.\nC’était', 'en essorant sa manche. C’était'],
  ['ensemble.\nL’ordinateur', 'ensemble.\n\nL’ordinateur'],
];

export const liminaires = [
  { nom: 'Couverture', illustrations: [{ decoupe: [0.6, 0.6, 98.8, 98.8], alt: 'Couverture : Maya, Nino et Sam courent sous la pluie devant la maison, Octet rit au bord d’un petit barrage.' }], blocs: [{ type: 'titre', lignes: ['Le cadeau impossible'] }, { type: 'texte', lignes: ['Conte illustré interactif', 'À partir de 8 ans, à lire seul ou en famille'] }] },
  { nom: 'Avant de commencer', illustrations: [{ depuis: 21, decoupe: [4.6, 68.3, 22.6, 24.8], petite: true, alt: 'Octet, le petit singe au sweat bleu, lève le doigt en souriant.' }], blocs: [
    { type: 'titre', lignes: ['Avant de commencer'] },
    { type: 'texte', lignes: ['Dans cette aventure, Maya, Nino, Sam et Octet découvrent qu’un cadeau trop beau pour être vrai peut cacher un piège.'] },
    { type: 'texte', lignes: ['Quand quelque chose nous presse, nous donne très envie de cliquer ou semble déjà validé par tout le monde, il vaut mieux ralentir.'] },
    { type: 'regle', ton: 'stop', lignes: ['STOP', 'Je fais une pause.'] },
    { type: 'regle', ton: 'observe', lignes: ['OBSERVE', 'Je regarde ce qu’on me demande vraiment.'] },
    { type: 'regle', ton: 'verifie', lignes: ['VÉRIFIE', 'Je confirme autrement.'] },
    { type: 'texte', lignes: ['Ce livre est un conte illustré interactif : à certains moments, tu peux réfléchir, discuter et imaginer ce que tu ferais à la place des personnages.'] }] },
  { nom: 'Dédicace', illustrations: [{ decoupe: [15, 68.5, 70, 28], alt: 'Octet assis parmi les fleurs, un doigt levé vers les étoiles.' }], blocs: [
    { type: 'titre', lignes: ['Dédicace'] },
    { type: 'texte', lignes: ['À Victoria, Mikaël et Matteo,', 'pour votre curiosité, vos questions, vos éclats de rire', 'et cette façon si vivante de regarder le monde.'] },
    { type: 'texte', lignes: ['Et à Audrey,', 'pour ton soutien, ta patience et ta confiance,', 'merci d’être là, toujours.'] },
    { type: 'texte', lignes: ['Avec tout mon amour.', 'Stan'] }] },
  { nom: 'Coulisses de création', illustrations: [], blocs: [
    { type: 'titre', lignes: ['Coulisses de création'] },
    { type: 'texte', lignes: ['Ce livre a été imaginé, écrit et relu par Le Singe du Numérique.'] },
    { type: 'texte', lignes: ['Des outils d’intelligence artificielle ont été utilisés comme assistants de création, notamment pour certaines illustrations et pour la mise en page.'] },
    { type: 'texte', lignes: ['Les histoires, les choix pédagogiques et les conseils publiés sont définis, vérifiés et validés par des humains.'] }] },
];

const octet = { depuis: 21, decoupe: [4.6, 68.3, 22.6, 24.8] };

// encadres : [première ligne, nombre de lignes, type, ton]
export const pages = {
  1: { illustrations: [{ decoupe: [42, 1.8, 56.3, 96.8], alt: 'Sous une pluie battante, Maya et Nino courent vers la maison. Sam les attend à la porte, Octet regarde l’eau passer à travers le barrage.' }] },
  2: { illustrations: [
    { decoupe: [44.2, 5.6, 51.6, 53.2], alt: 'Maya joue à l’ordinateur, entourée de Nino, Sam et Octet, tout sourire.' },
    { decoupe: [39.4, 59.9, 55.4, 35.2], avant: 'Quelques secondes plus tard', alt: 'Dans le jeu, des îles flottantes et des châteaux. Les enfants découvrent un coffre secret.' }] },
  3: { illustrations: [
    { decoupe: [40.6, 1.5, 58.2, 66], alt: 'Le Lynx solaire, au pelage doré et à la queue de flammes, posé sur un rocher flottant.' },
    { decoupe: [41.9, 68.3, 45.2, 27], avant: 'Octet se pencha', alt: 'Maya, Nino, Sam et Octet, bouche bée devant l’écran.' }] },
  4: { illustrations: [{ decoupe: [3.4, 5.6, 93.4, 63.9], alt: 'Une fenêtre « Cadeau exceptionnel, 500 Lynx solaires offerts » s’affiche à l’écran. Les enfants sont stupéfaits, Octet se gratte le menton.' }],
    encadres: [['CADEAU EXCEPTIONNEL', 6, 'ecran']] },
  5: { octet, jeu: {
    type: 'reperer', de: 'Qu’est-ce qui rend', a: 'Essayez simplement', 
    question: 'Qu’est-ce qui rend ce cadeau convaincant ?',
    consigne: 'Touchez tout ce qui vous donnerait envie de cliquer.',
    note: 'Il n’y a pas une seule bonne réponse. Essayez simplement de repérer ce qui vous donnerait envie de cliquer.',
    choix: [
      { texte: 'Le logo', icone: [6.8, 37.8, 8.6, 7.4], octet: 'Un logo connu, ça rassure. On se sent en terrain familier, alors on regarde moins le reste.' },
      { texte: 'Le cadeau qu’ils veulent justement obtenir', icone: [6.8, 45.7, 8.6, 6.8], octet: 'Quand on rêve de quelque chose, on a très envie d’y croire. C’est normal, et ça arrive à tout le monde.' },
      { texte: 'Le compteur qui descend', icone: [4.9, 53.2, 11.8, 5.2], octet: 'Un compteur donne l’impression qu’il faut choisir tout de suite. Et quand on se dépêche, on regarde moins bien.' },
      { texte: 'Les centaines de joueurs qui semblent avoir déjà participé', icone: [2.8, 59, 13.8, 6.2], octet: 'Si beaucoup d’autres l’ont fait, on se dit que ça doit aller. Mais ce nombre, d’où vient-il ?' },
      { texte: 'Le fait que le message apparaisse pendant le jeu', icone: [5.8, 66, 9.6, 6.2], octet: 'En pleine partie, on a la tête au jeu. Le message semble en faire partie, lui aussi.' },
      { texte: 'Autre chose', octet: 'Racontez-le autour de vous. Chacun remarque des détails différents, et c’est ça qui est utile.' },
    ] } },
  6: { illustrations: [
    { decoupe: [35.6, 9.8, 61, 48.8], alt: 'La page « Royaumes d’Ailleurs » dans un navigateur. Un triangle rouge apparaît à côté de l’adresse royaumesdailleurs-jeu.com.' },
    { decoupe: [27.2, 59.7, 69.4, 31], avant: 'Nino montra le compteur', alt: 'Les enfants et Octet, de dos, regardent l’écran. Nino pointe quelque chose du doigt.' }],
    encadres: [['05:52', 1, 'compteur'], ['05:43', 1, 'compteur']] },
  7: { illustrations: [{ decoupe: [39.6, 2.6, 58, 93.2], alt: 'Maya tend la main pour arrêter Nino. L’écran demande un pseudo, puis un mot de passe. Octet se ronge un doigt.' }],
    encadres: [['PSEUDO DU JOUEUR', 2, 'champ'], ['JOUEUR TROUVÉ !', 1, 'succes'], ['MOT DE PASSE', 1, 'champ']] },
  8: { illustrations: [{ decoupe: [33.9, 10.5, 63.4, 83.6], alt: 'Tout le monde s’agite devant l’écran. Des chiffres rouges défilent, 12, 10, 8, 6, 4, et un panneau annonce « Plus que 14 lynx disponibles ».' }],
    encadres: [['PLUS QUE 14 LYNX', 1, 'alerte'], ['VITE.', 1, 'cri']] },
  9: { illustrations: [{ decoupe: [43.2, 2.2, 54, 94.6], alt: 'L’écran réclame un code de sécurité. Maya recule, les mains levées, Octet montre l’écran du doigt.' }],
    encadres: [['DERNIÈRE ÉTAPE', 2, 'panneau']] },
  10: { octet, jeu: {
    type: 'choisir', de: 'Que faire maintenant', a: 'Quelle action permet',
    question: 'Que faire maintenant ?',
    consigne: 'Prenez quelques secondes. L’objectif n’est pas de deviner ce que le livre attend de vous.',
    note: 'Demandez-vous plutôt : quelle action permet de reprendre le contrôle sans continuer à suivre les instructions du faux site ?',
    choix: [
      { lettre: 'A', texte: 'Ne rien dire et attendre.', octet: 'On peut avoir envie de se taire, surtout quand on a peur de se faire gronder. Mais le mot de passe est déjà parti. Plus on en parle tôt, plus c’est simple à réparer.' },
      { lettre: 'B', texte: 'Retourner sur le faux site pour tenter d’effacer les informations.', octet: 'L’envie de réparer est là, et c’est bien. Mais ce qui a été envoyé ne s’efface pas depuis le faux site, et on risque d’y laisser encore autre chose.' },
      { lettre: 'C', texte: 'Fermer la page, prévenir un adulte et rejoindre le vrai service par le chemin habituel.', octet: 'Ici, on quitte le faux site, on ne reste pas seul, et on peut changer le mot de passe au bon endroit. On reprend la main.' },
      { lettre: 'D', texte: 'Envoyer un message à l’arnaqueur.', octet: 'On aurait bien deux mots à lui dire ! Mais lui répondre, c’est lui montrer qu’il y a quelqu’un, et il pourrait essayer autre chose. Mieux vaut en parler à un adulte.' },
      { lettre: 'E', texte: 'Une autre idée ?', octet: 'Parlez-en ensemble. Une question pour la tester : est-ce qu’elle nous éloigne du faux site, ou est-ce qu’elle nous y ramène ?' },
    ] } },
  11: { illustrations: [{ decoupe: [38.9, 1.6, 59, 96.6], alt: 'Un adulte souriant accompagne les enfants. Sur l’ordinateur, le mot de passe est changé. Sur un carnet : parler à un adulte, dire exactement, changer le mot de passe, vérifier la sécurité, signaler le faux cadeau.' }] },
  12: { illustrations: [{ decoupe: [35, 1.6, 62.4, 92.4], alt: 'Par terre, Maya écrit sur une grande feuille « Pourquoi ça a marché ? », entourée de Nino, Sam et Octet.' }],
    encadres: [['POURQUOI', 2, 'feuille'], ['ON LE VOULAIT', 2, 'feuille'], ['ÇA AVAIT L’AIR', 2, 'feuille'], ['ON AVAIT PEUR', 3, 'feuille'], ['ON PENSAIT QUE', 3, 'feuille'], ['VITE', 1, 'cri']] },
  13: { illustrations: [{ decoupe: [35.6, 1.6, 63, 95.4], alt: 'Sur la table, six feuilles : le Lynx, le logo, le nombre de joueurs, le compteur, la fausse adresse et la demande de mot de passe. Des étiquettes roses expliquent à quoi chacun servait.' }] },
  14: { illustrations: [{ decoupe: [38, 2.5, 59.8, 91.6], alt: 'Les amis imaginent une fenêtre « Dernière chance ! Plus que trois paires de chaussettes marron ! » et rient.' }],
    encadres: [['ON LE VOULAIT VRAIMENT.', 1, 'feuille']] },
  15: { illustrations: [{ decoupe: [39.6, 2.6, 58, 91.8], alt: 'Maya écrit sur une grande feuille : Stop, Observe, Vérifie. Nino lève trois doigts, Octet lève le pouce.' }],
    encadres: [['STOP', 2, 'regle', 'stop'], ['OBSERVE', 2, 'regle', 'observe'], ['VÉRIFIE', 2, 'regle', 'verifie']] },
  16: { illustrations: [
    { decoupe: [42.6, 4.2, 53.9, 44], alt: 'Nino réfléchit devant l’écran. La feuille Stop, Observe, Vérifie est posée à côté du clavier.' },
    { decoupe: [42.4, 48.9, 54, 18.8], avant: 'La Fête des Étoiles', alt: 'La rubrique Actualités du jeu annonce la Fête des Étoiles, du 12 au 18 mai.' },
    { decoupe: [42.2, 68, 54.4, 26.3], fin: true, alt: 'Nino lève les bras de joie, Maya, Sam et Octet fêtent ça avec lui.' }],
    encadres: [['FÊTE DES ÉTOILES', 2, 'ecran'], ['STOP — OBSERVE', 1, 'devise']] },
  17: { octet: { decoupe: [4.6, 68.3, 22.6, 24.8] }, jeu: {
    type: 'boutons', de: 'Alors, à quoi sert', a: 'Puis je décide',
    question: 'Alors, à quoi sert de vérifier ?',
    pistes: ['À penser que tout est dangereux ?', 'À refuser tout ce qu’on vous propose ?', 'Ou plutôt à avoir davantage d’éléments avant de décider ?'],
    consigne: 'Imaginez deux boutons. Lequel est le meilleur ? Essayez-les.',
    choix: [
      { texte: 'Je crois tout', ton: 'stop', octet: 'Avec ce bouton-là, Nino aurait aussi donné le code de sécurité du faux cadeau.' },
      { texte: 'Je ne crois rien', ton: 'observe', octet: 'Avec ce bouton-là, il serait passé à côté de la Fête des Étoiles, qui était bien réelle.' },
    ],
    revele: { intro: 'Peut-être qu’il manque surtout un troisième bouton :', texte: 'Je vérifie', ton: 'verifie', octet: 'Puis je décide.' } } },
  18: { illustrations: [{ decoupe: [39.4, 3.2, 57.2, 58.8], alt: 'À l’écran, le personnage porte un immense chapeau violet à étoile. Tout le monde rit, Octet croise les bras.' },
    { decoupe: [39.4, 63.2, 57.2, 30.5], avant: 'Maya hocha la tête', alt: 'Maya et Octet se regardent en riant. Entre eux, un petit chapeau violet à étoiles.' }] },
  19: { illustrations: [{ decoupe: [38, 1.5, 60.8, 96.2], alt: 'Le soleil est revenu. Maya et Nino reconstruisent le barrage, Sam les regarde, Octet enfile ses chaussures.' }] },
  20: { illustrations: [{ decoupe: [36.4, 2.6, 60.6, 74.9], alt: 'Au bord de l’eau, les amis regardent une pierre où Maya a écrit à la craie : Stop, Observe, Vérifie.' }],
    encadres: [['STOP', 2, 'regle', 'stop'], ['OBSERVE', 2, 'regle', 'observe'], ['VÉRIFIE', 2, 'regle', 'verifie'], ['FIN', 1, 'fin']] },
};
