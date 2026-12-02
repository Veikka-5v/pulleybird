// Aja: node test.js
const assert = require("node:assert");
const html = require("node:fs").readFileSync(__dirname + "/index.html", "utf8");
const code = html.match(/<script id="logic">([\s\S]*?)<\/script>/)[1];
const { parseWeights, ceilingKg, heightFor, hits, difficulty, fly, nextType } =
  new Function(code + "; return { parseWeights, ceilingKg, heightFor, hits, difficulty, fly, nextType };")();

function packet(tag, samples, cut = 0) {
  const v = new DataView(new ArrayBuffer(2 + samples.length * 8 - cut));
  v.setUint8(0, tag);
  v.setUint8(1, samples.length * 8);
  samples.forEach((kg, i) => { if (2 + i * 8 + 4 <= v.byteLength) v.setFloat32(2 + i * 8, kg, true); });
  return v;
}
assert.deepEqual(parseWeights(packet(1, [1.5, 20])), [1.5, 20]);
assert.deepEqual(parseWeights(packet(1, [1.5, 20], 4)), [1.5], "vajaa näyte ohitetaan");
assert.deepEqual(parseWeights(packet(1, [NaN, 3])), [3]);
assert.deepEqual(parseWeights(packet(0, [5])), [], "muu kuin painoviesti");
assert.deepEqual(parseWeights(new DataView(new ArrayBuffer(1))), []);

assert.equal(ceilingKg(100, 50), 50);
assert.equal(heightFor(0, 50), 0);
assert.equal(heightFor(25, 50), 0.5);
assert.equal(heightFor(50, 50), 1);
assert.equal(heightFor(90, 50), 1);
assert.equal(heightFor(-3, 50), 0);

const pipe = { x: 100, w: 70, gapTop: 200, gapBottom: 350 };
assert.ok(!hits({ x: 135, y: 275, r: 16 }, pipe), "keskellä aukkoa");
assert.ok(hits({ x: 135, y: 210, r: 16 }, pipe), "yläreuna");
assert.ok(hits({ x: 135, y: 340, r: 16 }, pipe), "alareuna");
assert.ok(hits({ x: 90, y: 100, r: 16 }, pipe), "etureuna");
assert.ok(!hits({ x: 50, y: 100, r: 16 }, pipe), "ennen putkea");
assert.ok(!hits({ x: 200, y: 100, r: 16 }, pipe), "putken jälkeen");

assert.ok(difficulty(10).speed > difficulty(0).speed);
assert.ok(difficulty(10).gap < difficulty(0).gap);
assert.deepEqual(difficulty(1000), difficulty(20), "vaikeus rajattu");
function simulate(from, target, seconds, fps = 60) {
  const bird = { height: from, v: 0, rest: 0 }, path = [];
  for (let i = 0; i < seconds * fps; i++) { fly(bird, target, 1 / fps); path.push(bird.height); }
  return path;
}
for (const fps of [30, 60, 144]) {
  for (const target of [0.1, 0.5, 0.9]) {
    const late = simulate(0, target, 4, fps).slice(2 * fps);
    const low = Math.min(...late), high = Math.max(...late);
    assert.ok(high - low > 0.02, "lintu pomppii");
    assert.ok(low > target - 0.08 && high < target + 0.06, `pysyy tavoitteessa ${target} @${fps}: ${low}–${high}`);
  }
  assert.ok(Math.max(...simulate(0, 0.9, 0.7, fps)) > 0.85, "nousee ylös 0,7 sekunnissa");
  assert.ok(simulate(0.9, 0, 0.8, fps).at(-1) === 0, "laskeutuu maahan 0,8 sekunnissa");
}
assert.ok(simulate(0, 0, 2).every(h => h === 0), "0 kg: kävelee maassa");
assert.ok(simulate(0, 1, 3).every(h => h <= 1), "ei mene katon läpi");
const drawn = [];
for (let i = 0; i < 500; i++) drawn.push(nextType(drawn.at(-1), 5));
assert.ok(drawn.every((t, i) => t !== drawn[i - 1]), "sama estetyyppi ei tule kahdesti peräkkäin");
assert.deepEqual([...new Set(drawn)].sort(), [0, 1, 2, 3, 4], "kaikki tyypit käytössä");
console.log("OK");
