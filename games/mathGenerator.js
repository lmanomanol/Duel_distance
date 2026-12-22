// Générateur de puzzles « Compte Cible » garantis solvables + évaluateur sécurisé (sans eval)

const SMALL_POOL = [2, 3, 4, 5, 6, 7, 8, 9];
const MEDIUM_POOL = [10, 12, 15, 20, 25];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateMathPuzzle() {
  for (let attempt = 0; attempt < 200; attempt++) {
    const smalls = shuffle(SMALL_POOL).slice(0, 4);
    const medium = MEDIUM_POOL[randInt(0, MEDIUM_POOL.length - 1)];
    const tiles = shuffle([...smalls, medium]);

    const countToUse = Math.random() < 0.5 ? 3 : 4;
    const nodes = shuffle(tiles).slice(0, countToUse).map((n) => ({
      val: n,
      expr: String(n)
    }));

    let ok = true;

    while (nodes.length > 1) {
      const i = randInt(0, nodes.length - 1);
      const a = nodes.splice(i, 1)[0];
      const j = randInt(0, nodes.length - 1);
      const b = nodes.splice(j, 1)[0];

      const ops = ["+", "-", "*"];
      if (b.val > 1 && a.val % b.val === 0) ops.push("/");
      if (a.val > 1 && b.val % a.val === 0) ops.push("/rev");

      const op = ops[randInt(0, ops.length - 1)];
      let val;
      let expr;

      if (op === "+") {
        val = a.val + b.val;
        expr = `(${a.expr} + ${b.expr})`;
      } else if (op === "-") {
        if (a.val > b.val) {
          val = a.val - b.val;
          expr = `(${a.expr} - ${b.expr})`;
        } else if (b.val > a.val) {
          val = b.val - a.val;
          expr = `(${b.expr} - ${a.expr})`;
        } else {
          ok = false;
          break;
        }
      } else if (op === "*") {
        val = a.val * b.val;
        expr = `(${a.expr} × ${b.expr})`;
      } else if (op === "/") {
        val = a.val / b.val;
        expr = `(${a.expr} ÷ ${b.expr})`;
      } else {
        val = b.val / a.val;
        expr = `(${b.expr} ÷ ${a.expr})`;
      }

      if (!Number.isInteger(val) || val <= 0 || val > 500) {
        ok = false;
        break;
      }

      nodes.push({ val, expr });
    }

    if (ok && nodes.length === 1) {
      const target = nodes[0].val;
      if (target >= 28 && target <= 185 && !tiles.includes(target)) {
        let sol = nodes[0].expr;
        if (sol.startsWith("(") && sol.endsWith(")")) {
          sol = sol.slice(1, -1);
        }
        return {
          tiles: tiles.sort((x, y) => x - y),
          target,
          exampleSolution: `${sol} = ${target}`
        };
      }
    }
  }

  return {
    tiles: [3, 5, 7, 8, 15],
    target: 113,
    exampleSolution: "(15 × 7) + 8 = 113"
  };
}

function tokenize(rawExpr) {
  const cleaned = String(rawExpr || "")
    .replace(/×/g, "*")
    .replace(/x/gi, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/\s+/g, "");

  if (!cleaned) {
    return { error: "Expression vide." };
  }
  if (cleaned.length > 80) {
    return { error: "Expression trop longue." };
  }
  if (/[^0-9+\-*\/()]/.test(cleaned)) {
    return { error: "Caractère non autorisé dans le calcul." };
  }

  const tokens = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (ch >= "0" && ch <= "9") {
      let numStr = "";
      while (i < cleaned.length && cleaned[i] >= "0" && cleaned[i] <= "9") {
        numStr += cleaned[i];
        i++;
      }
      tokens.push({ type: "NUM", value: parseInt(numStr, 10) });
    } else {
      tokens.push({ type: "OP", value: ch });
      i++;
    }
  }
  return { tokens };
}

function evaluateMathExpression(rawExpr, availableTiles) {
  const tokRes = tokenize(rawExpr);
  if (tokRes.error) {
    return { valid: false, error: tokRes.error };
  }
  const { tokens } = tokRes;

  const pool = [...availableTiles];
  let numCount = 0;
  for (const t of tokens) {
    if (t.type === "NUM") {
      numCount++;
      const idx = pool.indexOf(t.value);
      if (idx === -1) {
        return {
          valid: false,
          error: `Le nombre ${t.value} n'est pas disponible (ou a déjà été utilisé).`
        };
      }
      pool.splice(idx, 1);
    }
  }
  if (numCount === 0) {
    return { valid: false, error: "Utilisez au moins un nombre proposé." };
  }

  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++];

  function parseExpression() {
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
      if (op === "*") {
        left = left * right;
      } else {
        if (Math.abs(right) < 1e-12) {
          throw new Error("Division par zéro impossible.");
        }
        left = left / right;
      }
    }
    return left;
  }

  function parseFactor() {
    const t = peek();
    if (!t) {
      throw new Error("Expression incomplète.");
    }
    if (t.type === "OP" && t.value === "(") {
      consume();
      const val = parseExpression();
      const closing = peek();
      if (!closing || closing.type !== "OP" || closing.value !== ")") {
        throw new Error("Parenthèse fermante manquante.");
      }
      consume();
      return val;
    }
    if (t.type === "NUM") {
      consume();
      return t.value;
    }
    throw new Error("Syntaxe de calcul invalide.");
  }

  try {
    const rawValue = parseExpression();
    if (pos !== tokens.length) {
      return { valid: false, error: "Syntaxe invalide en fin d'expression." };
    }
    if (!Number.isFinite(rawValue)) {
      return { valid: false, error: "Résultat non valide." };
    }
    const rounded = Math.abs(rawValue - Math.round(rawValue)) < 1e-9
      ? Math.round(rawValue)
      : Number(rawValue.toFixed(4));
    return { valid: true, value: rounded };
  } catch (err) {
    return { valid: false, error: err.message || "Calcul invalide." };
  }
}

module.exports = { generateMathPuzzle, evaluateMathExpression };
