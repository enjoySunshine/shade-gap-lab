/* Acceptance script for Path.inset, run against the built UMD bundle. */

// --- Minimal DOM stub -----------------------------------------------------
function makeNode(tag) {
  const node = {
    tagName: tag,
    nodeName: tag,
    attributes: {},
    children: [],
    parentNode: null,
    style: {},
    dataset: {},
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attributes, name)
        ? this.attributes[name]
        : null;
    },
    removeAttribute(name) {
      delete this.attributes[name];
    },
    setAttributeNS(ns, name, value) {
      this.setAttribute(name, value);
    },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      child.parentNode = null;
      return child;
    },
    querySelector() {
      return null;
    },
    addEventListener() {},
    removeEventListener() {},
  };
  return node;
}

const headNode = makeNode('head');
global.document = {
  createElementNS(ns, tag) {
    return makeNode(tag);
  },
  createElement(tag) {
    return makeNode(tag);
  },
  head: headNode,
  documentElement: makeNode('html'),
};
global.window = { addEventListener() {}, removeEventListener() {} };
global.navigator = { userAgent: 'node' };

const Two = require('/workspace/build/two.js');

let failures = 0;
function check(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  const ok = a === e;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) {
    console.log(`      expected: ${e}`);
    console.log(`      actual:   ${a}`);
  }
}
function checkTrue(name, value) {
  check(name, !!value, true);
}
function checkFalse(name, value) {
  check(name, !!value, false);
}

const two = new Two({ width: 500, height: 500 });

function svgD(path) {
  two.update();
  return path._renderer.elem.getAttribute('d');
}
function matrixOf(path) {
  return path._renderer.elem.getAttribute('transform');
}

// --------------------------------------------------------------------------
// 1. Rectangle shade, no inset: baseline d
// --------------------------------------------------------------------------
const rect = new Two.Path(
  [
    new Two.Anchor(40, 40),
    new Two.Anchor(180, 40),
    new Two.Anchor(180, 140),
    new Two.Anchor(40, 140),
  ],
  true,
  false,
  false
);
rect.fill = '#ccc';
rect.stroke = '#111';
rect.linewidth = 2;
two.add(rect);
// two.js centers around the path's current translation, so set the
// measured center first.
rect.translation.set(110, 90);
rect.center();

check('rect: position after center', [rect.translation.x, rect.translation.y], [
  110, 90,
]);
check(
  'rect: baseline d (no inset)',
  svgD(rect),
  'M -70 -50 L 70 -50 L 70 50 L -70 50 Z '
);
checkTrue('rect: contains(45,90) without inset', rect.contains(45, 90));
checkTrue('rect: contains(60,90) without inset', rect.contains(60, 90));
check('rect: fill unchanged', rect.fill, '#ccc');
check('rect: stroke unchanged', rect.stroke, '#111');
check('rect: linewidth unchanged', rect.linewidth, 2);

// --------------------------------------------------------------------------
// 2. Rectangle shade, inset 10
// --------------------------------------------------------------------------
rect.inset = 10;
check('rect: position unchanged with inset', [
  rect.translation.x,
  rect.translation.y,
], [110, 90]);
check(
  'rect: inset d',
  svgD(rect),
  'M -60 -40 L 60 -40 L 60 40 L -60 40 Z '
);
checkFalse('rect: (45,90) excluded after inset', rect.contains(45, 90));
checkTrue('rect: (60,90) still inside after inset', rect.contains(60, 90));
checkTrue('rect: (110,90) still inside after inset', rect.contains(110, 90));
checkFalse('rect: (175,90) excluded after inset', rect.contains(175, 90));
check('rect: fill still #ccc', rect.fill, '#ccc');
check('rect: linewidth still 2', rect.linewidth, 2);

// Stored vertices must be the original four
check(
  'rect: stored vertices untouched',
  rect.vertices.map((v) => [v.x, v.y]),
  [
    [-70, -50],
    [70, -50],
    [70, 50],
    [-70, 50],
  ]
);

// --------------------------------------------------------------------------
// 3. Irregular shade
// --------------------------------------------------------------------------
const irr = new Two.Path(
  [
    new Two.Anchor(30, 80),
    new Two.Anchor(160, 50),
    new Two.Anchor(150, 160),
    new Two.Anchor(40, 140),
  ],
  true,
  false,
  false
);
two.add(irr);
irr.translation.set(95, 105);
irr.center();
check('irr: position after center', [irr.translation.x, irr.translation.y], [
  95, 105,
]);
check(
  'irr: baseline d',
  svgD(irr),
  'M -65 -25 L 65 -55 L 55 55 L -55 35 Z '
);

irr.inset = 8;
check('irr: position unchanged', [irr.translation.x, irr.translation.y], [
  95, 105,
]);
check(
  'irr: inset 8 d',
  svgD(irr),
  'M -55.872339 -18.896129 L 56.032493 -44.720321 L 47.824804 45.564262 L -48.033745 28.135435 Z '
);
checkTrue('irr: centroid (95,105) inside', irr.contains(95, 105));
checkFalse('irr: (35,85) excluded after inset', irr.contains(35, 85));

// --------------------------------------------------------------------------
// 4. Scaled group: screen-space 10px -> local 5
// --------------------------------------------------------------------------
const group = new Two.Group();
group.scale = 2;
group.translation.set(200, 150);
two.add(group);

const panel = new Two.Path(
  [
    new Two.Anchor(40, 40),
    new Two.Anchor(180, 40),
    new Two.Anchor(180, 140),
    new Two.Anchor(40, 140),
  ],
  true,
  false,
  false
);
group.add(panel);
panel.center();
panel.translation.set(110, 90);
panel.inset = 10;

check(
  'panel: local d uses 5-unit inset',
  svgD(panel),
  'M -65 -45 L 65 -45 L 65 45 L -65 45 Z '
);
check('group transform', matrixOf(group), 'matrix(2 0 0 2 200 150)');
check('path transform', matrixOf(panel), 'matrix(1 0 0 1 110 90)');

// world coords: local (x,y) -> 200 + 2*(110+x) = 420 + 2x ; y: 150 + 2*(90+y) = 330 + 2y
// local inset box: x in [-65,65] -> world x in [290,550]; y [-45,45] -> [240,420]
checkFalse('panel: (285,330) excluded', panel.contains(285, 330));
checkTrue('panel: (300,330) inside', panel.contains(300, 330));
checkTrue('panel: (420,330) inside', panel.contains(420, 330));

// --------------------------------------------------------------------------
// 5. Inset back to 0 restores original d; save/reload does not double-inset
// --------------------------------------------------------------------------
rect.inset = 0;
check(
  'rect: d restored after inset=0',
  svgD(rect),
  'M -70 -50 L 70 -50 L 70 50 L -70 50 Z '
);
check(
  'rect: vertices still original',
  rect.vertices.map((v) => [v.x, v.y]),
  [
    [-70, -50],
    [70, -50],
    [70, 50],
    [-70, 50],
  ]
);
check('rect: translation still (110,90)', [
  rect.translation.x,
  rect.translation.y,
], [110, 90]);

// Save while inset is 10, reload: d must equal the once-inset d
rect.inset = 10;
const saved = rect.toObject();
const reloaded = Two.Path.fromObject(JSON.parse(JSON.stringify(saved)));
two.add(reloaded);
check('reloaded: inset persisted', reloaded.inset, 10);
check(
  'reloaded: d is the once-inset d (no double inset)',
  svgD(reloaded),
  'M -60 -40 L 60 -40 L 60 40 L -60 40 Z '
);
check(
  'reloaded: stored vertices are the originals',
  reloaded.vertices.map((v) => [v.x, v.y]),
  [
    [-70, -50],
    [70, -50],
    [70, 50],
    [-70, 50],
  ]
);
check('reloaded: translation', [reloaded.translation.x, reloaded.translation.y], [
  110, 90,
]);

// Irregular reload for the floating point path
const irrSaved = irr.toObject();
const irrReloaded = Two.Path.fromObject(
  JSON.parse(JSON.stringify(irrSaved))
);
two.add(irrReloaded);
check(
  'irr reloaded: same d (no double inset)',
  svgD(irrReloaded),
  'M -55.872339 -18.896129 L 56.032493 -44.720321 L 47.824804 45.564262 L -48.033745 28.135435 Z '
);

// --------------------------------------------------------------------------
// 6. Old drawings without inset keep their d
// --------------------------------------------------------------------------
const legacy = new Two.Path(
  [
    new Two.Anchor(40, 40),
    new Two.Anchor(180, 40),
    new Two.Anchor(180, 140),
    new Two.Anchor(40, 140),
  ],
  true,
  false,
  false
);
two.add(legacy);
legacy.translation.set(110, 90);
legacy.center();
check('legacy: default inset is 0', legacy.inset, 0);
check(
  'legacy: d unchanged',
  svgD(legacy),
  'M -70 -50 L 70 -50 L 70 50 L -70 50 Z '
);

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
