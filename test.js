// Aja: node test.js
const assert = require("node:assert");
const html = require("node:fs").readFileSync(__dirname + "/index.html", "utf8");
const code = html.match(/<script id="logic">([\s\S]*?)<\/script>/)[1];
const { parseWeights, ceilingKg, heightFor, hits, difficulty } =
  new Function(code + "; return { parseWeights, ceilingKg, heightFor, hits, difficulty };")();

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
assert.deepEqual(difficulty(1000), difficulty(30), "vaikeus rajattu");
console.log("OK");
