// Cross-checks the engine's rules against an independent reference implementation.
const assert = require("assert");
const E = require("../engine.js")();

// ---- reference implementation (coordinates, explicit wall sets) ----
const col = p => p % 9, row = p => Math.floor(p / 9);
function blockedStep(walls, a, b) {
  // true if a wall sits between orthogonally adjacent squares a and b
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const c = col(lo), r = row(lo);
  for (const w of walls) {
    const o = w[0], wc = "ABCDEFGH".indexOf(w[1]), wr = +w[2] - 1;
    if (hi - lo === 1) { // horizontal step across a vertical wall
      if (o === "V" && wc === c && (wr === r || wr === r - 1)) return true;
    } else { // vertical step across a horizontal wall
      if (o === "H" && wr === r && (wc === c || wc === c - 1)) return true;
    }
  }
  return false;
}
function neighbours(walls, a) {
  const out = [];
  if (row(a) < 8 && !blockedStep(walls, a, a + 9)) out.push(a + 9);
  if (row(a) > 0 && !blockedStep(walls, a, a - 9)) out.push(a - 9);
  if (col(a) < 8 && !blockedStep(walls, a, a + 1)) out.push(a + 1);
  if (col(a) > 0 && !blockedStep(walls, a, a - 1)) out.push(a - 1);
  return out;
}
function refMoves(walls, me, opp) {
  const out = new Set();
  for (const n of neighbours(walls, me)) {
    if (n !== opp) { out.add(n); continue; }
    const d = opp - me, far = opp + d;
    const onBoard = d === 1 || d === -1 ? Math.abs(col(far) - col(opp)) === 1 && far >= 0 && far < 81 : far >= 0 && far < 81;
    if (onBoard && !blockedStep(walls, opp, far)) { out.add(far); continue; }
    for (const m of neighbours(walls, opp)) {
      if (m === me) continue;
      if (Math.abs(m - opp) === Math.abs(d)) continue; // straight line
      out.add(m);
    }
  }
  return [...out].sort((a, b) => a - b);
}
function reaches(walls, from, goalRow) {
  const seen = new Set([from]), q = [from];
  for (const a of q) {
    if (row(a) === goalRow) return true;
    for (const b of neighbours(walls, a)) if (!seen.has(b)) { seen.add(b); q.push(b); }
  }
  return false;
}
function refWallLegal(walls, w, p) {
  if (walls.includes(w)) return false;
  const o = w[0], c = w[1], r = w[2];
  if (walls.includes((o === "H" ? "V" : "H") + c + r)) return false;
  const cc = "ABCDEFGH".indexOf(c), rr = +r - 1;
  if (o === "H" && (walls.includes("H" + "ABCDEFGH"[cc - 1] + r) || walls.includes("H" + "ABCDEFGH"[cc + 1] + r))) return false;
  if (o === "V" && (walls.includes("V" + c + (rr)) || walls.includes("V" + c + (rr + 2)))) return false;
  const all = walls.concat(w);
  return reaches(all, p[0], 8) && reaches(all, p[1], 0);
}

// ---- randomised comparison ----
let seed = 12345;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = a => a[Math.floor(rnd() * a.length)];
let positions = 0, wallChecks = 0;
for (let game = 0; game < 40; game++) {
  let s = E.fresh(), turn = 0;
  for (let ply = 0; ply < 70; ply++) {
    const me = s.p[turn], opp = s.p[1 - turn];
    const mine = E.moves(s, turn).slice().sort((a, b) => a - b);
    const ref = refMoves(s.w, me, opp);
    assert.deepStrictEqual(mine, ref, `moves differ (turn ${turn}, pawns ${s.p}, walls ${s.w})\nengine ${mine}\nref    ${ref}`);
    positions++;
    for (const w of E.walls) {
      const res = E.play(s, turn, w), ok = typeof res !== "string";
      const exp = s.n[turn] > 0 && refWallLegal(s.w, w, s.p);
      assert.strictEqual(ok, exp, `wall ${w} legality differs (walls ${s.w}, pawns ${s.p}): engine=${ok} ref=${exp}`);
      wallChecks++;
    }
    const wallOptions = s.n[turn] ? E.walls.filter(w => typeof E.play(s, turn, w) !== "string") : [];
    const useWall = wallOptions.length && rnd() < 0.35;
    const a = useWall ? pick(wallOptions) : pick(mine);
    s = E.play(s, turn, a);
    if (typeof a === "number" && E.goal(a, turn)) break;
    turn = 1 - turn;
  }
}
console.log(`rules ok: ${positions} positions, ${wallChecks} wall legality checks`);

// ---- hand-written cases ----
{
  const s = E.fresh();
  s.p = [E.id("E4"), E.id("E5")];
  assert.deepStrictEqual(E.moves(s, 0).sort((a, b) => a - b), ["D4", "E3", "E6", "F4"].map(E.id).sort((a, b) => a - b), "straight jump");
}
console.log("hand cases ok");

