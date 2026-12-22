# Duel à Distance — 5 Mini-Jeux Compétitifs Temps Réel

Application web temps réel (**Node.js + Express + Socket.IO**) permettant à **2 équipes situées dans des lieux différents** de s'affronter **simultanément** sur 5 mini-jeux, avec règles explicites affichées avant chaque épreuve et décompte global cumulé des points.

## Pourquoi un serveur Node.js + Socket.IO ?
Un site statique (HTML/CSS/JS seul) ne peut pas synchroniser deux équipes distantes. Ce projet utilise un **serveur arbitre en temps réel (WebSockets)** qui garantit :
- **Synchronisation des horloges** (`time:sync`) pour aligner les comptes à rebours sur les deux écrans malgré le décalage d'horloge des appareils.
- **Départ simultané** après validation « Prêt » des deux équipes sur l'écran des règles.
- **Anti-triche par conception** : les réponses secrètes (mot mystère, motif mémoire en phase de rappel, estimations adverses, solution mathématique) ne sont jamais envoyées au navigateur avant la révélation.
- **Compensation de latence** pour les épreuves de réflexe/chronomètre (`performance.now()` borné et validé par le serveur).
- **Reconnexion automatique** sans perte de score si un joueur rafraîchit sa page ou change de réseau.

## Structure des fichiers
```
duel-distance/
├── package.json            # Dépendances (express, socket.io) et commande de lancement
├── server.js               # Serveur HTTP + WebSockets Socket.IO
├── render.yaml             # Configuration prête pour déploiement gratuit sur Render.com
├── Dockerfile              # Image Docker prête pour Railway, Fly.io ou VPS
├── data/
│   ├── words.js            # 30 mots de difficulté intermédiaire (3 indices progressifs chacun)
│   └── estimates.js        # 25 questions d'estimation chiffrée vérifiées
├── games/
│   ├── mathGenerator.js    # Générateur garanti solvable + évaluateur arithmétique sécurisé (sans eval)
│   └── roomManager.js      # Machine à états des salles, règles et arbitrage des 5 mini-jeux
└── public/
    ├── index.html          # Interface complète (Accueil, Lobby, Règles, 5 Arènes, Podium, Chat)
    ├── css/style.css       # Design sombre contrasté, responsive PC & mobile
    └── js/
        ├── app.js          # Client Socket.IO, synchro d'horloge, routage, effets audio Web Audio API
        └── games-ui.js     # Rendu et logique interactive des 5 mini-jeux
```

## Installation et lancement

### 1. En local (test rapide sur votre machine)
Prérequis : **Node.js 18+**.
```bash
npm install
npm start
```
Ouvrez deux onglets sur `http://localhost:3000` (un par équipe) pour tester immédiatement la compétition simultanée.

### 2. Jouer entre 2 lieux distants (2 options gratuites)

**Option A — Déploiement permanent gratuit sur Render.com (recommandé)**
1. Placez le dossier `duel-distance` dans un dépôt GitHub.
2. Connectez-vous sur [render.com](https://render.com) → **New +** → **Blueprint** (le fichier `render.yaml` configure tout automatiquement) ou **Web Service** (`Build Command: npm install`, `Start Command: npm start`).
3. Partagez l'URL HTTPS générée (`https://votre-app.onrender.com`) à l'équipe adverse.

**Option B — Partage immédiat depuis votre PC (sans hébergeur)**
1. Lancez `npm start` sur votre PC.
2. Dans un second terminal, exposez le port 3000 avec Cloudflare Tunnel (gratuit, sans compte) :
   ```bash
   npx cloudflared tunnel --url http://localhost:3000
   ```
3. Envoyez le lien `https://....trycloudflare.com` à l'équipe distante.

## Les 5 mini-jeux inclus
1. **Mot Mystère (5 manches, 45 s)** — Mot intermédiaire caché, catégorie + nombre de lettres + 3 indices progressifs (0 s / 15 s / 30 s) + lettres révélées. Délai anti-spam de 2 s et dernière chance de 8 s pour l'adversaire.
2. **Mémo-Grille (4 manches, grille 5×5)** — Mémorisation simultanée de 4, 5, 6 puis 7 cases, reproduction contre la montre avec barre de progression adverse en direct.
3. **Juste Écart (5 manches, 22 s)** — Estimations chiffrées verrouillées en secret simultané ; points attribués au plus proche + bonus de précision cumulables (exact, ≤ 5 %, ≤ 15 %).
4. **Compte Cible (5 manches, 35 s)** — Atteindre un nombre cible avec 5 tuiles (solution exacte garantie par le serveur). Compte à rebours final de 10 s déclenché dès le premier compte exact.
5. **Chrono-Cible & Réflexe (5 manches alternées)** — Alternance entre *Horloge Aveugle* (chrono masqué après 2,00 s) et *Feu Vert Réflexe* (faux départ = -20 pts).
