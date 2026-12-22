(function () {
  "use strict";

  const socket = io();

  // Identifiant persistant par onglet pour reconnexion fluide en cas de coupure réseau
  let playerId = sessionStorage.getItem("duel_player_id");
  if (!playerId) {
    playerId = "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    sessionStorage.setItem("duel_player_id", playerId);
  }

  let currentState = null;
  let serverOffsetMs = 0;
  let soundEnabled = true;
  let audioCtx = null;
  let lastCountdownBeep = null;
  let roundTimerTotalMs = 1000;
  let lastTimerRoundKey = null;
  let chatOpen = false;
  let unreadChat = 0;
  let toastTimeout = null;

  function getServerNow() {
    return Date.now() + serverOffsetMs;
  }

  // ===== Synchronisation d'horloge client <-> serveur =====
  function syncClock() {
    const clientSentAt = Date.now();
    socket.emit("time:sync", { clientSentAt }, (res) => {
      if (!res || !res.serverTime) return;
      const rtt = Date.now() - res.clientSentAt;
      serverOffsetMs = res.serverTime - (res.clientSentAt + rtt / 2);
      const pill = document.getElementById("sync-status");
      if (pill) {
        pill.textContent = `⚡ Synchro (${Math.max(1, Math.round(rtt / 2))} ms)`;
      }
    });
  }

  // ===== Effets sonores synthétisés (Web Audio API, zéro fichier externe) =====
  function playSound(type) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      const now = audioCtx.currentTime;

      if (type === "beep") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === "go") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(980, now);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (type === "success") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(587, now);
        osc.frequency.setValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "wrong") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(190, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      }
    } catch (_err) {
      // Ignore si bloqué par politique navigateur
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showOnlyView(viewId) {
    document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
    const target = document.getElementById(viewId);
    if (target) target.classList.remove("hidden");
  }

  // ===== Rendu du Header Global (décompte permanent des points) =====
  function renderHeader(state) {
    const hdr = document.getElementById("global-header");
    const chatWidget = document.getElementById("chat-widget");
    if (!state) {
      hdr.classList.add("hidden");
      chatWidget.classList.add("hidden");
      return;
    }

    hdr.classList.remove("hidden");
    chatWidget.classList.remove("hidden");

    document.getElementById("hdr-room-code").textContent = state.code;
    document.getElementById("hdr-name-a").textContent = state.teams.A.name;
    document.getElementById("hdr-name-b").textContent = state.teams.B.name;
    document.getElementById("hdr-score-a").textContent = state.scores.A;
    document.getElementById("hdr-score-b").textContent = state.scores.B;

    document.getElementById("dot-a").className = "status-dot " + (state.teams.A.onlineCount > 0 ? "online" : "offline");
    document.getElementById("dot-b").className = "status-dot " + (state.teams.B.onlineCount > 0 ? "online" : "offline");

    document.getElementById("hdr-you-a").classList.toggle("hidden", state.viewerTeam !== "A");
    document.getElementById("hdr-you-b").classList.toggle("hidden", state.viewerTeam !== "B");
  }

  // ===== Rendu du Lobby =====
  function renderLobby(state) {
    showOnlyView("view-lobby");
    const inviteUrl = `${window.location.origin}/?room=${state.code}`;
    document.getElementById("invite-url").textContent = inviteUrl;

    const myTeam = state.viewerTeam;
    for (const tid of ["A", "B"]) {
      const lower = tid.toLowerCase();
      const t = state.teams[tid];
      const isMine = myTeam === tid;

      document.getElementById(`lobby-card-${lower}`).classList.toggle("is-mine", isMine);
      document.getElementById(`lobby-online-${lower}`).textContent =
        t.onlineCount > 0 ? `🟢 ${t.onlineCount} connecté${t.onlineCount > 1 ? "s" : ""}` : "⚪ En attente...";
      document.getElementById(`lobby-score-${lower}`).textContent = state.scores[tid];

      const nameInput = document.getElementById(`lobby-name-input-${lower}`);
      const saveBtn = document.getElementById(`btn-save-name-${lower}`);
      if (document.activeElement !== nameInput) {
        nameInput.value = t.name;
      }
      nameInput.disabled = !isMine;
      saveBtn.classList.toggle("hidden", !isMine);

      const joinBtn = document.getElementById(`btn-join-${lower}`);
      joinBtn.disabled = isMine;
      joinBtn.textContent = isMine ? "Votre équipe ✔" : "Rejoindre";
    }

    const bothReadyToStart = state.teams.A.onlineCount > 0 && state.teams.B.onlineCount > 0;
    document.getElementById("lobby-wait-banner").classList.toggle("hidden", bothReadyToStart);

    const doneMap = new Map(state.completedGames.map((g) => [g.gameId, g]));
    const allDone = doneMap.size >= state.catalog.length;

    const startTourneyBtn = document.getElementById("btn-start-tournament");
    startTourneyBtn.disabled = !bothReadyToStart;
    startTourneyBtn.textContent =
      doneMap.size > 0 && !allDone
        ? `🏆 Reprendre le Tournoi (${doneMap.size}/${state.catalog.length} joués)`
        : "🏆 Lancer le Tournoi Complet (5 mini-jeux)";

    document.getElementById("btn-lobby-podium").classList.toggle("hidden", doneMap.size === 0);
    document.getElementById("btn-lobby-reset").classList.toggle("hidden", doneMap.size === 0 && state.scores.A === 0 && state.scores.B === 0);

    const grid = document.getElementById("lobby-games-grid");
    grid.innerHTML = state.catalog
      .map((g) => {
        const done = doneMap.get(g.id);
        const doneHtml = done
          ? `<div class="game-card-done">✔ Joué — ${escapeHtml(state.teams.A.name)} ${done.scoreA} vs ${done.scoreB} ${escapeHtml(state.teams.B.name)}</div>`
          : "";
        return `
          <div class="game-card ${done ? "completed" : ""}">
            <div class="game-card-top">
              <span class="game-card-icon">${g.icon}</span>
              <div>
                <div class="game-card-title">${g.order}. ${escapeHtml(g.title)}</div>
                <div class="game-card-meta">${escapeHtml(g.subtitle)} • ${g.roundsCount} manches (${g.durationLabel})</div>
              </div>
            </div>
            ${doneHtml}
            <button class="btn btn-outline btn-sm btn-play-single" data-game="${g.id}" ${bothReadyToStart ? "" : "disabled"}>
              ${done ? "Rejouer ce jeu" : "Voir les règles & jouer"}
            </button>
          </div>
        `;
      })
      .join("");

    grid.querySelectorAll(".btn-play-single").forEach((btn) => {
      btn.addEventListener("click", () => {
        socket.emit("room:select_game", { gameId: btn.dataset.game, tournamentMode: false }, (res) => {
          if (res && !res.ok) showToast(res.error);
        });
      });
    });
  }

  // ===== Rendu des Règles Explicites =====
  function renderRules(state) {
    showOnlyView("view-rules");
    const spec = state.catalog.find((g) => g.id === state.currentGameId);
    if (!spec) return;

    document.getElementById("rules-icon").textContent = spec.icon;
    document.getElementById("rules-meta").textContent = `ÉPREUVE ${spec.order} / ${state.catalog.length} • ${spec.roundsCount} MANCHES • ${spec.durationLabel}`;
    document.getElementById("rules-title").textContent = spec.title;
    document.getElementById("rules-subtitle").textContent = spec.subtitle;
    document.getElementById("rules-objective").textContent = spec.objective;
    document.getElementById("rules-list").innerHTML = spec.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    document.getElementById("rules-scoring-body").innerHTML = spec.scoring
      .map((row) => `<tr><td>${escapeHtml(row.label)}</td><td><strong>${escapeHtml(row.points)}</strong></td></tr>`)
      .join("");
    document.getElementById("rules-tip").textContent = spec.tip;

    const rA = document.getElementById("ready-status-a");
    const rB = document.getElementById("ready-status-b");
    rA.textContent = `${state.teams.A.name} : ${state.ready.A ? "✅ Prête !" : "📖 En lecture..."}`;
    rB.textContent = `${state.teams.B.name} : ${state.ready.B ? "✅ Prête !" : "📖 En lecture..."}`;
    rA.classList.toggle("is-ready", state.ready.A);
    rB.classList.toggle("is-ready", state.ready.B);

    const myReady = state.ready[state.viewerTeam];
    const btnReady = document.getElementById("btn-rules-ready");
    btnReady.textContent = myReady ? "⏳ Prêts ! (En attente de l'adversaire...)" : "✅ Notre équipe est prête !";
    btnReady.className = myReady ? "btn btn-success btn-lg" : "btn btn-primary btn-lg";
  }

  // ===== Rendu Compte à rebours =====
  function renderCountdown(state) {
    showOnlyView("view-countdown");
    const spec = state.catalog.find((g) => g.id === state.currentGameId);
    document.getElementById("countdown-game-name").textContent = spec ? `${spec.icon} ${spec.title}` : "Préparez-vous";
  }

  // ===== Rendu Arène Active =====
  function renderPlaying(state) {
    showOnlyView("view-playing");
    const g = state.game;
    if (!g || !g.round) return;

    document.getElementById("arena-game-title").textContent = g.title;
    document.getElementById("arena-round-badge").textContent = `Manche ${g.roundIndex + 1} / ${g.totalRounds}`;

    const timerKey = `${g.gameId}_${g.roundIndex}_${g.round.subPhase || ""}_${g.round.lastChanceActive ? "lc" : ""}_${g.round.finalSprintActive ? "fs" : ""}`;
    if (timerKey !== lastTimerRoundKey) {
      lastTimerRoundKey = timerKey;
      roundTimerTotalMs = Math.max(1000, g.round.endsAt - getServerNow());
    }

    window.GamesUI.mountOrUpdate(state, {
      socket,
      getServerNow,
      playSound,
      showToast
    });
  }

  // ===== Rendu Résultat de Manche =====
  function renderRoundResult(state) {
    showOnlyView("view-round-result");
    const g = state.game;
    const rr = g && g.lastRoundResult;
    if (!rr) return;

    document.getElementById("rr-round-label").textContent = `${g.title} — Résultat de la manche ${rr.roundNumber} / ${g.totalRounds}`;
    document.getElementById("rr-headline").textContent = rr.headline;
    document.getElementById("rr-subline").textContent = rr.subline || "";

    const memRecap = document.getElementById("rr-memory-recap");
    if (Array.isArray(rr.memoryPattern)) {
      memRecap.classList.remove("hidden");
      const set = new Set(rr.memoryPattern);
      let html = '<div class="memory-mini-grid">';
      for (let i = 0; i < 25; i++) {
        html += `<div class="memory-mini-cell ${set.has(i) ? "lit" : ""}"></div>`;
      }
      html += "</div>";
      memRecap.innerHTML = html;
    } else {
      memRecap.classList.add("hidden");
      memRecap.innerHTML = "";
    }

    document.getElementById("rr-name-a").textContent = state.teams.A.name;
    document.getElementById("rr-name-b").textContent = state.teams.B.name;
    document.getElementById("rr-detail-a").textContent = rr.detailA;
    document.getElementById("rr-detail-b").textContent = rr.detailB;

    const fmtDelta = (el, val) => {
      el.textContent = (val > 0 ? `+${val}` : `${val}`) + " pts";
      el.className = "rr-delta" + (val < 0 ? " negative" : val === 0 ? " zero" : "");
    };
    fmtDelta(document.getElementById("rr-delta-a"), rr.deltaA);
    fmtDelta(document.getElementById("rr-delta-b"), rr.deltaB);
  }

  // ===== Rendu Bilan d'un Mini-Jeu =====
  function renderGameSummary(state) {
    showOnlyView("view-game-summary");
    const g = state.game;
    if (!g) return;

    const sA = g.gameScores.A;
    const sB = g.gameScores.B;
    document.getElementById("gs-badge").textContent = `Fin de l'épreuve : ${g.title}`;
    document.getElementById("gs-winner-title").textContent =
      sA > sB
        ? `🏆 ${state.teams.A.name} remporte l'épreuve !`
        : sB > sA
          ? `🏆 ${state.teams.B.name} remporte l'épreuve !`
          : "🤝 Égalité parfaite sur cette épreuve !";

    document.getElementById("gs-name-a").textContent = state.teams.A.name;
    document.getElementById("gs-name-b").textContent = state.teams.B.name;
    document.getElementById("gs-score-a").textContent = `${sA} pts`;
    document.getElementById("gs-score-b").textContent = `${sB} pts`;
    document.getElementById("gs-th-a").textContent = state.teams.A.name;
    document.getElementById("gs-th-b").textContent = state.teams.B.name;

    document.getElementById("gs-rounds-body").innerHTML = g.roundHistory
      .map(
        (r) => `
        <tr>
          <td>#${r.roundNumber}</td>
          <td>${escapeHtml(r.headline)}</td>
          <td><strong>${r.deltaA > 0 ? "+" : ""}${r.deltaA}</strong></td>
          <td><strong>${r.deltaB > 0 ? "+" : ""}${r.deltaB}</strong></td>
        </tr>`
      )
      .join("");

    const rA = document.getElementById("gs-ready-a");
    const rB = document.getElementById("gs-ready-b");
    rA.textContent = `${state.teams.A.name} : ${state.ready.A ? "✅ Prête" : "En attente..."}`;
    rB.textContent = `${state.teams.B.name} : ${state.ready.B ? "✅ Prête" : "En attente..."}`;
    rA.classList.toggle("is-ready", state.ready.A);
    rB.classList.toggle("is-ready", state.ready.B);

    const myReady = state.ready[state.viewerTeam];
    const btnCont = document.getElementById("btn-gs-continue");
    const allDone = state.completedGames.length >= state.catalog.length;
    btnCont.textContent = myReady
      ? "⏳ Prêts ! (En attente de l'adversaire...)"
      : allDone
        ? "🏆 Voir le Podium Final →"
        : state.tournamentMode
          ? "Épreuve suivante →"
          : "Retour au menu →";
    btnCont.className = myReady ? "btn btn-success btn-lg" : "btn btn-primary btn-lg";
  }

  // ===== Rendu Podium Final =====
  function renderPodium(state) {
    showOnlyView("view-podium");
    const sA = state.scores.A;
    const sB = state.scores.B;

    document.getElementById("podium-winner").textContent =
      sA > sB
        ? `Victoire de ${state.teams.A.name} !`
        : sB > sA
          ? `Victoire de ${state.teams.B.name} !`
          : "Égalité parfaite au classement général !";

    document.getElementById("podium-name-a").textContent = state.teams.A.name;
    document.getElementById("podium-name-b").textContent = state.teams.B.name;
    document.getElementById("podium-score-a").textContent = `${sA} pts`;
    document.getElementById("podium-score-b").textContent = `${sB} pts`;
    document.getElementById("podium-th-a").textContent = state.teams.A.name;
    document.getElementById("podium-th-b").textContent = state.teams.B.name;

    const doneMap = new Map(state.completedGames.map((g) => [g.gameId, g]));
    document.getElementById("podium-table-body").innerHTML = state.catalog
      .map((spec) => {
        const g = doneMap.get(spec.id);
        if (!g) {
          return `<tr><td>${spec.icon} ${escapeHtml(spec.title)}</td><td>—</td><td>—</td><td class="muted">Non joué</td></tr>`;
        }
        const winText =
          g.winner === "A"
            ? state.teams.A.name
            : g.winner === "B"
              ? state.teams.B.name
              : "Égalité";
        return `
          <tr>
            <td>${spec.icon} ${escapeHtml(spec.title)}</td>
            <td><strong>${g.scoreA}</strong></td>
            <td><strong>${g.scoreB}</strong></td>
            <td>${escapeHtml(winText)}</td>
          </tr>`;
      })
      .join("");
  }

  // ===== Routeur d'état principal =====
  function applyState(state) {
    const prevPhase = currentState ? currentState.phase : null;
    currentState = state;
    renderHeader(state);

    if (prevPhase === "PLAYING" && state.phase !== "PLAYING") {
      window.GamesUI.reset();
      lastTimerRoundKey = null;
    }

    if (state.phase === "LOBBY") renderLobby(state);
    else if (state.phase === "RULES") renderRules(state);
    else if (state.phase === "COUNTDOWN") renderCountdown(state);
    else if (state.phase === "PLAYING") renderPlaying(state);
    else if (state.phase === "ROUND_RESULT") renderRoundResult(state);
    else if (state.phase === "GAME_SUMMARY") renderGameSummary(state);
    else if (state.phase === "FINAL_PODIUM") renderPodium(state);

    // Synchronise l'historique du chat au premier chargement
    const chatBox = document.getElementById("chat-messages");
    if (chatBox && chatBox.childElementCount === 0 && Array.isArray(state.chatHistory) && state.chatHistory.length > 0) {
      state.chatHistory.forEach(appendChatMessage);
    }
  }

  // ===== Boucle d'animation (timers synchronisés & ticks de jeu) =====
  function animationLoop() {
    if (currentState) {
      const now = getServerNow();

      if (currentState.phase === "COUNTDOWN" && currentState.countdownEndsAt) {
        const rem = Math.max(0, currentState.countdownEndsAt - now);
        const sec = Math.ceil(rem / 1000);
        const display = sec <= 0 ? "GO !" : String(sec);
        const el = document.getElementById("countdown-number");
        if (el) el.textContent = display;
        if (display !== lastCountdownBeep) {
          lastCountdownBeep = display;
          playSound(display === "GO !" ? "go" : "beep");
        }
      } else {
        lastCountdownBeep = null;
      }

      if (currentState.phase === "PLAYING" && currentState.game && currentState.game.round) {
        const r = currentState.game.round;
        const remMs = Math.max(0, r.endsAt - now);
        const tText = document.getElementById("arena-timer-text");
        const tBar = document.getElementById("arena-timer-bar");
        if (tText) {
          if (currentState.game.gameId === "chrono") {
            tText.textContent = "SYNCHRO";
          } else {
            tText.textContent = `${(remMs / 1000).toFixed(1)} s`;
          }
        }
        if (tBar) {
          const pct = Math.max(0, Math.min(100, (remMs / roundTimerTotalMs) * 100));
          tBar.style.width = `${pct}%`;
          tBar.classList.toggle("urgent", remMs < 8000);
        }

        window.GamesUI.tick(currentState, {
          socket,
          getServerNow,
          playSound,
          showToast
        });
      }

      if (currentState.phase === "ROUND_RESULT" && currentState.game && currentState.game.nextRoundAt) {
        const rem = Math.max(0, Math.ceil((currentState.game.nextRoundAt - now) / 1000));
        const el = document.getElementById("rr-countdown");
        if (el) el.textContent = String(rem);
      }
    }
    requestAnimationFrame(animationLoop);
  }

  // ===== Chat =====
  function appendChatMessage(entry) {
    const box = document.getElementById("chat-messages");
    if (!box) return;
    const div = document.createElement("div");
    div.className = "chat-msg " + (entry.teamId === "A" ? "team-a" : "team-b");
    div.innerHTML = `<strong>${escapeHtml(entry.teamName)} :</strong> ${escapeHtml(entry.text)}`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  // ===== Événements Socket.IO =====
  socket.on("connect", () => {
    syncClock();
    const savedCode = sessionStorage.getItem("duel_room_code");
    const savedTeam = sessionStorage.getItem("duel_team_id");
    if (savedCode) {
      socket.emit("room:join", { roomCode: savedCode, playerId, preferredTeam: savedTeam }, (res) => {
        if (res && res.ok) {
          sessionStorage.setItem("duel_team_id", res.teamId);
        } else {
          sessionStorage.removeItem("duel_room_code");
          sessionStorage.removeItem("duel_team_id");
        }
      });
    }
  });

  socket.on("room:state", (state) => {
    sessionStorage.setItem("duel_room_code", state.code);
    sessionStorage.setItem("duel_team_id", state.viewerTeam);
    applyState(state);
  });

  socket.on("chat:message", (entry) => {
    appendChatMessage(entry);
    if (!chatOpen) {
      unreadChat++;
      const badge = document.getElementById("chat-unread");
      if (badge) {
        badge.textContent = String(unreadChat);
        badge.classList.remove("hidden");
      }
    }
  });

  setInterval(syncClock, 30000);

  // ===== Liaison des boutons UI =====
  function copyInviteLink() {
    if (!currentState) return;
    const url = `${window.location.origin}/?room=${currentState.code}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => showToast("Lien d'invitation copié !"));
    } else {
      showToast(`Code de salle : ${currentState.code}`);
    }
  }

  document.getElementById("btn-create-room").addEventListener("click", () => {
    const teamName = document.getElementById("input-create-name").value.trim();
    socket.emit("room:create", { playerId, teamName }, (res) => {
      if (!res || !res.ok) {
        showToast((res && res.error) || "Impossible de créer la salle.");
        return;
      }
      const newUrl = `${window.location.pathname}?room=${res.code}`;
      window.history.replaceState({}, "", newUrl);
      showToast(`Salle ${res.code} créée ! Partagez le lien à l'autre équipe.`);
    });
  });

  document.getElementById("btn-join-room").addEventListener("click", () => {
    const roomCode = document.getElementById("input-join-code").value.trim().toUpperCase();
    if (roomCode.length !== 4) {
      showToast("Entrez un code de salle de 4 caractères.");
      return;
    }
    socket.emit("room:join", { roomCode, playerId }, (res) => {
      if (!res || !res.ok) {
        showToast((res && res.error) || "Salle introuvable.");
        return;
      }
      const newUrl = `${window.location.pathname}?room=${res.code}`;
      window.history.replaceState({}, "", newUrl);
      showToast(`Connecté à la salle ${res.code} !`);
    });
  });

  document.getElementById("btn-copy-code").addEventListener("click", copyInviteLink);
  document.getElementById("btn-copy-link").addEventListener("click", copyInviteLink);

  document.getElementById("btn-sound").addEventListener("click", (e) => {
    soundEnabled = !soundEnabled;
    e.currentTarget.textContent = soundEnabled ? "🔊" : "🔇";
  });

  document.getElementById("btn-join-a").addEventListener("click", () => {
    socket.emit("room:switch_team", { teamId: "A" }, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  });
  document.getElementById("btn-join-b").addEventListener("click", () => {
    socket.emit("room:switch_team", { teamId: "B" }, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  });

  document.getElementById("btn-save-name-a").addEventListener("click", () => {
    socket.emit("room:rename_team", { name: document.getElementById("lobby-name-input-a").value });
    showToast("Nom d'équipe mis à jour !");
  });
  document.getElementById("btn-save-name-b").addEventListener("click", () => {
    socket.emit("room:rename_team", { name: document.getElementById("lobby-name-input-b").value });
    showToast("Nom d'équipe mis à jour !");
  });

  document.getElementById("btn-start-tournament").addEventListener("click", () => {
    socket.emit("room:select_game", { tournamentMode: true }, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  });

  document.getElementById("btn-lobby-podium").addEventListener("click", () => {
    if (currentState) renderPodium(currentState);
  });

  document.getElementById("btn-lobby-reset").addEventListener("click", () => {
    socket.emit("room:reset");
    showToast("Scores réinitialisés !");
  });

  document.getElementById("btn-rules-back").addEventListener("click", () => {
    socket.emit("room:back_lobby");
  });

  document.getElementById("btn-rules-ready").addEventListener("click", () => {
    socket.emit("room:ready");
  });

  document.getElementById("btn-gs-lobby").addEventListener("click", () => {
    socket.emit("room:back_lobby");
  });

  document.getElementById("btn-gs-continue").addEventListener("click", () => {
    socket.emit("room:ready");
  });

  document.getElementById("btn-podium-rematch").addEventListener("click", () => {
    socket.emit("room:reset");
    showToast("Nouveau tournoi prêt !");
  });

  // Chat UI
  const chatPanel = document.getElementById("chat-panel");
  document.getElementById("btn-chat-toggle").addEventListener("click", () => {
    chatOpen = !chatOpen;
    chatPanel.classList.toggle("hidden", !chatOpen);
    if (chatOpen) {
      unreadChat = 0;
      document.getElementById("chat-unread").classList.add("hidden");
    }
  });
  document.getElementById("btn-chat-close").addEventListener("click", () => {
    chatOpen = false;
    chatPanel.classList.add("hidden");
  });
  document.querySelectorAll(".emoji-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      socket.emit("chat:send", { message: btn.dataset.emoji });
    });
  });
  document.getElementById("chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("chat-input");
    const msg = input.value.trim();
    if (!msg) return;
    socket.emit("chat:send", { message: msg });
    input.value = "";
  });

  // Auto-remplissage du code de salle depuis l'URL (?room=XXXX)
  const params = new URLSearchParams(window.location.search);
  const urlRoom = (params.get("room") || "").trim().toUpperCase();
  if (urlRoom.length === 4) {
    document.getElementById("input-join-code").value = urlRoom;
  }

  requestAnimationFrame(animationLoop);
})();
