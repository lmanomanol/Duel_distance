// Banque de 25 questions d'estimation chiffrée basées sur des valeurs officielles vérifiées

const ESTIMATES = [
  {
    question: "Quelle est la hauteur totale de la tour Eiffel, antennes comprises ?",
    answer: 330,
    unit: "mètres",
    explanation: "Depuis la pose d'une nouvelle antenne radio DAB+ par hélicoptère le 15 mars 2022, la tour Eiffel culmine à 330 mètres (contre 324 m auparavant)."
  },
  {
    question: "Quelle est l'altitude officielle du mont Blanc (mesure d'octobre 2026) ?",
    answer: 4807,
    unit: "mètres",
    explanation: "Les géomètres-experts de Haute-Savoie ont mesuré le mont Blanc à 4 807,47 m en octobre 2026 (arrondi à 4 807 m)."
  },
  {
    question: "Quelle est la distance officielle exacte d'un marathon en mètres ?",
    answer: 42195,
    unit: "mètres",
    explanation: "Standardisée à 42 195 mètres depuis les Jeux olympiques de Londres en 1908 (officialisée par l'IAAF en 1921)."
  },
  {
    question: "Quelle est la longueur totale du tunnel sous la Manche (en km) ?",
    answer: 50.5,
    unit: "km",
    explanation: "Le tunnel mesure 50,45 km (arrondi à 50,5 km), dont 37,9 km situés directement sous la mer."
  },
  {
    question: "Quelle est la distance moyenne entre la Terre et la Lune (en km) ?",
    answer: 384400,
    unit: "km",
    explanation: "La distance moyenne centre-à-centre entre la Terre et la Lune est d'environ 384 400 km."
  },
  {
    question: "Quelle est la vitesse du son dans l'air sec à 20 °C (en m/s) ?",
    answer: 343,
    unit: "m/s",
    explanation: "Dans l'air sec à 20 °C au niveau de la mer, le son se propage à environ 343 m/s (soit ~1 235 km/h)."
  },
  {
    question: "Quelle est la circonférence de la Terre à l'équateur (en km) ?",
    answer: 40075,
    unit: "km",
    explanation: "La circonférence équatoriale de la Terre est de 40 075 km."
  },
  {
    question: "Combien d'os compte le squelette d'un être humain adulte ?",
    answer: 206,
    unit: "os",
    explanation: "Un squelette humain adulte compte 206 os constants (un nourrisson en a environ 270 avant fusion de certains os)."
  },
  {
    question: "Combien de touches comporte un piano moderne standard ?",
    answer: 88,
    unit: "touches",
    explanation: "Un piano standard possède 88 touches : 52 touches blanches et 36 touches noires."
  },
  {
    question: "Quelle est la hauteur de la tour Burj Khalifa à Dubaï (en mètres) ?",
    answer: 828,
    unit: "mètres",
    explanation: "Inaugurée en 2010, la Burj Khalifa mesure 828 mètres de haut (829,8 m avec l'antenne)."
  },
  {
    question: "En quelle année s'est déroulée la toute première édition du Tour de France ?",
    answer: 1903,
    unit: "année",
    explanation: "Le premier Tour de France a été couru en juillet 1903 et remporté par Maurice Garin."
  },
  {
    question: "Combien d'États membres composent l'Organisation des Nations unies (ONU) ?",
    answer: 193,
    unit: "États",
    explanation: "L'ONU compte 193 États membres (le Soudan du Sud étant le dernier admis, en 2011)."
  },
  {
    question: "Quelle est la masse totale estimée de la tour Eiffel (en tonnes) ?",
    answer: 10100,
    unit: "tonnes",
    explanation: "La tour Eiffel pèse au total environ 10 100 tonnes, dont 7 300 tonnes uniquement pour sa charpente métallique."
  },
  {
    question: "Combien de marches faut-il monter du sol jusqu'au 2e étage de la tour Eiffel ?",
    answer: 674,
    unit: "marches",
    explanation: "Selon les chiffres officiels de la tour Eiffel, l'escalier ouvert au public compte 674 marches jusqu'au 2e étage."
  },
  {
    question: "Quelle est l'altitude officielle du mont Everest (accord Chine-Népal de 2020, en mètres) ?",
    answer: 8849,
    unit: "mètres",
    explanation: "L'altitude officielle conjointe fixée en décembre 2020 est de 8 848,86 m (arrondie à 8 849 m)."
  },
  {
    question: "Quelle est la distance à vol d'oiseau entre Paris et New York (en km) ?",
    answer: 5836,
    unit: "km",
    explanation: "La distance orthodromique entre Paris et New York est d'environ 5 836 km."
  },
  {
    question: "Combien la France compte-t-elle de départements au total (métropole et outre-mer) ?",
    answer: 101,
    unit: "départements",
    explanation: "La France compte 101 départements : 96 en France métropolitaine et 5 départements et régions d'outre-mer (DROM)."
  },
  {
    question: "Combien d'os composent une seule main humaine ?",
    answer: 27,
    unit: "os",
    explanation: "Chaque main humaine contient 27 os : 8 os du carpe, 5 métacarpiens et 14 phalanges."
  },
  {
    question: "En quelle année le premier TGV commercial français (Paris-Lyon) a-t-il été mis en service ?",
    answer: 1981,
    unit: "année",
    explanation: "Le TGV Sud-Est a été inauguré le 22 septembre 1981 et ouvert au public le 27 septembre 1981."
  },
  {
    question: "Quelle est la longueur de la Loire, le plus long fleuve de France (en km) ?",
    answer: 1006,
    unit: "km",
    explanation: "La Loire s'étend sur 1 006 km depuis le mont Gerbier-de-Jonc en Ardèche jusqu'à l'océan Atlantique."
  },
  {
    question: "Quelle est la hauteur totale de la statue de la Liberté, socle compris (en mètres) ?",
    answer: 93,
    unit: "mètres",
    explanation: "La statue mesure 46 mètres à elle seule et atteint 93 mètres du sol au sommet de la torche avec son piédestal."
  },
  {
    question: "Combien y a-t-il exactement de secondes dans une journée de 24 heures ?",
    answer: 86400,
    unit: "secondes",
    explanation: "24 heures × 60 minutes × 60 secondes = 86 400 secondes."
  },
  {
    question: "Combien d'éléments chimiques compte officiellement le tableau périodique (UICPA) ?",
    answer: 118,
    unit: "éléments",
    explanation: "Le tableau périodique officiel compte 118 éléments, de l'hydrogène (1) jusqu'à l'oganesson (118)."
  },
  {
    question: "Quel est le record du monde masculin du 100 m détenu par Usain Bolt (en secondes) ?",
    answer: 9.58,
    unit: "secondes",
    explanation: "Usain Bolt a établi ce record en 9,58 secondes lors des Championnats du monde de Berlin le 16 août 2009."
  },
  {
    question: "Quelle est la distance moyenne entre la Terre et le Soleil (en millions de km) ?",
    answer: 150,
    unit: "millions de km",
    explanation: "Une unité astronomique (distance moyenne Terre-Soleil) vaut environ 149,6 millions de km (arrondi à 150)."
  }
];

module.exports = { ESTIMATES };
