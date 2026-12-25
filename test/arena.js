// Plays two engine builds against each other and reports the score.
//   node test/arena.js <engineA.js> <engineB.js> [games=10] [msPerMove=300] [maxMoves=120] [openingPlies=6]
// Games come in pairs that share a seeded random opening and swap colours. Games with no winner within the move
// limit, or that repeat a position three times, are scored as draws.
const path = require("path");
const [, , fa = "../engine.js", fb = "../engine.js", gn = "10", ms = "300", mm = "120", op = "6"] = process.argv;
const A = require(path.resolve(__dirname, fa))(), B = require(path.resolve(__dirname, fb))();
// PARAMS_A / PARAMS_B (JSON) override engine.params, SEED changes the openings.
if (process.env.PARAMS_A && A.params) Object.assign(A.params, JSON.parse(process.env.PARAMS_A));
if (process.env.PARAMS_B && B.params) Object.assign(B.params, JSON.parse(process.env.PARAMS_B));
const games = +gn, msPerMove = +ms, maxMoves = +mm, openingPlies = +op;
let seed = +(process.env.SEED || 987654321);
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
function opening() {
  const E = A; let s = E.fresh(), turn = 0, acts = [];
  for (let k = 0; k < openingPlies; k++) {
    const mv = E.moves(s, turn);
    let a = mv[Math.floor(rnd() * mv.length)];
    if (k >= 2 && rnd() < 0.25) {
      const ws = E.walls.filter(w => typeof E.play(s, turn, w) !== "string");
      if (ws.length) a = ws[Math.floor(rnd() * ws.length)];
    }
    s = E.play(s, turn, a); acts.push(a); turn = 1 - turn;
  }
  return acts;
}

function key(E, s, t) { return t + "|" + s.p + "|" + s.n + "|" + s.w.slice().sort().join(""); }

function game(P, Q, book) { // P plays Blue (index 0), Q plays Red (index 1)
  const eng = [P, Q], E = P;
  let s = E.fresh(), turn = 0, seen = new Map(), plies = 0;
  for (const a of book) { s = E.play(s, turn, a); turn = 1 - turn; plies++; }
  while (plies < maxMoves * 2) {
    const r = eng[turn].choose(s, turn, msPerMove, 3);
    if (r.a === null || r.a === undefined) return { w: 1 - turn, plies, why: "stalemate" };
    const z = E.play(s, turn, r.a);
    if (typeof z === "string") return { w: 1 - turn, plies, why: "illegal " + r.a + " " + z };
    if (typeof r.a === "number" && !E.moves(s, turn).includes(r.a)) return { w: 1 - turn, plies, why: "illegal pawn move" };
    s = z; plies++;
    if (typeof r.a === "number" && E.goal(r.a, turn)) return { w: turn, plies, why: "goal" };
    turn = 1 - turn;
    const k = key(E, s, turn), c = (seen.get(k) || 0) + 1;
    seen.set(k, c);
    if (c >= 3) return { w: -1, plies, why: "repetition" };
  }
  return { w: -1, plies, why: "move limit" };
}

let a = 0, b = 0, d = 0;
let book = [];
for (let g = 0; g < games; g++) {
  const aBlue = g % 2 === 0;
  if (aBlue) book = opening();
  const r = aBlue ? game(A, B, book) : game(B, A, book);
  const winner = r.w < 0 ? "draw" : (r.w === 0) === aBlue ? "A" : "B";
  if (winner === "A") a++; else if (winner === "B") b++; else d++;
  console.log(`game ${g + 1}: A as ${aBlue ? "Blue" : "Red "} -> ${winner} (${r.why}, ${r.plies} plies)`);
}
console.log(`A ${a}  B ${b}  draws ${d}`);
