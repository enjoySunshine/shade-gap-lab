/* Minimal QUnit + browser shim to run the browser-oriented test suites in Node.
 * Usage: node scratch-inset/qunit-runner.cjs <suite-file>...
 */
const fs = require('fs');
const path = require('path');

function makeNode(tag) {
  return {
    tagName: tag,
    nodeName: tag,
    attributes: {},
    children: [],
    parentNode: null,
    style: {},
    dataset: {},
    classList: [],
    setAttribute(n, v) {
      this.attributes[n] = String(v);
      if (n === 'id') this.id = String(v);
    },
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
    _walk(fn) {
      for (const c of this.children) {
        if (fn(c)) return c;
        const found = c._walk && c._walk(fn);
        if (found) return found;
      }
      return null;
    },
    querySelector(selector) {
      const idMatch = /^#(.+)$/.exec(selector);
      if (idMatch) {
        const id = idMatch[1];
        return this._walk((n) => n.id === id);
      }
      return this._walk(() => false);
    },
    getContext() {
      return {
        fillRect() {}, clearRect() {}, getImageData: () => ({ data: [] }),
        createImageData: () => ({ data: [] }), putImageData() {},
        drawImage() {}, save() {}, restore() {}, translate() {}, scale() {},
        rotate() {}, transform() {}, setTransform() {}, beginPath() {},
        closePath() {}, moveTo() {}, lineTo() {}, arc() {}, rect() {},
        fill() {}, stroke() {}, clip() {}, bezierCurveTo() {}, quadraticCurveTo() {},
      };
    },
    addEventListener() {}, removeEventListener() {},
  };
}

const head = makeNode('head');
global.document = {
  createElementNS: (ns, tag) => makeNode(tag),
  createElement: (tag) => makeNode(tag),
  head,
  documentElement: makeNode('html'),
  body: makeNode('body'),
};
global.window = {
  addEventListener() {},
  removeEventListener() {},
  devicePixelRatio: 1,
  document: global.document,
  navigator: { userAgent: 'node' },
};
global.navigator = { userAgent: 'node' };
global.requestAnimationFrame = (cb) => setTimeout(cb, 0);
global.cancelAnimationFrame = clearTimeout;

const totals = { pass: 0, fail: 0 };
const failures = [];
let currentModule = '';

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

global.QUnit = {
  module(name) { currentModule = name; },
  test(name, fn) {
    let expected = null;
    const assertions = [];
    const assert = {
      expect(n) { expected = n; },
      ok(value, message) {
        assertions.push({ ok: !!value, message, actual: !!value, expected: true });
      },
      notOk(value, message) {
        assertions.push({ ok: !value, message, actual: !!value, expected: false });
      },
      equal(actual, expected, message) {
        assertions.push({ ok: actual === expected, message, actual, expected });
      },
      strictEqual(actual, expected, message) {
        assertions.push({ ok: actual === expected, message, actual, expected });
      },
      deepEqual(actual, expected, message) {
        assertions.push({ ok: deepEqual(actual, expected), message, actual, expected });
      },
      notStrictEqual(actual, expected, message) {
        assertions.push({ ok: actual !== expected, message, actual, expected });
      },
      throws(fn, matcher, message) {
        let threw = false;
        try { fn(); } catch (e) {
          threw = typeof matcher === 'function' ? matcher(e) : true;
        }
        assertions.push({ ok: threw, message, actual: threw, expected: true });
      },
      test: { testId: Math.random().toString(36).slice(2) },
    };
    try {
      fn(assert);
    } catch (e) {
      assertions.push({
        ok: false,
        message: 'test threw: ' + (e && e.stack),
        actual: String(e),
        expected: null,
      });
    }
    if (expected !== null && assertions.length !== expected) {
      assertions.push({
        ok: false,
        message: `expect(${expected}) but ran ${assertions.length} assertions`,
        actual: assertions.length,
        expected,
      });
    }
    for (const a of assertions) {
      if (a.ok) {
        totals.pass++;
      } else {
        totals.fail++;
        failures.push(
          `[${currentModule}] ${name}: ${a.message}\n    expected: ${JSON.stringify(a.expected)}\n    actual:   ${JSON.stringify(a.actual)}`
        );
      }
    }
  },
  Utils: {
    addInstanceToTest() {},
    addElemToTest() {},
  },
};
global.Two = require('/workspace/build/two.js');
global._ = require('/workspace/node_modules/underscore');

for (const file of process.argv.slice(2)) {
  const code = fs.readFileSync(path.resolve(file), 'utf8');
  // Suites are plain IIFEs referencing globals; eval in this scope.
  // eslint-disable-next-line no-eval
  eval(code);
}

console.log(`\n${totals.pass} passed, ${totals.fail} failed`);
if (failures.length) {
  console.log('\nFAILURES:');
  for (const f of failures) console.log(' - ' + f);
  process.exit(1);
}
