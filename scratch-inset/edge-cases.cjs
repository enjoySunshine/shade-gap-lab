/* Edge-case checks for Path.inset. */
function makeNode(tag) {
  return {
    tagName: tag,
    nodeName: tag,
    attributes: {},
    children: [],
    parentNode: null,
    style: {},
    dataset: {},
    setAttribute(n, v) { this.attributes[n] = String(v); },
    getAttribute(n) { return n in this.attributes ? this.attributes[n] : null; },
    removeAttribute(n) { delete this.attributes[n]; },
    setAttributeNS(ns, n, v) { this.setAttribute(n, v); },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) this.children.splice(i, 1);
      c.parentNode = null;
      return c;
    },
    querySelector() { return null; },
    addEventListener() {}, removeEventListener() {},
  };
}
global.document = {
  createElementNS: (ns, tag) => makeNode(tag),
  createElement: (tag) => makeNode(tag),
  head: makeNode('head'),
  documentElement: makeNode('html'),
};
global.window = { addEventListener() {}, removeEventListener() {} };
global.navigator = { userAgent: 'node' };

const Two = require('/workspace/build/two.js');
let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) {
    failures++;
    console.log(`FAIL  ${name}\n   expected ${JSON.stringify(expected)}\n   actual   ${JSON.stringify(actual)}`);
  } else {
    console.log(`PASS  ${name}`);
  }
}

const two = new Two({ width: 500, height: 500 });
function svgD(p) { two.update(); return p._renderer.elem.getAttribute('d'); }

// 1. Open paths ignore inset
const open = new Two.Path(
  [new Two.Anchor(0, 0), new Two.Anchor(100, 0), new Two.Anchor(100, 100), new Two.Anchor(0, 100)],
  false, false, false
);
two.add(open);
open.inset = 10;
check('open path ignores inset', svgD(open), 'M 0 0 L 100 0 L 100 100 L 0 100 ');

// 2. Curved paths fall back to original geometry
const curved = two.makeCircle(200, 200, 50);
const curvedBaseline = svgD(curved);
curved.inset = 10;
check('curved path falls back to original d', svgD(curved), curvedBaseline);
check('curved path keeps stored vertices', curved.vertices.length, 4);

// 3. Rectangle primitive (makeRectangle) honors inset
const r = two.makeRectangle(100, 300, 140, 100);
const rBaseline = svgD(r);
check('rect baseline', rBaseline, 'M -70 -50 L 70 -50 L 70 50 L -70 50 Z ');
r.inset = 10;
check('rect inset d', svgD(r), 'M -60 -40 L 60 -40 L 60 40 L -60 40 Z ');
check('rect stored vertices intact', r.vertices.map((v) => [v.x, v.y]),
  [[-70, -50], [70, -50], [70, 50], [-70, 50]]);
r.inset = 0;
check('rect back to baseline', svgD(r), rBaseline);

// 4. Changing width after inset: re-inset derives from new geometry
r.inset = 10;
r.width = 200;
check('width change re-insets from new geometry', svgD(r), 'M -90 -40 L 90 -40 L 90 40 L -90 40 Z ');
check('width change stored vertices updated', r.vertices.map((v) => [v.x, v.y]),
  [[-100, -50], [100, -50], [100, 50], [-100, 50]]);
r.inset = 0;
check('width change baseline restored', svgD(r), 'M -100 -50 L 100 -50 L 100 50 L -100 50 Z ');

// 5. clone() carries inset and original vertices
const src = two.makeRectangle(50, 50, 140, 100);
src.inset = 7;
const clone = src.clone();
check('clone carries inset', clone.inset, 7);
check('clone has original vertices', clone.vertices.map((v) => [v.x, v.y]),
  [[-70, -50], [70, -50], [70, 50], [-70, 50]]);
two.add(clone);
check('clone d inset once', svgD(clone), 'M -63 -43 L 63 -43 L 63 43 L -63 43 Z ');

// 6. copy() carries inset
const copyTarget = two.makeRectangle(60, 60, 140, 100);
copyTarget.copy(src);
check('copy carries inset', copyTarget.inset, 7);

// 7. Negative / non-number inset is treated as 0
const n = two.makeRectangle(0, 0, 140, 100);
n.inset = -5;
check('negative inset normalized to 0', n.inset, 0);
n.inset = '10';
check('non-number inset normalized to 0', n.inset, 0);

// 8. Inset does not change path length (render-only)
const lenPath = two.makeRectangle(250, 250, 140, 100);
const lenBefore = lenPath.length;
lenPath.inset = 10;
const lenAfter = lenPath.length;
check('length unaffected by inset', lenAfter, lenBefore);

// 9. Polygon shape honors inset
const poly = two.makePolygon(300, 100, 60, 4, false);
two.update();
const polyBefore = poly._renderer.elem.getAttribute('d');
poly.inset = 5;
two.update();
const polyInsetD = poly._renderer.elem.getAttribute('d');
check('polygon inset differs from baseline', polyInsetD === polyBefore, false);
check('polygon keeps its 5 stored anchors (closing anchor retained)', poly.vertices.length, 5);
poly.inset = 0;
two.update();
check('polygon restored', poly._renderer.elem.getAttribute('d'), polyBefore);

// 10. Inset under a rotated group still offsets inward (screen distance)
const g = new Two.Group();
g.translation.set(0, 0);
g.rotation = Math.PI / 2;
two.add(g);
const p2 = new Two.Path(
  [new Two.Anchor(-70, -50), new Two.Anchor(70, -50), new Two.Anchor(70, 50), new Two.Anchor(-70, 50)],
  true, false, false
);
g.add(p2);
p2.inset = 10;
// rotation keeps scale 1, so local inset = 10
check('rotated group: local inset 10', svgD(p2), 'M -60 -40 L 60 -40 L 60 40 L -60 40 Z ');

// 11. Nested groups: scale compounds (group 2 inside group 2 => world scale 4, local 2.5)
const outer = new Two.Group();
outer.scale = 2;
const inner = new Two.Group();
inner.scale = 2;
outer.add(inner);
two.add(outer);
const p3 = new Two.Path(
  [new Two.Anchor(-70, -50), new Two.Anchor(70, -50), new Two.Anchor(70, 50), new Two.Anchor(-70, 50)],
  true, false, false
);
inner.add(p3);
p3.inset = 10;
check('nested scale 4: local inset 2.5', svgD(p3), 'M -67.5 -47.5 L 67.5 -47.5 L 67.5 47.5 L -67.5 47.5 Z ');

// 12. Repeated updates don't drift
const drift = two.makeRectangle(120, 120, 140, 100);
drift.inset = 10;
const d1 = svgD(drift);
two.update(); two.update(); two.update();
check('no drift across updates', svgD(drift), d1);

// 13. toObject includes inset and omits renderer cache
const obj = drift.toObject();
check('toObject.inset', obj.inset, 10);
check('toObject has no insetVertices cache', '_renderer' in obj && 'insetVertices' in (obj.renderer || {}), false);

console.log(failures === 0 ? '\nALL EDGE CASES PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
