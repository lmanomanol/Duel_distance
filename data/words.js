// Banque de 30 mots de difficulté intermédiaire (ni triviaux ni obscurs)
// Chaque mot dispose de 3 indices progressifs : conceptuel -> précis -> concret

const WORDS = [
  {
    word: "Boussole",
    category: "Objet",
    clues: [
      "Elle garde toujours le même cap, quelle que soit la direction que vous prenez.",
      "Elle complète souvent une carte topographique lors d'une randonnée.",
      "Son aiguille aimantée indique le nord magnétique."
    ]
  },
  {
    word: "Sablier",
    category: "Objet",
    clues: [
      "Il mesure ce qui passe sans jamais utiliser d'électricité ni d'engrenage.",
      "Il suffit de le retourner pour recommencer son décompte.",
      "Deux ampoules de verre reliées par un fin goulet laissent couler du sable."
    ]
  },
  {
    word: "Archipel",
    category: "Géographie",
    clues: [
      "C'est une famille géographique entourée d'eau de toutes parts.",
      "Les Açores, Hawaï ou les Cyclades en sont des exemples célèbres.",
      "Un ensemble d'îles relativement proches les unes des autres."
    ]
  },
  {
    word: "Chrysalide",
    category: "Nature",
    clues: [
      "Une enveloppe immobile où se prépare une transformation radicale.",
      "C'est l'étape intermédiaire entre la larve et l'adulte volant.",
      "Le cocon rigide dans lequel la chenille devient papillon."
    ]
  },
  {
    word: "Mirage",
    category: "Phénomène",
    clues: [
      "Il promet souvent au voyageur ce qui n'existe pas à l'endroit où il regarde.",
      "Il est provoqué par la réfraction de la lumière dans des couches d'air de températures différentes.",
      "L'illusion optique typique du désert ou d'une route surchauffée qui semble mouillée."
    ]
  },
  {
    word: "Labyrinthe",
    category: "Architecture / Mythe",
    clues: [
      "On y entre facilement, mais en ressortir demande de la méthode ou un fil.",
      "Dans la mythologie grecque, Dédale l'a conçu en Crète.",
      "Un réseau complexe de couloirs et d'impasses où l'on risque de se perdre."
    ]
  },
  {
    word: "Éclipse",
    category: "Astronomie",
    clues: [
      "Un alignement précis provoque une obscurité temporaire en plein jour ou la nuit.",
      "Elle peut être totale, partielle ou annulaire selon la position des astres.",
      "Lorsque la Lune cache le Soleil ou passe dans l'ombre de la Terre."
    ]
  },
  {
    word: "Paradoxe",
    category: "Concept",
    clues: [
      "Une idée qui semble se contredire tout en pouvant être vraie.",
      "Le barbier qui rase tous ceux qui ne se rasent pas eux-mêmes en est un exemple célèbre.",
      "Une proposition contraire à l'intuition logique, souvent étudiée en philosophie ou en mathématiques."
    ]
  },
  {
    word: "Mosaïque",
    category: "Art",
    clues: [
      "Son image d'ensemble ne prend sens qu'en assemblant une multitude de petits fragments.",
      "Très présente dans l'Antiquité romaine pour décorer les sols et les thermes.",
      "Art décoratif composé de petits carreaux de pierre, de verre ou de céramique."
    ]
  },
  {
    word: "Origami",
    category: "Artisanat",
    clues: [
      "Il transforme une surface plane en volume sans colle ni ciseaux.",
      "La grue en est l'une des figures traditionnelles les plus connues.",
      "L'art japonais du pliage de papier."
    ]
  },
  {
    word: "Falaise",
    category: "Géographie",
    clues: [
      "Une frontière abrupte entre la terre ferme et le vide ou la mer.",
      "Celles d'Étretat en Normandie sont célèbres pour leur craie blanche.",
      "Un escarpement rocheux presque vertical façonné par l'érosion."
    ]
  },
  {
    word: "Pendule",
    category: "Science / Objet",
    clues: [
      "Son va-et-vient régulier a permis à Galilée d'étudier la mesure du temps.",
      "Léon Foucault en a utilisé un géant au Panthéon pour prouver la rotation de la Terre.",
      "Une masse suspendue à un fil ou une tige qui oscille sous l'effet de la gravité."
    ]
  },
  {
    word: "Alchimie",
    category: "Histoire",
    clues: [
      "Une discipline ancienne mêlant laboratoire, symbolisme et quête d'absolu.",
      "Elle est considérée comme l'ancêtre mystique de la chimie moderne.",
      "La recherche médiévale de la pierre philosophale pour changer le plomb en or."
    ]
  },
  {
    word: "Silhouette",
    category: "Visuel",
    clues: [
      "Elle révèle une forme sans jamais montrer les détails intérieurs.",
      "On la remarque surtout lorsqu'un sujet se détache en contre-jour.",
      "Le contour sombre d'une personne ou d'un objet se découpant sur un fond clair."
    ]
  },
  {
    word: "Télescope",
    category: "Science",
    clues: [
      "Il capte une lumière qui a parfois voyagé pendant des millions d'années.",
      "James Webb et Hubble en sont les versions spatiales les plus célèbres.",
      "Un instrument optique à miroirs utilisé pour observer les étoiles et les galaxies."
    ]
  },
  {
    word: "Avantage",
    category: "Sport / Concept",
    clues: [
      "Il peut être décisif dans une négociation comme dans un match serré.",
      "Au tennis, on l'annonce juste après une égalité à 40-40.",
      "Une position favorable ou un point d'avance sur son adversaire."
    ]
  },
  {
    word: "Avalanche",
    category: "Nature",
    clues: [
      "Un déséquilibre silencieux qui se termine en grondement massif sur la pente.",
      "Les secouristes en montagne utilisent un DVA pour localiser les victimes.",
      "Une grande masse de neige qui se détache et dévale rapidement une montagne."
    ]
  },
  {
    word: "Aurore",
    category: "Nature / Temps",
    clues: [
      "Elle annonce un changement sans encore montrer sa source directe.",
      "Lorsqu'elle est boréale, elle colore le ciel nocturne en vert et violet.",
      "La lueur brillante qui apparaît dans le ciel juste avant le lever du soleil."
    ]
  },
  {
    word: "Caravane",
    category: "Transport",
    clues: [
      "Elle réunit des voyageurs pour traverser ensemble des étendues hostiles ou des vacances.",
      "Autrefois composée de dromadaires sur la route de la soie, aujourd'hui souvent tractée.",
      "Une remorque aménagée en logement mobile ou un convoi marchand dans le désert."
    ]
  },
  {
    word: "Bousculade",
    category: "Action",
    clues: [
      "Elle survient quand trop de monde veut passer au même endroit au même instant.",
      "Les sorties de concerts ou les ouvertures de soldes y sont particulièrement exposées.",
      "Un mouvement de foule désordonné où les gens se poussent et se heurtent."
    ]
  },
  {
    word: "Hologramme",
    category: "Technologie",
    clues: [
      "Il donne l'impression de pouvoir tourner autour d'un objet pourtant immatériel.",
      "On le produit grâce aux interférences de faisceaux laser, ou en sécurité sur les billets.",
      "Une image projetée en trois dimensions qui semble flotter dans l'espace."
    ]
  },
  {
    word: "Métronome",
    category: "Musique",
    clues: [
      "Il impose une discipline stricte à ceux qui ont tendance à accélérer.",
      "Son réglage s'exprime en battements par minute (BPM).",
      "Un appareil mécanique ou électronique qui bat la mesure régulièrement pour les musiciens."
    ]
  },
  {
    word: "Sarcophage",
    category: "Histoire",
    clues: [
      "Son nom grec signifie littéralement « mangeur de chair ».",
      "On en retrouve de richement décorés dans la Vallée des Rois.",
      "Un cercueil en pierre ou en bois sculpté de l'Antiquité, notamment chez les pharaons."
    ]
  },
  {
    word: "Équilibre",
    category: "Physique / Concept",
    clues: [
      "Il disparaît dès qu'un seul côté l'emporte sur l'autre.",
      "L'oreille interne joue un rôle majeur pour le maintenir chez l'être humain.",
      "L'état de stabilité d'un corps ou d'une balance quand les forces se compensent."
    ]
  },
  {
    word: "Catalyseur",
    category: "Science",
    clues: [
      "Il accélère un changement tout en restant intact à la fin du processus.",
      "On l'emploie au sens figuré pour désigner un événement qui déclenche une crise ou un progrès.",
      "Une substance qui accélère une réaction chimique sans être consommée."
    ]
  },
  {
    word: "Périscope",
    category: "Objet",
    clues: [
      "Il permet d'observer au-dessus d'un obstacle tout en restant à l'abri.",
      "Il fonctionne grâce à deux miroirs inclinés à 45 degrés dans un tube.",
      "L'instrument optique utilisé par un sous-marin pour voir à la surface."
    ]
  },
  {
    word: "Toundra",
    category: "Géographie",
    clues: [
      "Un paysage vaste où le froid empêche les grands arbres de pousser.",
      "Son sous-sol reste gelé en permanence sous forme de pergélisol.",
      "La végétation rase de mousses et de lichens située près du cercle polaire arctique."
    ]
  },
  {
    word: "Alibi",
    category: "Droit / Enquête",
    clues: [
      "Un mot latin qui signifie littéralement « ailleurs ».",
      "Dans un roman policier, l'inspecteur cherche souvent à le démonter.",
      "La preuve qu'un suspect se trouvait à un autre endroit au moment des faits."
    ]
  },
  {
    word: "Écosystème",
    category: "Nature",
    clues: [
      "Un réseau d'interactions où la disparition d'un maillon affecte l'ensemble.",
      "Une forêt, un récif corallien ou une mare en constituent chacun un exemple.",
      "L'ensemble formé par un milieu naturel et tous les êtres vivants qui y interagissent."
    ]
  },
  {
    word: "Symphonie",
    category: "Musique",
    clues: [
      "Une œuvre monumentale généralement divisée en quatre mouvements.",
      "La neuvième de Beethoven est l'une des plus célèbres de l'histoire.",
      "Une grande composition musicale écrite pour un orchestre complet."
    ]
  }
];

module.exports = { WORDS };
