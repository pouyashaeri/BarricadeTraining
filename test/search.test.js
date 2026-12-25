// Sanity tests for the search: legality, move-generator parity and a few tactics.
const assert = require("assert");
const E = require("../engine.js")();

let seed = 424242;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = a => a[Math.floor(rnd() * a.length)];
const legal = (s, t, a) => typeof a === "number" ? E.moves(s, t).includes(a) : typeof E.play(s, t, a) !== "string";

// 1. the fast move generator agrees with the rules engine, including jumps and walls
{
  let checked = 0;
  for (let g = 0; g < 150; g++) {
    let s = E.fresh(), t = 0;
    for (let ply = 0; ply < 60; ply++) {
      E.loadState(s);
      for (const who of [0, 1]) {
        const out = new Int8Array(8), n = E.pawnMoves(s.p[who], s.p[1 - who], out);
        const fast = [...out.slice(0, n)].sort((a, b) => a - b), slow = E.moves(s, who).slice().sort((a, b) => a - b);
        assert.deepStrictEqual(fast, slow, `pawn moves differ for player ${who}, pawns ${s.p}, walls ${s.w}`);
        checked++;
      }
      const ws = s.n[t] ? E.walls.filter(w => typeof E.play(s, t, w) !== "string") : [];
      const a = ws.length && rnd() < 0.4 ? pick(ws) : pick(E.moves(s, t));
      s = E.play(s, t, a);
      if (typeof a === "number" && E.goal(a, t)) break;
      t = 1 - t;
    }
  }
  console.log(`move generator parity ok (${checked} checks)`);
}

// 2. the engine always answers with a legal move, from random middlegame positions
{
  let n = 0;
  for (let g = 0; g < 25; g++) {
    let s = E.fresh(), t = 0;
    const plies = 4 + Math.floor(rnd() * 40);
    for (let ply = 0; ply < plies; ply++) {
      const ws = s.n[t] ? E.walls.filter(w => typeof E.play(s, t, w) !== "string") : [];
      const a = ws.length && rnd() < 0.35 ? pick(ws) : pick(E.moves(s, t));
      s = E.play(s, t, a);
      if (typeof a === "number" && E.goal(a, t)) { s = null; break; }
      t = 1 - t;
    }
    if (!s) continue;
    for (const level of [0, 1, 2, 3]) {
      const r = E.choose(s, t, 60, level);
      assert.ok(r.a !== null && r.a !== undefined, "no move returned");
      assert.ok(legal(s, t, r.a), `illegal move ${r.a} at level ${level} (walls ${s.w}, pawns ${s.p})`);
      n++;
    }
  }
  console.log(`legal replies ok (${n} searches)`);
}

// 3. tactics
function custom(a, b, walls = "", n = [5, 5]) {
  let s = E.fresh(); s.p = [E.id(a), E.id(b)]; s.n = [20, 20];
  if (walls) for (const w of walls.split(" ")) s = E.play(s, 0, w);
  s.n = n; s.h = s.p.map(p => [p]); return s;
}
{
  // take an immediate win
  const s = custom("E8", "A3");
  assert.strictEqual(E.choose(s, 0, 100, 3).a, E.id("E9"));
}
{
  // Red is one step from winning and Blue is three away: Blue must stop it with a wall
  const s = custom("F7", "A2", "", [1, 0]);
  const r = E.choose(s, 0, 500, 3);
  assert.strictEqual(typeof r.a, "string", "must wall");
  const z = E.play(s, 0, r.a);
  assert.ok(!E.moves(z, 1).some(p => E.goal(p, 1)), "Red can still win immediately after " + r.a);
}
{
  // in a pure race (no walls left) the exact solver says who wins; the engine must follow it
  const s = custom("E5", "E7", "", [0, 0]);
  const r = E.choose(s, 0, 200, 3);
  assert.strictEqual(r.why, "Exact endgame");
}
{
  // a side that can win by running should not stall
  const s = custom("D7", "H4", "", [0, 0]);
  const r = E.choose(s, 0, 200, 3);
  assert.strictEqual(r.a, E.id("D8"));
}
console.log("tactics ok");
