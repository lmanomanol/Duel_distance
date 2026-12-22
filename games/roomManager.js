const { WORDS } = require("../data/words");
const { ESTIMATES } = require("../data/estimates");
const { generateMathPuzzle, evaluateMathExpression } = require("./mathGenerator");

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const GAME_CATALOG = [
  {
    id: "word",
    order: 1,
    title: "Mot Mystère",
    subtitle: "Déduction lexicale en duel simultané",
    icon: "🔤",
    roundsCount: 5,
    durationLabel: "~3 à 4 min",
    objective: "Deviner le mot caché de difficulté intermédiaire avant l'équipe adverse à l'aide d'indices et de lettres révélés progressivement.",
    rules: [
      "5 manches de 45 secondes maximum jouées exactement en même temps.",
      "À 0 s : la catégorie, le nombre de lettres, la 1re lettre et l'Indice 1 apparaissent (palier à 100 pts).",
      "À 15 s : une 2e lettre et l'Indice 2 se dévoilent (palier à 70 pts).",
      "À 30 s : une 3e lettre et l'Indice 3 se dévoilent (palier à 40 pts).",
      "Les majuscules et les accents sont tolérés. Chaque erreur impose un délai anti-spam de 2 secondes.",
      "Dès qu'une équipe trouve le mot, l'équipe adverse dispose de 8 secondes de « Dernière chance » pour sauver 50 % des points du palier."
    ],
    scoring: [
      { label: "1re équipe à trouver (0–15 s / 15–30 s / 30–45 s)", points: "100 / 70 / 40 pts + 20 pts rapidité" },
      { label: "2e équipe pendant les 8 s de dernière chance", points: "50 % du palier en cours" },
      { label: "Mot non trouvé", points: "0 pt" }
    ],
    tip: "Ne tapez pas au hasard : le blocage de 2 secondes après chaque erreur peut coûter le bonus de rapidité."
  },
  {
    id: "memory",
    order: 2,
    title: "Mémo-Grille",
    subtitle: "Mémoire visuelle et vitesse synchronisée",
    icon: "🧩",
    roundsCount: 4,
    durationLabel: "~2 min",
    objective: "Mémoriser le motif lumineux sur une grille 5×5 identique pour les deux équipes et le reproduire plus vite et plus proprement que l'adversaire.",
    rules: [
      "4 manches à difficulté croissante : 4, 5, 6 puis 7 cases s'allument simultanément.",
      "Phase d'observation : 3,2 secondes aux manches 1 et 2, puis 2,8 secondes aux manches 3 et 4.",
      "Phase de reproduction : 18 secondes pour retrouver toutes les cases exactes en cliquant sur la grille.",
      "La progression de l'équipe adverse (nombre de cases validées) s'affiche en temps réel.",
      "Chaque clic sur une mauvaise case déclenche un flash rouge et retire 10 points."
    ],
    scoring: [
      { label: "1re équipe à compléter la grille", points: "80 pts + 25 pts rapidité (plancher 20 pts)" },
      { label: "2e équipe à compléter dans le temps", points: "60 pts (plancher 15 pts)" },
      { label: "Grille incomplète à la fin du chrono", points: "10 pts par case juste" },
      { label: "Pénalité par mauvaise case cliquée", points: "-10 pts" }
    ],
    tip: "Découpez mentalement le motif en formes simples (L, diagonale, bloc) plutôt que de mémoriser les cases une par une."
  },
  {
    id: "estimate",
    order: 3,
    title: "Juste Écart",
    subtitle: "Estimation chiffrée en secret simultané",
    icon: "🎯",
    roundsCount: 5,
    durationLabel: "~2 à 3 min",
    objective: "S'approcher le plus possible de valeurs réelles (géographie, sciences, records, culture) sans jamais voir la réponse adverse avant le déverrouillage.",
    rules: [
      "5 manches de 22 secondes maximum.",
      "Les deux équipes lisent la même question et saisissent une valeur numérique dans l'unité demandée.",
      "Cliquez sur « Verrouiller » : une réponse verrouillée est définitive et reste secrète jusqu'à la révélation.",
      "Dès que les deux équipes ont verrouillé (ou à la fin des 22 s), le serveur compare l'écart relatif à la vraie valeur."
    ],
    scoring: [
      { label: "Équipe la plus proche de la valeur réelle", points: "80 pts (60 pts chacune si égalité)" },
      { label: "Bonus Valeur exacte", points: "+50 pts (cumulable)" },
      { label: "Bonus Précision chirurgicale (écart ≤ 5 %)", points: "+30 pts (cumulable)" },
      { label: "Bonus Bonne fourchette (écart ≤ 15 %)", points: "+15 pts (cumulable)" }
    ],
    tip: "Les bonus de précision s'appliquent même si vous finissez 2e : soignez toujours votre ordre de grandeur."
  },
  {
    id: "math",
    order: 4,
    title: "Compte Cible",
    subtitle: "Logique arithmétique contre la montre",
    icon: "🧮",
    roundsCount: 5,
    durationLabel: "~3 à 4 min",
    objective: "Atteindre (ou approcher au plus près) le nombre cible en combinant les 5 tuiles proposées avec les opérations de base.",
    rules: [
      "5 manches de 35 secondes. Chaque tirage possède au moins une solution exacte garantie par le serveur.",
      "Utilisez les 5 nombres proposés avec +, −, ×, ÷ et parenthèses. Chaque tuile n'est utilisable qu'une seule fois.",
      "Vous pouvez valider une solution approchée en sécurité, puis la remplacer par une meilleure tant que le temps n'est pas écoulé.",
      "Dès qu'une équipe valide le compte exact, un compte à rebours final de 10 secondes s'enclenche pour l'équipe adverse."
    ],
    scoring: [
      { label: "1re équipe au compte exact", points: "100 pts + 25 pts rapidité" },
      { label: "2e équipe au compte exact", points: "90 pts" },
      { label: "Meilleure approche sans compte exact (écart ≤ 15)", points: "65 pts (50 pts chacune si égalité)" },
      { label: "Bonus Proximité (écart ≤ 3, hors compte exact)", points: "+15 pts" }
    ],
    tip: "Validez vite une bonne approche pour sécuriser des points, puis cherchez l'ajustement exact."
  },
  {
    id: "chrono",
    order: 5,
    title: "Chrono-Cible & Réflexe",
    subtitle: "Précision temporelle à l'aveugle et réflexe pur",
    icon: "⚡",
    roundsCount: 5,
    durationLabel: "~2 min",
    objective: "Dominer à la fois votre perception interne du temps et votre vitesse de réaction dans 5 duels synchronisés.",
    rules: [
      "5 manches alternées : Horloge Aveugle (manches 1, 3, 5) et Feu Vert Réflexe (manches 2, 4).",
      "Horloge Aveugle : un temps cible (entre 5,00 s et 9,00 s) est annoncé. Le chrono devient invisible après 2,00 s ; appuyez sur STOP au plus près de la cible.",
      "Feu Vert Réflexe : attendez que le panneau passe du ROUGE au VERT puis cliquez le plus vite possible.",
      "Tout clic avant le passage au vert compte comme un Faux Départ (-20 pts et manche perdue).",
      "La mesure locale haute précision est synchronisée avec le serveur pour neutraliser la latence réseau."
    ],
    scoring: [
      { label: "Vainqueur de la manche", points: "80 pts (60 pts chacune si égalité)" },
      { label: "Perdant avec tentative valide", points: "30 pts (10 pts si écart > 1,50 s à l'Horloge)" },
      { label: "Bonus Horloge < 0,15 s / Réflexe < 250 ms", points: "+25 pts / +20 pts" },
      { label: "Faux départ au Feu Vert", points: "-20 pts" }
    ],
    tip: "À l'Horloge Aveugle, calez votre comptage mental sur les 2 premières secondes visibles avant qu'elles ne disparaissent."
  }
];

function normalizeText(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
    this.socketIndex = new Map(); // socketId -> { roomCode, playerId, teamId }

    // Nettoyage automatique des salles inactives toutes les 10 minutes
    setInterval(() => this.cleanupStaleRooms(), 10 * 60 * 1000);
  }

  generateCode() {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = "";
      for (let i = 0; i < 4; i++) {
        code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return String(Date.now()).slice(-4);
  }

  schedule(room, fn, delayMs) {
    const timer = setTimeout(() => {
      room.timers.delete(timer);
      fn();
    }, delayMs);
    room.timers.add(timer);
    return timer;
  }

  clearTimers(room) {
    for (const t of room.timers) {
      clearTimeout(t);
    }
    room.timers.clear();
  }

  cleanupStaleRooms() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const onlineA = this.countOnline(room, "A");
      const onlineB = this.countOnline(room, "B");
      if (onlineA === 0 && onlineB === 0 && now - room.lastActivity > 30 * 60 * 1000) {
        this.clearTimers(room);
        this.rooms.delete(code);
      }
    }
  }

  countOnline(room, teamId) {
    let n = 0;
    for (const p of room.teams[teamId].players.values()) {
      if (p.connected) n++;
    }
    return n;
  }

  createRoom(socket, { playerId, teamName }) {
    const code = this.generateCode();
    const room = {
      code,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      phase: "LOBBY",
      tournamentMode: false,
      scores: { A: 0, B: 0 },
      completedGames: [],
      currentGameId: null,
      ready: { A: false, B: false },
      countdownEndsAt: null,
      activeGame: null,
      usedWordIndices: new Set(),
      usedEstimateIndices: new Set(),
      teams: {
        A: { id: "A", name: (teamName || "").trim().slice(0, 24) || "Équipe Bleue", players: new Map() },
        B: { id: "B", name: "Équipe Rose", players: new Map() }
      },
      timers: new Set(),
      chatHistory: []
    };

    this.rooms.set(code, room);
    this.attachPlayer(socket, room, playerId, "A");
    this.emitRoomState(room);
    return { ok: true, code, teamId: "A" };
  }

  joinRoom(socket, { roomCode, playerId, preferredTeam }) {
    const code = String(roomCode || "").trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Aucune salle trouvée avec le code "${code}".` };
    }

    // Détermine l'équipe : reconnexion existante, équipe demandée, ou équipe la moins remplie
    let teamId = null;
    if (room.teams.A.players.has(playerId)) teamId = "A";
    else if (room.teams.B.players.has(playerId)) teamId = "B";
    else if (preferredTeam === "A" || preferredTeam === "B") teamId = preferredTeam;
    else {
      const onlineA = this.countOnline(room, "A");
      const onlineB = this.countOnline(room, "B");
      teamId = onlineB <= onlineA ? "B" : "A";
    }

    this.attachPlayer(socket, room, playerId, teamId);
    this.emitRoomState(room);
    return { ok: true, code, teamId };
  }

  attachPlayer(socket, room, playerId, teamId) {
    this.detachSocket(socket);

    // Retire l'éventuelle ancienne appartenance à l'autre équipe dans la même salle
    const other = teamId === "A" ? "B" : "A";
    room.teams[other].players.delete(playerId);

    room.teams[teamId].players.set(playerId, {
      socketId: socket.id,
      connected: true
    });
    room.lastActivity = Date.now();

    socket.join(room.code);
    this.socketIndex.set(socket.id, { roomCode: room.code, playerId, teamId });
  }

  detachSocket(socket) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (room) {
      const p = room.teams[meta.teamId].players.get(meta.playerId);
      if (p && p.socketId === socket.id) {
        p.connected = false;
      }
      socket.leave(room.code);
      room.lastActivity = Date.now();
      this.emitRoomState(room);
    }
    this.socketIndex.delete(socket.id);
  }

  switchTeam(socket, targetTeam) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return { ok: false, error: "Non connecté à une salle." };
    const room = this.rooms.get(meta.roomCode);
    if (!room) return { ok: false, error: "Salle introuvable." };
    if (room.phase !== "LOBBY") {
      return { ok: false, error: "Impossible de changer d'équipe pendant un mini-jeu." };
    }
    if (targetTeam !== "A" && targetTeam !== "B") {
      return { ok: false, error: "Équipe invalide." };
    }

    this.attachPlayer(socket, room, meta.playerId, targetTeam);
    this.emitRoomState(room);
    return { ok: true, teamId: targetTeam };
  }

  renameTeam(socket, newName) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (!room) return;
    const cleaned = String(newName || "").trim().slice(0, 24);
    if (!cleaned) return;
    room.teams[meta.teamId].name = cleaned;
    room.lastActivity = Date.now();
    this.emitRoomState(room);
  }

  sendChat(socket, message) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (!room) return;
    const text = String(message || "").trim().slice(0, 140);
    if (!text) return;
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      teamId: meta.teamId,
      teamName: room.teams[meta.teamId].name,
      text,
      ts: Date.now()
    };
    room.chatHistory.push(entry);
    if (room.chatHistory.length > 30) room.chatHistory.shift();
    room.lastActivity = Date.now();
    this.io.to(room.code).emit("chat:message", entry);
  }

  // ===== Sélection & Lancement des mini-jeux =====

  selectGame(socket, { gameId, tournamentMode }) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return { ok: false, error: "Non connecté." };
    const room = this.rooms.get(meta.roomCode);
    if (!room) return { ok: false, error: "Salle introuvable." };
    if (room.phase !== "LOBBY") {
      return { ok: false, error: "Une manche est déjà en cours." };
    }

    if (this.countOnline(room, "A") === 0 || this.countOnline(room, "B") === 0) {
      return { ok: false, error: "Les deux équipes doivent avoir au moins un joueur connecté pour démarrer." };
    }

    let chosenId = gameId;
    if (tournamentMode) {
      room.tournamentMode = true;
      const doneSet = new Set(room.completedGames.map((g) => g.gameId));
      const nextGame = GAME_CATALOG.find((g) => !doneSet.has(g.id)) || GAME_CATALOG[0];
      chosenId = nextGame.id;
    } else {
      room.tournamentMode = false;
    }

    const spec = GAME_CATALOG.find((g) => g.id === chosenId);
    if (!spec) return { ok: false, error: "Mini-jeu inconnu." };

    this.clearTimers(room);
    room.currentGameId = spec.id;
    room.phase = "RULES";
    room.ready = { A: false, B: false };
    room.activeGame = null;
    room.lastActivity = Date.now();
    this.emitRoomState(room);
    return { ok: true };
  }

  returnToLobby(socket) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (!room) return;
    if (room.phase === "RULES" || room.phase === "GAME_SUMMARY") {
      this.clearTimers(room);
      room.phase = "LOBBY";
      room.currentGameId = null;
      room.activeGame = null;
      room.ready = { A: false, B: false };
      this.emitRoomState(room);
    }
  }

  resetTournament(socket) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (!room) return;
    this.clearTimers(room);
    room.phase = "LOBBY";
    room.tournamentMode = false;
    room.scores = { A: 0, B: 0 };
    room.completedGames = [];
    room.currentGameId = null;
    room.activeGame = null;
    room.ready = { A: false, B: false };
    room.lastActivity = Date.now();
    this.emitRoomState(room);
  }

  toggleReady(socket) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (!room) return;
    room.lastActivity = Date.now();

    if (room.phase === "RULES") {
      room.ready[meta.teamId] = !room.ready[meta.teamId];
      if (room.ready.A && room.ready.B) {
        this.startCountdown(room);
      } else {
        this.emitRoomState(room);
      }
    } else if (room.phase === "GAME_SUMMARY") {
      room.ready[meta.teamId] = !room.ready[meta.teamId];
      if (room.ready.A && room.ready.B) {
        this.advanceAfterGameSummary(room);
      } else {
        this.emitRoomState(room);
      }
    }
  }

  startCountdown(room) {
    this.clearTimers(room);
    room.phase = "COUNTDOWN";
    room.countdownEndsAt = Date.now() + 3200;
    this.emitRoomState(room);

    this.schedule(room, () => {
      this.initGame(room, room.currentGameId);
    }, 3200);
  }

  initGame(room, gameId) {
    const spec = GAME_CATALOG.find((g) => g.id === gameId);
    room.activeGame = {
      gameId,
      title: spec.title,
      roundIndex: 0,
      totalRounds: spec.roundsCount,
      gameScores: { A: 0, B: 0 },
      roundHistory: [],
      roundData: null,
      lastRoundResult: null
    };
    this.startNextRound(room);
  }

  startNextRound(room) {
    this.clearTimers(room);
    const ag = room.activeGame;
    if (!ag) return;

    if (ag.roundIndex >= ag.totalRounds) {
      this.finishGame(room);
      return;
    }

    room.phase = "PLAYING";
    ag.lastRoundResult = null;

    switch (ag.gameId) {
      case "word":
        this.startWordRound(room);
        break;
      case "memory":
        this.startMemoryRound(room);
        break;
      case "estimate":
        this.startEstimateRound(room);
        break;
      case "math":
        this.startMathRound(room);
        break;
      case "chrono":
        this.startChronoRound(room);
        break;
      default:
        break;
    }
  }

  concludeRound(room, resultObj) {
    this.clearTimers(room);
    const ag = room.activeGame;
    if (!ag || room.phase !== "PLAYING") return;

    const deltaA = Math.round(resultObj.deltaA || 0);
    const deltaB = Math.round(resultObj.deltaB || 0);

    room.scores.A = Math.max(0, room.scores.A + deltaA);
    room.scores.B = Math.max(0, room.scores.B + deltaB);
    ag.gameScores.A += deltaA;
    ag.gameScores.B += deltaB;

    const roundRecap = {
      roundNumber: ag.roundIndex + 1,
      ...resultObj,
      deltaA,
      deltaB
    };
    ag.roundHistory.push(roundRecap);
    ag.lastRoundResult = roundRecap;
    ag.roundIndex += 1;

    room.phase = "ROUND_RESULT";
    const pauseMs = ag.gameId === "estimate" ? 6500 : 5500;
    ag.nextRoundAt = Date.now() + pauseMs;
    this.emitRoomState(room);

    this.schedule(room, () => {
      this.startNextRound(room);
    }, pauseMs);
  }

  finishGame(room) {
    this.clearTimers(room);
    const ag = room.activeGame;
    if (!ag) return;

    const winner = ag.gameScores.A > ag.gameScores.B
      ? "A"
      : ag.gameScores.B > ag.gameScores.A
        ? "B"
        : "TIE";

    // Met à jour ou ajoute dans completedGames (permet de rejouer un mini-jeu en mode libre)
    const summary = {
      gameId: ag.gameId,
      title: ag.title,
      scoreA: ag.gameScores.A,
      scoreB: ag.gameScores.B,
      winner,
      rounds: ag.roundHistory
    };
    const existingIdx = room.completedGames.findIndex((g) => g.gameId === ag.gameId);
    if (existingIdx >= 0) {
      room.completedGames[existingIdx] = summary;
    } else {
      room.completedGames.push(summary);
    }

    room.phase = "GAME_SUMMARY";
    room.ready = { A: false, B: false };
    this.emitRoomState(room);
  }

  advanceAfterGameSummary(room) {
    this.clearTimers(room);
    const doneSet = new Set(room.completedGames.map((g) => g.gameId));
    if (doneSet.size >= GAME_CATALOG.length) {
      room.phase = "FINAL_PODIUM";
      room.currentGameId = null;
      room.activeGame = null;
      this.emitRoomState(room);
      return;
    }

    if (room.tournamentMode) {
      const nextGame = GAME_CATALOG.find((g) => !doneSet.has(g.id));
      if (nextGame) {
        room.currentGameId = nextGame.id;
        room.phase = "RULES";
        room.ready = { A: false, B: false };
        room.activeGame = null;
        this.emitRoomState(room);
        return;
      }
    }

    room.phase = "LOBBY";
    room.currentGameId = null;
    room.activeGame = null;
    room.ready = { A: false, B: false };
    this.emitRoomState(room);
  }

  // =========================================================================
  // JEU 1 : MOT MYSTÈRE
  // =========================================================================

  pickWord(room) {
    if (room.usedWordIndices.size >= WORDS.length) {
      room.usedWordIndices.clear();
    }
    const available = [];
    for (let i = 0; i < WORDS.length; i++) {
      if (!room.usedWordIndices.has(i)) available.push(i);
    }
    const idx = available[Math.floor(Math.random() * available.length)];
    room.usedWordIndices.add(idx);
    return WORDS[idx];
  }

  startWordRound(room) {
    const entry = this.pickWord(room);
    const letters = [...entry.word];
    // Ordre de révélation : indice 0 (1re lettre) dès t=0, puis 2 indices distincts à 15s et 30s
    const extraIndices = [];
    for (let i = 1; i < letters.length; i++) extraIndices.push(i);
    const shuffledExtras = shuffle(extraIndices);

    const now = Date.now();
    const rd = {
      word: entry.word,
      normalizedWord: normalizeText(entry.word),
      category: entry.category,
      clues: entry.clues,
      revealOrder: [0, shuffledExtras[0], shuffledExtras[1]].filter((v) => v !== undefined),
      clueLevel: 1, // 1 -> 100pts, 2 -> 70pts, 3 -> 40pts
      startedAt: now,
      endsAt: now + 45000,
      lastChanceActive: false,
      firstFinder: null,
      lockedTierPoints: null,
      teams: {
        A: { found: false, foundAt: null, points: 0, guesses: [], cooldownUntil: 0 },
        B: { found: false, foundAt: null, points: 0, guesses: [], cooldownUntil: 0 }
      },
      lastOpponentPulse: { A: null, B: null }
    };

    room.activeGame.roundData = rd;
    this.emitRoomState(room);

    // Palier 2 à 15 s
    this.schedule(room, () => {
      if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
      if (!rd.lastChanceActive) {
        rd.clueLevel = 2;
        this.emitRoomState(room);
      }
    }, 15000);

    // Palier 3 à 30 s
    this.schedule(room, () => {
      if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
      if (!rd.lastChanceActive) {
        rd.clueLevel = 3;
        this.emitRoomState(room);
      }
    }, 30000);

    // Fin de manche à 45 s
    this.schedule(room, () => {
      if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
      this.finishWordRound(room);
    }, 45000);
  }

  getWordTierPoints(clueLevel) {
    if (clueLevel === 1) return 100;
    if (clueLevel === 2) return 70;
    return 40;
  }

  handleWordGuess(socket, rawGuess) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return { ok: false, error: "Non connecté." };
    const room = this.rooms.get(meta.roomCode);
    if (!room || room.phase !== "PLAYING" || !room.activeGame || room.activeGame.gameId !== "word") {
      return { ok: false, error: "Manche inactive." };
    }

    const rd = room.activeGame.roundData;
    const team = meta.teamId;
    const other = team === "A" ? "B" : "A";
    const tState = rd.teams[team];
    const now = Date.now();

    if (tState.found) {
      return { ok: false, error: "Votre équipe a déjà trouvé le mot !" };
    }
    if (now < tState.cooldownUntil) {
      return { ok: false, error: "Patientez la fin du délai anti-spam (2 s)." };
    }

    const guessClean = String(rawGuess || "").trim().slice(0, 40);
    const norm = normalizeText(guessClean);
    if (!norm) {
      return { ok: false, error: "Saisissez un mot." };
    }

    if (norm === rd.normalizedWord) {
      tState.found = true;
      tState.foundAt = now;

      if (!rd.firstFinder) {
        const tierPts = this.getWordTierPoints(rd.clueLevel);
        rd.firstFinder = team;
        rd.lockedTierPoints = tierPts;
        tState.points = tierPts + 20;

        // Déclenche 8 secondes de dernière chance équitables pour l'adversaire
        rd.lastChanceActive = true;
        this.clearTimers(room);
        rd.endsAt = now + 8000;
        this.emitRoomState(room);

        this.schedule(room, () => {
          if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
          this.finishWordRound(room);
        }, 8000);
      } else {
        // 2e équipe trouve pendant la dernière chance -> 50 % du palier verrouillé
        tState.points = Math.round(rd.lockedTierPoints * 0.5);
        this.finishWordRound(room);
      }
      return { ok: true, correct: true };
    } else {
      tState.guesses.push(guessClean);
      tState.cooldownUntil = now + 2000;
      rd.lastOpponentPulse[other] = now;
      this.emitRoomState(room);
      return { ok: true, correct: false, cooldownUntil: tState.cooldownUntil };
    }
  }

  finishWordRound(room) {
    const rd = room.activeGame.roundData;
    const detailA = rd.teams.A.found
      ? (rd.firstFinder === "A" ? `Trouvé en 1er (${((rd.teams.A.foundAt - rd.startedAt) / 1000).toFixed(1)} s)` : "Sauvé en dernière chance !")
      : `${rd.teams.A.guesses.length} essai(s), non trouvé`;
    const detailB = rd.teams.B.found
      ? (rd.firstFinder === "B" ? `Trouvé en 1er (${((rd.teams.B.foundAt - rd.startedAt) / 1000).toFixed(1)} s)` : "Sauvé en dernière chance !")
      : `${rd.teams.B.guesses.length} essai(s), non trouvé`;

    this.concludeRound(room, {
      headline: `Le mot mystère était : ${rd.word.toUpperCase()}`,
      subline: `Catégorie : ${rd.category}`,
      detailA,
      detailB,
      deltaA: rd.teams.A.points,
      deltaB: rd.teams.B.points
    });
  }

  // =========================================================================
  // JEU 2 : MÉMO-GRILLE SYNCHRONISÉE
  // =========================================================================

  startMemoryRound(room) {
    const rIdx = room.activeGame.roundIndex; // 0..3
    const targetCounts = [4, 5, 6, 7];
    const targetCount = targetCounts[rIdx] || 5;
    const memorizeMs = rIdx < 2 ? 3200 : 2800;

    const allCells = Array.from({ length: 25 }, (_, i) => i);
    const pattern = shuffle(allCells).slice(0, targetCount).sort((a, b) => a - b);

    const now = Date.now();
    const rd = {
      subPhase: "MEMORIZE",
      pattern,
      targetCount,
      startedAt: now,
      endsAt: now + memorizeMs,
      recallStartedAt: null,
      firstFinisher: null,
      teams: {
        A: { found: [], wrongFlash: null, errors: 0, finished: false, finishedAt: null, points: 0 },
        B: { found: [], wrongFlash: null, errors: 0, finished: false, finishedAt: null, points: 0 }
      }
    };

    room.activeGame.roundData = rd;
    this.emitRoomState(room);

    this.schedule(room, () => {
      if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
      rd.subPhase = "RECALL";
      rd.recallStartedAt = Date.now();
      rd.endsAt = rd.recallStartedAt + 18000;
      this.emitRoomState(room);

      this.schedule(room, () => {
        if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
        this.finishMemoryRound(room);
      }, 18000);
    }, memorizeMs);
  }

  handleMemoryClick(socket, cellIndex) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (!room || room.phase !== "PLAYING" || !room.activeGame || room.activeGame.gameId !== "memory") return;

    const rd = room.activeGame.roundData;
    if (rd.subPhase !== "RECALL") return;

    const idx = Number(cellIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= 25) return;

    const team = meta.teamId;
    const tState = rd.teams[team];
    if (tState.finished) return;
    if (tState.found.includes(idx)) return;

    if (rd.pattern.includes(idx)) {
      tState.found.push(idx);
      tState.wrongFlash = null;

      if (tState.found.length === rd.targetCount) {
        tState.finished = true;
        tState.finishedAt = Date.now();
        if (!rd.firstFinisher) {
          rd.firstFinisher = team;
          tState.points = Math.max(20, 80 + 25 - tState.errors * 10);
        } else {
          tState.points = Math.max(15, 60 - tState.errors * 10);
        }
      }

      if (rd.teams.A.finished && rd.teams.B.finished) {
        this.finishMemoryRound(room);
      } else {
        this.emitRoomState(room);
      }
    } else {
      tState.errors += 1;
      tState.wrongFlash = { cell: idx, ts: Date.now() };
      this.emitRoomState(room);
    }
  }

  finishMemoryRound(room) {
    const rd = room.activeGame.roundData;
    for (const tid of ["A", "B"]) {
      const ts = rd.teams[tid];
      if (!ts.finished) {
        ts.points = Math.max(0, ts.found.length * 10 - ts.errors * 10);
      }
    }

    const fmtTeam = (tid) => {
      const ts = rd.teams[tid];
      if (ts.finished) {
        const sec = ((ts.finishedAt - rd.recallStartedAt) / 1000).toFixed(2);
        const badge = rd.firstFinisher === tid ? "1er ! " : "Complété ";
        return `${badge}(${sec} s, ${ts.errors} erreur${ts.errors > 1 ? "s" : ""})`;
      }
      return `${ts.found.length}/${rd.targetCount} cases (${ts.errors} erreur${ts.errors > 1 ? "s" : ""})`;
    };

    this.concludeRound(room, {
      headline: `Grille de ${rd.targetCount} cases terminée`,
      subline: "Motif complet révélé ci-dessous",
      memoryPattern: rd.pattern,
      detailA: fmtTeam("A"),
      detailB: fmtTeam("B"),
      deltaA: rd.teams.A.points,
      deltaB: rd.teams.B.points
    });
  }

  // =========================================================================
  // JEU 3 : JUSTE ÉCART (ESTIMATION)
  // =========================================================================

  pickEstimate(room) {
    if (room.usedEstimateIndices.size >= ESTIMATES.length) {
      room.usedEstimateIndices.clear();
    }
    const available = [];
    for (let i = 0; i < ESTIMATES.length; i++) {
      if (!room.usedEstimateIndices.has(i)) available.push(i);
    }
    const idx = available[Math.floor(Math.random() * available.length)];
    room.usedEstimateIndices.add(idx);
    return ESTIMATES[idx];
  }

  startEstimateRound(room) {
    const item = this.pickEstimate(room);
    const now = Date.now();
    const rd = {
      question: item.question,
      answer: item.answer,
      unit: item.unit,
      explanation: item.explanation,
      startedAt: now,
      endsAt: now + 22000,
      teams: {
        A: { locked: false, value: null },
        B: { locked: false, value: null }
      }
    };

    room.activeGame.roundData = rd;
    this.emitRoomState(room);

    this.schedule(room, () => {
      if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
      this.finishEstimateRound(room);
    }, 22000);
  }

  handleEstimateSubmit(socket, rawValue) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return { ok: false, error: "Non connecté." };
    const room = this.rooms.get(meta.roomCode);
    if (!room || room.phase !== "PLAYING" || !room.activeGame || room.activeGame.gameId !== "estimate") {
      return { ok: false, error: "Manche inactive." };
    }

    const rd = room.activeGame.roundData;
    const tState = rd.teams[meta.teamId];
    if (tState.locked) {
      return { ok: false, error: "Votre réponse est déjà verrouillée." };
    }

    const normalized = String(rawValue ?? "").trim().replace(/\s+/g, "").replace(",", ".");
    const num = Number(normalized);
    if (!normalized || !Number.isFinite(num)) {
      return { ok: false, error: "Entrez une valeur numérique valide." };
    }

    tState.locked = true;
    tState.value = num;

    if (rd.teams.A.locked && rd.teams.B.locked) {
      this.finishEstimateRound(room);
    } else {
      this.emitRoomState(room);
    }
    return { ok: true };
  }

  finishEstimateRound(room) {
    const rd = room.activeGame.roundData;
    const ans = rd.answer;
    const calcErr = (v) => (v === null ? Infinity : Math.abs(v - ans) / Math.max(1, Math.abs(ans)));

    const errA = calcErr(rd.teams.A.value);
    const errB = calcErr(rd.teams.B.value);

    let ptsA = 0;
    let ptsB = 0;

    // Points de duel (plus proche)
    if (errA < errB && Number.isFinite(errA)) {
      ptsA += 80;
    } else if (errB < errA && Number.isFinite(errB)) {
      ptsB += 80;
    } else if (Number.isFinite(errA) && Number.isFinite(errB) && Math.abs(errA - errB) < 1e-12) {
      ptsA += 60;
      ptsB += 60;
    }

    // Bonus de précision cumulables
    const precisionBonus = (val, err) => {
      if (val === null) return { pts: 0, label: "" };
      if (Math.abs(val - ans) < 1e-9) return { pts: 50, label: " • EXACT (+50)" };
      if (err <= 0.05) return { pts: 30, label: " • ≤ 5 % (+30)" };
      if (err <= 0.15) return { pts: 15, label: " • ≤ 15 % (+15)" };
      return { pts: 0, label: "" };
    };

    const bA = precisionBonus(rd.teams.A.value, errA);
    const bB = precisionBonus(rd.teams.B.value, errB);
    ptsA += bA.pts;
    ptsB += bB.pts;

    const fmtVal = (val, err, bonusLbl) => {
      if (val === null) return "Aucune réponse";
      const pct = (err * 100).toFixed(1);
      return `${val.toLocaleString("fr-FR")} ${rd.unit} (écart ${pct} %)${bonusLbl}`;
    };

    this.concludeRound(room, {
      headline: `Réponse : ${ans.toLocaleString("fr-FR")} ${rd.unit}`,
      subline: rd.explanation,
      detailA: fmtVal(rd.teams.A.value, errA, bA.label),
      detailB: fmtVal(rd.teams.B.value, errB, bB.label),
      deltaA: ptsA,
      deltaB: ptsB
    });
  }

  // =========================================================================
  // JEU 4 : COMPTE CIBLE (MATH)
  // =========================================================================

  startMathRound(room) {
    const puzzle = generateMathPuzzle();
    const now = Date.now();
    const rd = {
      tiles: puzzle.tiles,
      target: puzzle.target,
      exampleSolution: puzzle.exampleSolution,
      startedAt: now,
      endsAt: now + 35000,
      firstExact: null,
      finalSprintActive: false,
      teams: {
        A: { expression: null, value: null, diff: Infinity, exact: false, submittedAt: null },
        B: { expression: null, value: null, diff: Infinity, exact: false, submittedAt: null }
      }
    };

    room.activeGame.roundData = rd;
    this.emitRoomState(room);

    this.schedule(room, () => {
      if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
      this.finishMathRound(room);
    }, 35000);
  }

  handleMathSubmit(socket, rawExpression) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return { ok: false, error: "Non connecté." };
    const room = this.rooms.get(meta.roomCode);
    if (!room || room.phase !== "PLAYING" || !room.activeGame || room.activeGame.gameId !== "math") {
      return { ok: false, error: "Manche inactive." };
    }

    const rd = room.activeGame.roundData;
    const team = meta.teamId;
    const tState = rd.teams[team];

    if (tState.exact) {
      return { ok: false, error: "Votre équipe a déjà validé le compte exact !" };
    }

    const evalRes = evaluateMathExpression(rawExpression, rd.tiles);
    if (!evalRes.valid) {
      return { ok: false, error: evalRes.error };
    }

    const diff = Math.abs(evalRes.value - rd.target);
    const isExact = diff < 1e-9;

    tState.expression = String(rawExpression).trim();
    tState.value = evalRes.value;
    tState.diff = diff;
    tState.exact = isExact;
    tState.submittedAt = Date.now();

    if (isExact) {
      if (!rd.firstExact) {
        rd.firstExact = team;
        const remaining = rd.endsAt - Date.now();
        if (remaining > 10000) {
          this.clearTimers(room);
          rd.finalSprintActive = true;
          rd.endsAt = Date.now() + 10000;
          this.schedule(room, () => {
            if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
            this.finishMathRound(room);
          }, 10000);
        }
        this.emitRoomState(room);
      } else {
        // Les deux équipes ont le compte exact -> fin immédiate
        this.finishMathRound(room);
      }
    } else {
      this.emitRoomState(room);
    }

    return { ok: true, value: evalRes.value, exact: isExact, diff };
  }

  finishMathRound(room) {
    const rd = room.activeGame.roundData;
    const a = rd.teams.A;
    const b = rd.teams.B;

    let ptsA = 0;
    let ptsB = 0;

    if (a.exact || b.exact) {
      if (a.exact) ptsA = rd.firstExact === "A" ? 125 : 90;
      if (b.exact) ptsB = rd.firstExact === "B" ? 125 : 90;
      // Si l'autre équipe n'a pas le compte exact mais est très proche (<= 3), elle prend le bonus proximité
      if (!a.exact && a.diff <= 3) ptsA += 15;
      if (!b.exact && b.diff <= 3) ptsB += 15;
    } else {
      const validA = a.diff <= 15;
      const validB = b.diff <= 15;
      if (validA && (!validB || a.diff < b.diff)) {
        ptsA += 65;
      } else if (validB && (!validA || b.diff < a.diff)) {
        ptsB += 65;
      } else if (validA && validB && Math.abs(a.diff - b.diff) < 1e-9) {
        ptsA += 50;
        ptsB += 50;
      }
      if (a.diff <= 3) ptsA += 15;
      if (b.diff <= 3) ptsB += 15;
    }

    const fmt = (t, tid) => {
      if (t.value === null) return "Aucun calcul validé";
      if (t.exact) {
        const tag = rd.firstExact === tid ? "COMPTE EXACT en 1er !" : "COMPTE EXACT !";
        return `${t.expression} = ${t.value} (${tag})`;
      }
      return `${t.expression} = ${t.value} (écart ${Number(t.diff.toFixed(2))})`;
    };

    this.concludeRound(room, {
      headline: `Cible : ${rd.target}`,
      subline: `Exemple de solution exacte : ${rd.exampleSolution}`,
      detailA: fmt(a, "A"),
      detailB: fmt(b, "B"),
      deltaA: ptsA,
      deltaB: ptsB
    });
  }

  // =========================================================================
  // JEU 5 : CHRONO-CIBLE & RÉFLEXE SYNCHRO
  // =========================================================================

  startChronoRound(room) {
    const rIdx = room.activeGame.roundIndex; // 0..4
    const mode = rIdx % 2 === 0 ? "blind_clock" : "reaction";
    const now = Date.now();

    if (mode === "blind_clock") {
      const possibleTargets = [5000, 5500, 6000, 6500, 7000, 7500, 8000, 8500];
      const targetMs = possibleTargets[Math.floor(Math.random() * possibleTargets.length)];
      const maxDurationMs = targetMs + 5000;

      const rd = {
        mode: "blind_clock",
        targetMs,
        hideAfterMs: 2000,
        startedAt: now,
        endsAt: now + maxDurationMs,
        teams: {
          A: { stopped: false, elapsedMs: null, diffMs: Infinity },
          B: { stopped: false, elapsedMs: null, diffMs: Infinity }
        }
      };

      room.activeGame.roundData = rd;
      this.emitRoomState(room);

      this.schedule(room, () => {
        if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
        this.finishChronoRound(room);
      }, maxDurationMs);
    } else {
      const delayMs = 2800 + Math.floor(Math.random() * 3700); // 2,8 s à 6,5 s
      const greenAt = now + delayMs;
      const maxDurationMs = delayMs + 4000;

      const rd = {
        mode: "reaction",
        startedAt: now,
        greenAt,
        endsAt: now + maxDurationMs,
        teams: {
          A: { stopped: false, falseStart: false, reactionMs: null },
          B: { stopped: false, falseStart: false, reactionMs: null }
        }
      };

      room.activeGame.roundData = rd;
      this.emitRoomState(room);

      this.schedule(room, () => {
        if (room.phase !== "PLAYING" || !room.activeGame || room.activeGame.roundData !== rd) return;
        this.finishChronoRound(room);
      }, maxDurationMs);
    }
  }

  handleChronoStop(socket, payload) {
    const meta = this.socketIndex.get(socket.id);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (!room || room.phase !== "PLAYING" || !room.activeGame || room.activeGame.gameId !== "chrono") return;

    const rd = room.activeGame.roundData;
    const team = meta.teamId;
    const tState = rd.teams[team];
    if (tState.stopped) return;

    const now = Date.now();

    if (rd.mode === "blind_clock") {
      const serverElapsed = now - rd.startedAt;
      const clientElapsed = Number(payload && payload.elapsedMs);
      // Vérifie la cohérence avec le serveur pour éviter la triche tout en éliminant la latence réseau
      let finalElapsed = serverElapsed;
      if (Number.isFinite(clientElapsed) && clientElapsed >= 500 && Math.abs(clientElapsed - serverElapsed) <= 1500) {
        finalElapsed = Math.round(clientElapsed);
      }

      tState.stopped = true;
      tState.elapsedMs = finalElapsed;
      tState.diffMs = Math.abs(finalElapsed - rd.targetMs);
    } else {
      const clientFalseStart = Boolean(payload && payload.falseStart);
      const serverReaction = now - rd.greenAt;

      if (clientFalseStart || serverReaction < -50) {
        tState.stopped = true;
        tState.falseStart = true;
        tState.reactionMs = null;
      } else {
        const clientReaction = Number(payload && payload.reactionMs);
        let finalReaction = Math.max(80, serverReaction);
        if (
          Number.isFinite(clientReaction) &&
          clientReaction >= 80 &&
          Math.abs(clientReaction - serverReaction) <= 1200
        ) {
          finalReaction = Math.round(clientReaction);
        }
        tState.stopped = true;
        tState.falseStart = false;
        tState.reactionMs = finalReaction;
      }
    }

    if (rd.teams.A.stopped && rd.teams.B.stopped) {
      this.finishChronoRound(room);
    } else {
      this.emitRoomState(room);
    }
  }

  finishChronoRound(room) {
    const rd = room.activeGame.roundData;
    const a = rd.teams.A;
    const b = rd.teams.B;
    let ptsA = 0;
    let ptsB = 0;

    if (rd.mode === "blind_clock") {
      const diffA = a.stopped ? a.diffMs : Infinity;
      const diffB = b.stopped ? b.diffMs : Infinity;

      if (Number.isFinite(diffA) && Number.isFinite(diffB) && Math.abs(diffA - diffB) <= 10) {
        ptsA += 60;
        ptsB += 60;
      } else if (diffA < diffB) {
        ptsA += 80;
        if (Number.isFinite(diffB)) ptsB += diffB <= 1500 ? 30 : 10;
      } else if (diffB < diffA) {
        ptsB += 80;
        if (Number.isFinite(diffA)) ptsA += diffA <= 1500 ? 30 : 10;
      }

      if (diffA < 150) ptsA += 25;
      if (diffB < 150) ptsB += 25;

      const fmt = (t) => {
        if (!t.stopped) return "Temps dépassé (pas de clic)";
        const bonus = t.diffMs < 150 ? " • Précision (+25)" : "";
        return `${(t.elapsedMs / 1000).toFixed(2)} s (écart ${(t.diffMs / 1000).toFixed(2)} s)${bonus}`;
      };

      this.concludeRound(room, {
        headline: `Horloge Aveugle — Cible : ${(rd.targetMs / 1000).toFixed(2)} s`,
        subline: "Le chrono était masqué après 2,00 s",
        detailA: fmt(a),
        detailB: fmt(b),
        deltaA: ptsA,
        deltaB: ptsB
      });
    } else {
      const validA = a.stopped && !a.falseStart;
      const validB = b.stopped && !b.falseStart;

      if (a.falseStart) ptsA = -20;
      if (b.falseStart) ptsB = -20;

      if (validA && validB) {
        if (Math.abs(a.reactionMs - b.reactionMs) <= 5) {
          ptsA += 60;
          ptsB += 60;
        } else if (a.reactionMs < b.reactionMs) {
          ptsA += 80;
          ptsB += 30;
        } else {
          ptsB += 80;
          ptsA += 30;
        }
      } else if (validA) {
        ptsA += 80;
      } else if (validB) {
        ptsB += 80;
      }

      if (validA && a.reactionMs < 250) ptsA += 20;
      if (validB && b.reactionMs < 250) ptsB += 20;

      const fmt = (t) => {
        if (t.falseStart) return "FAUX DÉPART ! (-20 pts)";
        if (!t.stopped) return "Trop lent (pas de clic)";
        const bonus = t.reactionMs < 250 ? " • Éclair (+20)" : "";
        return `${t.reactionMs} ms${bonus}`;
      };

      this.concludeRound(room, {
        headline: "Feu Vert — Duel de Réflexes",
        subline: "Temps de réaction mesuré dès l'affichage du vert",
        detailA: fmt(a),
        detailB: fmt(b),
        deltaA: ptsA,
        deltaB: ptsB
      });
    }
  }

  // =========================================================================
  // CONSTRUCTION DE L'ÉTAT SANITISÉ PAR ÉQUIPE (ANTI-TRICHE)
  // =========================================================================

  buildSanitizedGame(room, viewerTeam) {
    const ag = room.activeGame;
    if (!ag) return null;

    const base = {
      gameId: ag.gameId,
      title: ag.title,
      roundIndex: ag.roundIndex,
      totalRounds: ag.totalRounds,
      gameScores: ag.gameScores,
      roundHistory: ag.roundHistory,
      lastRoundResult: ag.lastRoundResult,
      nextRoundAt: ag.nextRoundAt || null
    };

    if (room.phase !== "PLAYING" || !ag.roundData) {
      return base;
    }

    const rd = ag.roundData;
    const other = viewerTeam === "A" ? "B" : "A";

    if (ag.gameId === "word") {
      const revealedIndices = new Set(rd.revealOrder.slice(0, rd.clueLevel));
      const maskedLetters = [...rd.word].map((ch, idx) =>
        revealedIndices.has(idx) ? ch.toUpperCase() : "_"
      );
      const myState = rd.teams[viewerTeam];
      const oppState = rd.teams[other];

      base.round = {
        category: rd.category,
        wordLength: [...rd.word].length,
        maskedLetters,
        clueLevel: rd.clueLevel,
        tierPoints: this.getWordTierPoints(rd.clueLevel),
        clues: rd.clues.slice(0, rd.clueLevel),
        endsAt: rd.endsAt,
        lastChanceActive: rd.lastChanceActive,
        firstFinder: rd.firstFinder,
        myFound: myState.found,
        myGuesses: myState.guesses,
        myCooldownUntil: myState.cooldownUntil,
        opponentFound: oppState.found,
        opponentPulseTs: rd.lastOpponentPulse[viewerTeam]
      };
    } else if (ag.gameId === "memory") {
      const myState = rd.teams[viewerTeam];
      const oppState = rd.teams[other];
      base.round = {
        subPhase: rd.subPhase,
        targetCount: rd.targetCount,
        endsAt: rd.endsAt,
        // N'envoie le motif QUE pendant la phase MEMORIZE !
        pattern: rd.subPhase === "MEMORIZE" ? rd.pattern : null,
        myFound: myState.found,
        myErrors: myState.errors,
        myFinished: myState.finished,
        myWrongFlash: myState.wrongFlash,
        opponentFoundCount: oppState.found.length,
        opponentFinished: oppState.finished
      };
    } else if (ag.gameId === "estimate") {
      const myState = rd.teams[viewerTeam];
      const oppState = rd.teams[other];
      base.round = {
        question: rd.question,
        unit: rd.unit,
        endsAt: rd.endsAt,
        myLocked: myState.locked,
        myValue: myState.value,
        opponentLocked: oppState.locked
      };
    } else if (ag.gameId === "math") {
      const myState = rd.teams[viewerTeam];
      const oppState = rd.teams[other];
      base.round = {
        tiles: rd.tiles,
        target: rd.target,
        endsAt: rd.endsAt,
        finalSprintActive: rd.finalSprintActive,
        firstExact: rd.firstExact,
        myExpression: myState.expression,
        myValue: myState.value,
        myExact: myState.exact,
        opponentSubmitted: oppState.value !== null,
        opponentExact: oppState.exact
      };
    } else if (ag.gameId === "chrono") {
      const myState = rd.teams[viewerTeam];
      const oppState = rd.teams[other];
      base.round = {
        mode: rd.mode,
        startedAt: rd.startedAt,
        endsAt: rd.endsAt,
        targetMs: rd.targetMs || null,
        hideAfterMs: rd.hideAfterMs || null,
        greenAt: rd.greenAt || null,
        myStopped: myState.stopped,
        myFalseStart: Boolean(myState.falseStart),
        opponentStopped: oppState.stopped,
        opponentFalseStart: Boolean(oppState.falseStart)
      };
    }

    return base;
  }

  getPublicState(room, viewerTeam) {
    return {
      code: room.code,
      phase: room.phase,
      tournamentMode: room.tournamentMode,
      scores: room.scores,
      completedGames: room.completedGames,
      currentGameId: room.currentGameId,
      ready: room.ready,
      countdownEndsAt: room.countdownEndsAt,
      viewerTeam,
      catalog: GAME_CATALOG,
      teams: {
        A: { id: "A", name: room.teams.A.name, onlineCount: this.countOnline(room, "A") },
        B: { id: "B", name: room.teams.B.name, onlineCount: this.countOnline(room, "B") }
      },
      game: this.buildSanitizedGame(room, viewerTeam),
      chatHistory: room.chatHistory
    };
  }

  emitRoomState(room) {
    for (const teamId of ["A", "B"]) {
      const payload = this.getPublicState(room, teamId);
      for (const p of room.teams[teamId].players.values()) {
        if (p.connected && p.socketId) {
          this.io.to(p.socketId).emit("room:state", payload);
        }
      }
    }
  }
}

module.exports = { RoomManager, GAME_CATALOG };
