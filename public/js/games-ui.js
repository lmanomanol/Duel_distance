(function () {
  "use strict";

  const stateCache = {
    roundKey: null,
    lastWrongFlashTs: 0,
    lastPulseTs: 0,
    mathTokens: [],
    chronoLocalStartPerf: 0,
    chronoGreenShown: false,
    chronoGreenPerf: 0,
    chronoLocalStopped: false,
    chronoStoppedLabel: ""
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Évaluateur local sécurisé (miroir du serveur) pour prévisualisation instantanée dans Compte Cible
  function safePreviewEval(exprStr) {
    const cleaned = String(exprStr || "")
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−/g, "-")
      .replace(/\s+/g, "");
    if (!cleaned || /[^0-9+\-*\/()]/.test(cleaned)) return null;

    const tokens = [];
    let i = 0;
    while (i < cleaned.length) {
      const ch = cleaned[i];
      if (ch >= "0" && ch <= "9") {
        let num = "";
        while (i < cleaned.length && cleaned[i] >= "0" && cleaned[i] <= "9") {
          num += cleaned[i++];
        }
        tokens.push({ type: "NUM", value: parseInt(num, 10) });
      } else {
        tokens.push({ type: "OP", value: ch });
        i++;
      }
    }

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];

    function parseExpr() {
      let left = parseTerm();
      while (peek() && peek().type === "OP" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parseFactor();
      while (peek() && peek().type === "OP" && (peek().value === "*" || peek().value === "/")) {
        const op = consume().value;
        const right = parseFactor();
        if (op === "*") left *= right;
        else {
          if (Math.abs(right) < 1e-12) throw new Error("div0");
          left /= right;
        }
      }
      return left;
    }

    function parseFactor() {
      const t = peek();
      if (!t) throw new Error("eof");
      if (t.type === "OP" && t.value === "(") {
        consume();
        const v = parseExpr();
        if (!peek() || peek().value !== ")") throw new Error("paren");
        consume();
        return v;
      }
      if (t.type === "NUM") {
        consume();
        return t.value;
      }
      throw new Error("syntax");
    }

    try {
      const val = parseExpr();
      if (pos !== tokens.length || !Number.isFinite(val)) return null;
      return Math.abs(val - Math.round(val)) < 1e-9 ? Math.round(val) : Number(val.toFixed(2));
    } catch (_e) {
      return null;
    }
  }

  function reset() {
    stateCache.roundKey = null;
    stateCache.lastWrongFlashTs = 0;
    stateCache.lastPulseTs = 0;
    stateCache.mathTokens = [];
    stateCache.chronoLocalStartPerf = 0;
    stateCache.chronoGreenShown = false;
    stateCache.chronoGreenPerf = 0;
    stateCache.chronoLocalStopped = false;
    stateCache.chronoStoppedLabel = "";
  }

  function buildRoundKey(state) {
    const g = state.game;
    const r = g.round || {};
    if (g.gameId === "memory") return `memory_${g.roundIndex}_${r.subPhase}`;
    if (g.gameId === "chrono") return `chrono_${g.roundIndex}_${r.mode}`;
    return `${g.gameId}_${g.roundIndex}`;
  }

  function mountOrUpdate(state, helpers) {
    const g = state.game;
    if (!g || !g.round) return;
    const key = buildRoundKey(state);
    const arena = document.getElementById("game-arena");
    const isNewMount = key !== stateCache.roundKey;

    if (isNewMount) {
      stateCache.roundKey = key;
      stateCache.mathTokens = [];
      stateCache.chronoGreenShown = false;
      stateCache.chronoGreenPerf = 0;
      stateCache.chronoLocalStopped = false;
      stateCache.chronoStoppedLabel = "";

      if (g.gameId === "word") mountWord(arena, state, helpers);
      else if (g.gameId === "memory") mountMemory(arena, state, helpers);
      else if (g.gameId === "estimate") mountEstimate(arena, state, helpers);
      else if (g.gameId === "math") mountMath(arena, state, helpers);
      else if (g.gameId === "chrono") mountChrono(arena, state, helpers);
    }

    // Met toujours à jour les éléments dynamiques sans écraser les champs de saisie
    if (g.gameId === "word") updateWord(state, helpers);
    else if (g.gameId === "memory") updateMemory(state, helpers);
    else if (g.gameId === "estimate") updateEstimate(state);
    else if (g.gameId === "math") updateMath(state);
    else if (g.gameId === "chrono") updateChrono(state);
  }

  // =====================================================================
  // JEU 1 : MOT MYSTÈRE
  // =====================================================================
  function mountWord(arena, state, helpers) {
    const r = state.game.round;
    arena.innerHTML = `
      <div id="word-last-chance" class="last-chance-banner hidden"></div>
      <div class="word-meta-row">
        <span class="round-badge">Catégorie : <strong id="word-cat">${escapeHtml(r.category)}</strong> (${r.wordLength} lettres)</span>
        <span id="word-tier-badge" class="tier-badge">Palier actuel : ${r.tierPoints} pts (+20 rapidité)</span>
      </div>
      <div id="word-slots" class="word-slots"></div>
      <div id="word-clues" class="clues-list"></div>
      <form id="word-form" class="word-form">
        <input id="word-input" type="text" maxlength="40" placeholder="Tapez votre proposition ici..." autocomplete="off" />
        <button id="word-submit-btn" type="submit" class="btn btn-primary">Valider</button>
      </form>
      <div id="word-feedback" class="word-feedback"></div>
      <div id="word-guesses" class="word-guesses"></div>
    `;

    const form = document.getElementById("word-form");
    const input = document.getElementById("word-input");
    input.focus();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      helpers.socket.emit("game:word_guess", { guess: val }, (res) => {
        const fb = document.getElementById("word-feedback");
        if (!res || !res.ok) {
          if (fb) {
            fb.style.color = "#fde68a";
            fb.textContent = (res && res.error) || "Erreur.";
          }
          return;
        }
        input.value = "";
        if (res.correct) {
          helpers.playSound("success");
          if (fb) {
            fb.style.color = "#86efac";
            fb.textContent = "✅ Bravo ! Mot trouvé !";
          }
        } else {
          helpers.playSound("wrong");
          if (fb) {
            fb.style.color = "#fca5a5";
            fb.textContent = "❌ Mauvaise proposition — délai anti-spam de 2 s...";
          }
        }
      });
    });
  }

  function updateWord(state, helpers) {
    const r = state.game.round;
    const tierEl = document.getElementById("word-tier-badge");
    if (tierEl) {
      tierEl.textContent = r.lastChanceActive
        ? "⚡ Dernière chance en cours !"
        : `Palier actuel : ${r.tierPoints} pts (+20 rapidité)`;
    }

    const lcEl = document.getElementById("word-last-chance");
    if (lcEl) {
      if (r.lastChanceActive && !r.myFound) {
        lcEl.classList.remove("hidden");
        lcEl.textContent = "🚨 L'équipe adverse a trouvé le mot ! Vous avez 8 secondes pour sauver 50 % des points !";
      } else if (r.myFound && !r.opponentFound) {
        lcEl.classList.remove("hidden");
        lcEl.style.borderColor = "#22c55e";
        lcEl.style.background = "rgba(34,197,94,0.16)";
        lcEl.style.color = "#86efac";
        lcEl.textContent = "✅ Mot trouvé ! L'adversaire tente sa dernière chance...";
      } else {
        lcEl.classList.add("hidden");
      }
    }

    const slotsEl = document.getElementById("word-slots");
    if (slotsEl) {
      slotsEl.innerHTML = r.maskedLetters
        .map((ch) => `<div class="letter-slot ${ch !== "_" ? "revealed" : ""}">${ch === "_" ? "" : escapeHtml(ch)}</div>`)
        .join("");
    }

    const cluesEl = document.getElementById("word-clues");
    if (cluesEl) {
      const unlockTimes = ["0 s", "15 s", "30 s"];
      let html = "";
      for (let i = 0; i < 3; i++) {
        if (r.clues[i]) {
          html += `<div class="clue-item"><strong>Indice ${i + 1} :</strong>${escapeHtml(r.clues[i])}</div>`;
        } else {
          html += `<div class="clue-item clue-locked"><strong>Indice ${i + 1} :</strong>Débloqué à ${unlockTimes[i]}...</div>`;
        }
      }
      cluesEl.innerHTML = html;
    }

    const input = document.getElementById("word-input");
    const btn = document.getElementById("word-submit-btn");
    if (input && btn && r.myFound) {
      input.disabled = true;
      btn.disabled = true;
    }

    const guessesEl = document.getElementById("word-guesses");
    if (guessesEl) {
      guessesEl.innerHTML = r.myGuesses
        .map((g) => `<span class="guess-chip">✕ ${escapeHtml(g)}</span>`)
        .join("");
    }

    const oppPill = document.getElementById("arena-opponent-pill");
    if (oppPill) {
      if (r.opponentFound) {
        oppPill.className = "opponent-pill alert";
        oppPill.textContent = "🚨 Adversaire : MOT TROUVÉ !";
      } else if (r.opponentPulseTs && r.opponentPulseTs !== stateCache.lastPulseTs) {
        stateCache.lastPulseTs = r.opponentPulseTs;
        oppPill.className = "opponent-pill";
        oppPill.textContent = "⚡ L'adversaire vient de tester un mot...";
      } else if (!r.opponentPulseTs) {
        oppPill.className = "opponent-pill";
        oppPill.textContent = "Adversaire en réflexion...";
      }
    }
  }

  // =====================================================================
  // JEU 2 : MÉMO-GRILLE
  // =====================================================================
  function mountMemory(arena, state, helpers) {
    const r = state.game.round;
    const isMemorize = r.subPhase === "MEMORIZE";

    let cellsHtml = "";
    for (let i = 0; i < 25; i++) {
      const lit = isMemorize && Array.isArray(r.pattern) && r.pattern.includes(i);
      cellsHtml += `<button class="memory-cell ${lit ? "lit" : ""}" data-cell="${i}" ${isMemorize ? "disabled" : ""}></button>`;
    }

    arena.innerHTML = `
      <div class="memory-status-row">
        <div class="prog-box">
          <div class="prog-label">
            <span>Votre équipe</span>
            <span id="mem-my-count">0 / ${r.targetCount}</span>
          </div>
          <div class="prog-track"><div id="mem-my-bar" class="prog-fill prog-fill-me" style="width:0%"></div></div>
        </div>
        <div class="prog-box">
          <div class="prog-label">
            <span>Équipe adverse</span>
            <span id="mem-opp-count">0 / ${r.targetCount}</span>
          </div>
          <div class="prog-track"><div id="mem-opp-bar" class="prog-fill prog-fill-opp" style="width:0%"></div></div>
        </div>
      </div>
      <div id="memory-banner" class="memory-banner">
        ${isMemorize ? `👀 MÉMORISEZ CES ${r.targetCount} CASES !` : `👆 CLIQUEZ SUR LES ${r.targetCount} CASES LE PLUS VITE POSSIBLE !`}
      </div>
      <div id="memory-grid" class="memory-grid">${cellsHtml}</div>
      <div id="memory-errors" class="muted" style="text-align:center;margin-top:12px;"></div>
    `;

    if (!isMemorize) {
      document.querySelectorAll(".memory-cell").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = parseInt(btn.dataset.cell, 10);
          helpers.socket.emit("game:memory_click", { cellIndex: idx });
        });
      });
    }
  }

  function updateMemory(state, helpers) {
    const r = state.game.round;
    const myPct = Math.round((r.myFound.length / r.targetCount) * 100);
    const oppPct = Math.round((r.opponentFoundCount / r.targetCount) * 100);

    const myCount = document.getElementById("mem-my-count");
    const oppCount = document.getElementById("mem-opp-count");
    const myBar = document.getElementById("mem-my-bar");
    const oppBar = document.getElementById("mem-opp-bar");
    if (myCount) myCount.textContent = `${r.myFound.length} / ${r.targetCount}`;
    if (oppCount) oppCount.textContent = `${r.opponentFoundCount} / ${r.targetCount}`;
    if (myBar) myBar.style.width = `${myPct}%`;
    if (oppBar) oppBar.style.width = `${oppPct}%`;

    const oppPill = document.getElementById("arena-opponent-pill");
    if (oppPill) {
      if (r.opponentFinished) {
        oppPill.className = "opponent-pill alert";
        oppPill.textContent = "🚨 Adversaire : GRILLE COMPLÉTÉE !";
      } else {
        oppPill.className = "opponent-pill";
        oppPill.textContent = `Adversaire : ${r.opponentFoundCount}/${r.targetCount} cases`;
      }
    }

    if (r.subPhase !== "RECALL") return;

    const errEl = document.getElementById("memory-errors");
    if (errEl) {
      errEl.textContent = r.myFinished
        ? "✅ Grille complétée ! En attente de l'adversaire..."
        : `Erreurs : ${r.myErrors} (-${r.myErrors * 10} pts)`;
    }

    const foundSet = new Set(r.myFound);
    document.querySelectorAll(".memory-cell").forEach((btn) => {
      const idx = parseInt(btn.dataset.cell, 10);
      if (foundSet.has(idx)) {
        btn.classList.add("found");
        btn.disabled = true;
      } else if (r.myFinished) {
        btn.disabled = true;
      }
    });

    if (r.myWrongFlash && r.myWrongFlash.ts !== stateCache.lastWrongFlashTs) {
      stateCache.lastWrongFlashTs = r.myWrongFlash.ts;
      helpers.playSound("wrong");
      const wrongBtn = document.querySelector(`.memory-cell[data-cell="${r.myWrongFlash.cell}"]`);
      if (wrongBtn) {
        wrongBtn.classList.add("wrong");
        setTimeout(() => wrongBtn.classList.remove("wrong"), 380);
      }
    }
  }

  // =====================================================================
  // JEU 3 : JUSTE ÉCART (ESTIMATION)
  // =====================================================================
  function mountEstimate(arena, state, helpers) {
    const r = state.game.round;
    arena.innerHTML = `
      <div class="estimate-question">${escapeHtml(r.question)}</div>
      <form id="estimate-form" class="estimate-input-group">
        <input id="estimate-input" type="text" inputmode="decimal" placeholder="Votre estimation..." autocomplete="off" />
        <span class="unit-pill">${escapeHtml(r.unit)}</span>
        <button id="estimate-btn" type="submit" class="btn btn-primary">Verrouiller 🔒</button>
      </form>
      <div id="estimate-error" class="word-feedback" style="text-align:center;color:#fca5a5;"></div>
      <div id="estimate-locked-box" class="estimate-locked-box hidden"></div>
    `;

    const input = document.getElementById("estimate-input");
    input.focus();

    document.getElementById("estimate-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = input.value.trim();
      helpers.socket.emit("game:estimate_submit", { value: raw }, (res) => {
        const err = document.getElementById("estimate-error");
        if (!res || !res.ok) {
          if (err) err.textContent = (res && res.error) || "Valeur invalide.";
          return;
        }
        helpers.playSound("success");
        if (err) err.textContent = "";
      });
    });
  }

  function updateEstimate(state) {
    const r = state.game.round;
    const form = document.getElementById("estimate-form");
    const lockedBox = document.getElementById("estimate-locked-box");
    if (r.myLocked && form && lockedBox) {
      form.classList.add("hidden");
      lockedBox.classList.remove("hidden");
      lockedBox.innerHTML = `
        <strong>🔒 Réponse verrouillée : ${Number(r.myValue).toLocaleString("fr-FR")} ${escapeHtml(r.unit)}</strong>
        <div class="muted" style="margin-top:6px;">En attente du verrouillage de l'équipe adverse...</div>
      `;
    }

    const oppPill = document.getElementById("arena-opponent-pill");
    if (oppPill) {
      if (r.opponentLocked) {
        oppPill.className = "opponent-pill alert";
        oppPill.textContent = "🔒 Adversaire : réponse verrouillée !";
      } else {
        oppPill.className = "opponent-pill";
        oppPill.textContent = "Adversaire en train d'estimer...";
      }
    }
  }

  // =====================================================================
  // JEU 4 : COMPTE CIBLE (MATH)
  // =====================================================================
  function renderMathBuilder() {
    const exprStr = stateCache.mathTokens.map((t) => t.display).join(" ");
    const exprEl = document.getElementById("math-expr-text");
    const previewEl = document.getElementById("math-preview-val");

    if (exprEl) {
      exprEl.textContent = exprStr || "Cliquez sur les tuiles et opérateurs...";
    }

    const usedIndices = new Set(
      stateCache.mathTokens.filter((t) => t.type === "TILE").map((t) => t.tileIdx)
    );
    document.querySelectorAll(".math-tile").forEach((btn) => {
      const idx = parseInt(btn.dataset.tileIdx, 10);
      const isUsed = usedIndices.has(idx);
      btn.classList.toggle("used", isUsed);
      btn.disabled = isUsed;
    });

    const val = safePreviewEval(exprStr);
    if (previewEl) {
      previewEl.textContent = val !== null ? `= ${val}` : "";
    }
  }

  function mountMath(arena, state, helpers) {
    const r = state.game.round;
    const tilesHtml = r.tiles
      .map((n, idx) => `<button type="button" class="math-tile" data-tile-idx="${idx}" data-val="${n}">${n}</button>`)
      .join("");

    arena.innerHTML = `
      <div id="math-sprint-banner" class="last-chance-banner hidden"></div>
      <div class="math-target-box">
        <div class="math-target-label">Nombre cible à atteindre</div>
        <div class="math-target-num">${r.target}</div>
      </div>

      <div class="math-tiles">${tilesHtml}</div>

      <div class="math-ops">
        <button type="button" class="math-op-btn" data-op="+">+</button>
        <button type="button" class="math-op-btn" data-op="-">−</button>
        <button type="button" class="math-op-btn" data-op="×">×</button>
        <button type="button" class="math-op-btn" data-op="÷">÷</button>
        <button type="button" class="math-op-btn" data-op="(">(</button>
        <button type="button" class="math-op-btn" data-op=")">)</button>
        <button type="button" class="math-op-btn" id="math-backspace">⌫</button>
        <button type="button" class="math-op-btn" id="math-clear">C</button>
      </div>

      <div class="math-display">
        <span id="math-expr-text" class="math-expr-text">Cliquez sur les tuiles et opérateurs...</span>
        <span id="math-preview-val" class="math-preview-val"></span>
      </div>

      <div style="text-align:center;">
        <button id="math-submit-btn" type="button" class="btn btn-primary btn-lg">Valider ce calcul</button>
      </div>
      <div id="math-feedback" class="word-feedback" style="text-align:center;"></div>
      <div id="math-submitted-bar" class="math-submitted-bar hidden"></div>
    `;

    document.querySelectorAll(".math-tile").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.dataset.tileIdx, 10);
        const val = btn.dataset.val;
        // Évite deux tuiles collées sans opérateur
        const last = stateCache.mathTokens[stateCache.mathTokens.length - 1];
        if (last && (last.type === "TILE" || last.display === ")")) return;
        stateCache.mathTokens.push({ type: "TILE", tileIdx: idx, display: val });
        renderMathBuilder();
      });
    });

    document.querySelectorAll(".math-op-btn[data-op]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const op = btn.dataset.op;
        stateCache.mathTokens.push({ type: "OP", display: op });
        renderMathBuilder();
      });
    });

    document.getElementById("math-backspace").addEventListener("click", () => {
      stateCache.mathTokens.pop();
      renderMathBuilder();
    });

    document.getElementById("math-clear").addEventListener("click", () => {
      stateCache.mathTokens = [];
      renderMathBuilder();
    });

    document.getElementById("math-submit-btn").addEventListener("click", () => {
      const expr = stateCache.mathTokens.map((t) => t.display).join(" ");
      helpers.socket.emit("game:math_submit", { expression: expr }, (res) => {
        const fb = document.getElementById("math-feedback");
        if (!res || !res.ok) {
          helpers.playSound("wrong");
          if (fb) {
            fb.style.color = "#fca5a5";
            fb.textContent = (res && res.error) || "Calcul invalide.";
          }
          return;
        }
        helpers.playSound("success");
        if (fb) {
          fb.style.color = "#86efac";
          fb.textContent = res.exact
            ? "🎯 COMPTE EXACT VALIDÉ !"
            : `✅ Proposition enregistrée (= ${res.value}, écart ${Number(res.diff.toFixed(2))}). Vous pouvez encore l'améliorer !`;
        }
      });
    });
  }

  function updateMath(state) {
    const r = state.game.round;
    const sprintEl = document.getElementById("math-sprint-banner");
    if (sprintEl) {
      if (r.finalSprintActive && !r.myExact) {
        sprintEl.classList.remove("hidden");
        sprintEl.textContent = "🚨 L'équipe adverse a trouvé le COMPTE EXACT ! 10 secondes restantes !";
      } else {
        sprintEl.classList.add("hidden");
      }
    }

    const subBar = document.getElementById("math-submitted-bar");
    if (subBar && r.myValue !== null) {
      subBar.classList.remove("hidden");
      subBar.textContent = r.myExact
        ? `🏆 Votre compte exact validé : ${r.myExpression} = ${r.myValue}`
        : `Meilleure proposition enregistrée : ${r.myExpression} = ${r.myValue}`;
    }

    if (r.myExact) {
      const btn = document.getElementById("math-submit-btn");
      if (btn) btn.disabled = true;
    }

    const oppPill = document.getElementById("arena-opponent-pill");
    if (oppPill) {
      if (r.opponentExact) {
        oppPill.className = "opponent-pill alert";
        oppPill.textContent = "🚨 Adversaire : COMPTE EXACT !";
      } else if (r.opponentSubmitted) {
        oppPill.className = "opponent-pill";
        oppPill.textContent = "⚡ Adversaire : une approche validée";
      } else {
        oppPill.className = "opponent-pill";
        oppPill.textContent = "Adversaire en plein calcul...";
      }
    }
  }

  // =====================================================================
  // JEU 5 : CHRONO-CIBLE & RÉFLEXE SYNCHRO
  // =====================================================================
  function mountChrono(arena, state, helpers) {
    const r = state.game.round;

    if (r.mode === "blind_clock") {
      const elapsedAlready = Math.max(0, helpers.getServerNow() - r.startedAt);
      stateCache.chronoLocalStartPerf = performance.now() - elapsedAlready;

      arena.innerHTML = `
        <div class="chrono-wrap">
          <div class="hero-badge">HORLOGE AVEUGLE</div>
          <div>Arrêtez le chrono le plus près possible de :</div>
          <div class="chrono-target">${(r.targetMs / 1000).toFixed(2)} secondes</div>
          <div id="chrono-display" class="chrono-display">0.00 s</div>
          <button id="chrono-stop-btn" class="btn btn-primary btn-mega">STOP !</button>
          <div id="chrono-note" class="muted" style="margin-top:14px;">Le chrono disparaît après 2,00 s.</div>
        </div>
      `;

      const stopBtn = document.getElementById("chrono-stop-btn");
      stopBtn.addEventListener("pointerdown", () => {
        if (stateCache.chronoLocalStopped) return;
        stateCache.chronoLocalStopped = true;
        const elapsedMs = Math.round(performance.now() - stateCache.chronoLocalStartPerf);
        stateCache.chronoStoppedLabel = `${(elapsedMs / 1000).toFixed(2)} s (verrouillé)`;
        stopBtn.disabled = true;
        stopBtn.textContent = "ARRÊTÉ ✔";
        const disp = document.getElementById("chrono-display");
        if (disp) {
          disp.classList.remove("masked");
          disp.textContent = "🔒 Verrouillé";
        }
        helpers.playSound("success");
        helpers.socket.emit("game:chrono_stop", { elapsedMs });
      });
    } else {
      arena.innerHTML = `
        <div class="chrono-wrap">
          <div class="hero-badge">FEU VERT — RÉFLEXE PUR</div>
          <button id="reaction-pad" class="reaction-pad wait">
            <span id="reaction-main-text">ATTENDEZ LE VERT...</span>
            <small id="reaction-sub-text">Ne cliquez surtout pas tant que c'est rouge ! (Faux départ = -20 pts)</small>
          </button>
        </div>
      `;

      const pad = document.getElementById("reaction-pad");
      pad.addEventListener("pointerdown", () => {
        if (stateCache.chronoLocalStopped) return;
        stateCache.chronoLocalStopped = true;

        if (!stateCache.chronoGreenShown) {
          pad.className = "reaction-pad done";
          document.getElementById("reaction-main-text").textContent = "❌ FAUX DÉPART !";
          document.getElementById("reaction-sub-text").textContent = "Vous avez cliqué avant le vert (-20 pts).";
          helpers.playSound("wrong");
          helpers.socket.emit("game:chrono_stop", { falseStart: true });
        } else {
          const reactionMs = Math.max(1, Math.round(performance.now() - stateCache.chronoGreenPerf));
          pad.className = "reaction-pad done";
          document.getElementById("reaction-main-text").textContent = `⚡ ${reactionMs} ms !`;
          document.getElementById("reaction-sub-text").textContent = "Temps enregistré, en attente de l'adversaire...";
          helpers.playSound("success");
          helpers.socket.emit("game:chrono_stop", { falseStart: false, reactionMs });
        }
      });
    }
  }

  function updateChrono(state) {
    const r = state.game.round;
    const oppPill = document.getElementById("arena-opponent-pill");
    if (oppPill) {
      if (r.opponentFalseStart) {
        oppPill.className = "opponent-pill alert";
        oppPill.textContent = "💥 Adversaire : FAUX DÉPART !";
      } else if (r.opponentStopped) {
        oppPill.className = "opponent-pill alert";
        oppPill.textContent = "⚡ Adversaire : a cliqué !";
      } else {
        oppPill.className = "opponent-pill";
        oppPill.textContent = "Adversaire prêt à cliquer...";
      }
    }

    if (r.myStopped && !stateCache.chronoLocalStopped) {
      stateCache.chronoLocalStopped = true;
      const stopBtn = document.getElementById("chrono-stop-btn");
      if (stopBtn) {
        stopBtn.disabled = true;
        stopBtn.textContent = "ARRÊTÉ ✔";
      }
      const pad = document.getElementById("reaction-pad");
      if (pad) {
        pad.className = "reaction-pad done";
        const mainText = document.getElementById("reaction-main-text");
        if (mainText) mainText.textContent = r.myFalseStart ? "❌ FAUX DÉPART !" : "✅ Clic enregistré";
      }
    }
  }

  // Boucle temps réel (60fps) pour les animations locales de chrono & cooldown
  function tick(state, helpers) {
    if (!state || state.phase !== "PLAYING" || !state.game || !state.game.round) return;
    const g = state.game;
    const r = g.round;

    if (g.gameId === "word" && !r.myFound) {
      const now = helpers.getServerNow();
      const btn = document.getElementById("word-submit-btn");
      if (btn) {
        if (r.myCooldownUntil && now < r.myCooldownUntil) {
          const left = ((r.myCooldownUntil - now) / 1000).toFixed(1);
          btn.disabled = true;
          btn.textContent = `Attendre (${left}s)`;
        } else {
          btn.disabled = false;
          btn.textContent = "Valider";
        }
      }
    }

    if (g.gameId === "chrono") {
      if (r.mode === "blind_clock" && !stateCache.chronoLocalStopped && !r.myStopped) {
        const elapsed = performance.now() - stateCache.chronoLocalStartPerf;
        const disp = document.getElementById("chrono-display");
        if (disp) {
          if (elapsed < r.hideAfterMs) {
            disp.classList.remove("masked");
            disp.textContent = `${(elapsed / 1000).toFixed(2)} s`;
          } else {
            disp.classList.add("masked");
            disp.textContent = "?.?? s";
          }
        }
      } else if (r.mode === "reaction" && !stateCache.chronoGreenShown) {
        if (helpers.getServerNow() >= r.greenAt) {
          stateCache.chronoGreenShown = true;
          stateCache.chronoGreenPerf = performance.now();
          if (!stateCache.chronoLocalStopped && !r.myStopped) {
            const pad = document.getElementById("reaction-pad");
            if (pad) {
              pad.className = "reaction-pad go";
              const mt = document.getElementById("reaction-main-text");
              const st = document.getElementById("reaction-sub-text");
              if (mt) mt.textContent = "CLIQUEZ MAINTENANT !";
              if (st) st.textContent = "VITE !";
            }
            helpers.playSound("go");
          }
        }
      }
    }
  }

  window.GamesUI = {
    mountOrUpdate,
    tick,
    reset
  };
})();
