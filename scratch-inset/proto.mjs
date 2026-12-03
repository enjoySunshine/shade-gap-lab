// Prototype: polygon inset (straight skeleton / offset-line intersection)

function toFixed(v) {
  return Math.floor(v * 1000000) / 1000000;
}

function insetPolygon(points, amount) {
  const n = points.length;
  if (n < 3 || !amount) {
    return points.map((p) => ({ x: p.x, y: p.y }));
  }

  // Signed area (y-down coords, sign doesn't matter; we pick inward normal
  // from the sign of the cross products consistently).
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    area2 += a.x * b.y - b.x * a.y;
  }
  // Signed area (y-down coords). area2 > 0 means the order is CCW in the
  // mathematical sense of the shoelace formula, and the left normal of
  // each directed edge points into the polygon.
  const sign = area2 > 0 ? 1 : -1;

  // For each edge, build offset line (point p, direction d).
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1e-12;
    const ux = dx / len;
    const uy = dy / len;
    // left normal = (-uy, ux); right normal = (uy, -ux)
    let nx = -uy * sign;
    let ny = ux * sign;
    lines.push({
      px: a.x + nx * amount,
      py: a.y + ny * amount,
      dx: ux,
      dy: uy,
    });
  }

  const result = [];
  for (let i = 0; i < n; i++) {
    const prev = lines[(i + n - 1) % n];
    const curr = lines[i];
    // Intersect p_prev + t*d_prev = p_curr + s*d_curr
    const cross = prev.dx * curr.dy - prev.dy * curr.dx;
    if (Math.abs(cross) < 1e-12) {
      // Parallel edges: keep the offset vertex directly.
      const a = points[i];
      // average the two offset points
      result.push({
        x: (prev.px + curr.px) / 2,
        y: (prev.py + curr.py) / 2,
      });
      continue;
    }
    const ex = curr.px - prev.px;
    const ey = curr.py - prev.py;
    const t = (ex * curr.dy - ey * curr.dx) / cross;
    result.push({
      x: prev.px + t * prev.dx,
      y: prev.py + t * prev.dy,
    });
  }
  return result;
}

// Irregular shade, local coords (world minus centroid 95,105):
// world: (30,80) (160,50) (150,160) (40,140)
// local: (-65,-25) (65,-55) (55,55) (-55,35)
const irregular = [
  { x: -65, y: -25 },
  { x: 65, y: -55 },
  { x: 55, y: 55 },
  { x: -55, y: 35 },
];

const inset8 = insetPolygon(irregular, 8);
console.log('irregular inset 8:');
for (const p of inset8) {
  console.log(' ', toFixed(p.x), toFixed(p.y), ' raw:', p.x, p.y);
}

// Expected d:
// M -55.872339 -18.896129 L 56.032493 -44.720321 L 47.824804 45.564262 L -48.033745 28.135435 Z
const expected = [
  [-55.872339, -18.896129],
  [56.032493, -44.720321],
  [47.824804, 45.564262],
  [-48.033745, 28.135435],
];
let ok = true;
for (let i = 0; i < 4; i++) {
  const gx = toFixed(inset8[i].x);
  const gy = toFixed(inset8[i].y);
  const match = gx === expected[i][0] && gy === expected[i][1];
  if (!match) ok = false;
  console.log(`v${i}: got (${gx}, ${gy}) expected (${expected[i][0]}, ${expected[i][1]}) ${match ? 'OK' : 'FAIL'}`);
}
console.log('first x raw check: ', inset8[0].x, 'diff from -55.87:', inset8[0].x + 55.87);

// Rectangle, local: (-70,-50) (70,-50) (70,50) (-70,50), inset 10
const rect = [
  { x: -70, y: -50 },
  { x: 70, y: -50 },
  { x: 70, y: 50 },
  { x: -70, y: 50 },
];
const rectInset = insetPolygon(rect, 10);
console.log('\nrect inset 10:');
for (const p of rectInset) console.log(' ', toFixed(p.x), toFixed(p.y));
// Expected: (-60,-40) (60,-40) (60,40) (-60,40)

// Rect inset 5 (screen 10 / scale 2)
const rectInset5 = insetPolygon(rect, 5);
console.log('\nrect inset 5:');
for (const p of rectInset5) console.log(' ', toFixed(p.x), toFixed(p.y));
// Expected: (-65,-45) (65,-45) (65,45) (-65,45)

// inset 0 must be identity
const rect0 = insetPolygon(rect, 0);
console.log('\nrect inset 0 identity:', JSON.stringify(rect0) === JSON.stringify(rect));

console.log('\nALL OK:', ok);
