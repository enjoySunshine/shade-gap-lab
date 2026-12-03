function makeNode(tag) {
  return { tagName: tag, nodeName: tag, attributes: {}, children: [], parentNode: null, style: {}, dataset: {},
    setAttribute(n, v) { this.attributes[n] = String(v); },
    getAttribute(n) { return n in this.attributes ? this.attributes[n] : null; },
    removeAttribute(n) { delete this.attributes[n]; },
    setAttributeNS(ns, n, v) { this.setAttribute(n, v); },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i>=0) this.children.splice(i,1); return c; },
    querySelector() { return null; }, addEventListener() {}, removeEventListener() {} };
}
global.document = { createElementNS: (ns,t)=>makeNode(t), createElement: (t)=>makeNode(t), head: makeNode('head'), documentElement: makeNode('html') };
global.window = { addEventListener(){}, removeEventListener(){} };
global.navigator = { userAgent: 'node' };
const Two = require('/workspace/build/two.js');
const two = new Two({ width: 500, height: 500 });
const poly = two.makePolygon(300, 100, 60, 4, false);
two.update();
console.log('stored vertices:');
for (const v of poly.vertices) console.log(' ', v.command, v.x, v.y);
console.log('baseline d:', poly._renderer.elem.getAttribute('d'));
console.log('renderer verts:');
for (const v of poly._renderer.vertices) console.log(' ', v.command, v.x, v.y);
poly.inset = 5;
two.update();
console.log('inset d:', poly._renderer.elem.getAttribute('d'));
console.log('inset renderer verts:');
for (const v of poly._renderer.vertices) console.log(' ', v.command, v.x, v.y);
