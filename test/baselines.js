// Deliberately simple opponents for the arena. They expose the same choose() as the engine.
//   node test/arena.js ../engine.js baselines.js            (runner, default)
//   BASELINE=greedy node test/arena.js ../engine.js baselines.js
const engine = require("../engine.js");

module.exports = function () {
  const E = engine(), kind = process.env.BASELINE || "runner";
  const choose = (s, i) => {
    const j = 1 - i, mine = E.moves(s, i);
    const win = mine.find(a => E.goal(a, i));
    if (win !== undefined) return { a: win };
    const d = E.distances(s);
    const step = mine.slice().sort((a, b) => d[i][a] - d[i][b])[0];
    if (kind === "runner" || !s.n[i]) return { a: step };
    // greedy: place the wall that widens the gap the most, if it gains at least a step net
    let best = null, gain = (E.dist(s, j) - E.dist(s, i)) + 0;
    for (const w of E.walls) {
      const z = E.play(s, i, w);
      if (typeof z === "string") continue;
      const g = E.dist(z, j) - E.dist(z, i);
      if (g > gain + 1 || (kind === "spammer" && g > gain)) { gain = g; best = w; }
    }
    return { a: best !== null ? best : step };
  };
  return { ...E, choose };
};
