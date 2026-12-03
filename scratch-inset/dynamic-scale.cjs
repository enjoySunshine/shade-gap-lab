function makeNode(tag) {
  return { tagName: tag, nodeName: tag, attributes: {}, children: [], parentNode: null, style: {}, dataset: {}, classList: [],
    setAttribute(n,v){this.attributes[n]=String(v); if(n==='id')this.id=String(v);},
    getAttribute(n){return n in this.attributes?this.attributes[n]:null;},
    removeAttribute(n){delete this.attributes[n];}, setAttributeNS(ns,n,v){this.setAttribute(n,v);},
    appendChild(c){c.parentNode=this;this.children.push(c);return c;}, removeChild(c){return c;},
    querySelector(){return null;}, getContext(){return {};}, addEventListener(){}, removeEventListener(){} };
}
global.document = { createElementNS:(ns,t)=>makeNode(t), createElement:(t)=>makeNode(t), head:makeNode('head'), documentElement:makeNode('html'), body:makeNode('body') };
global.window = { addEventListener(){}, removeEventListener(){}, document: global.document, navigator:{userAgent:'node'} };
global.navigator = { userAgent: 'node' };
const Two = require('/workspace/build/two.js');
const two = new Two({ width: 400, height: 400 });
const g = new Two.Group();
two.add(g);
const r = two.makeRectangle(100, 100, 140, 100); // local +/-70, +/-50
g.add(r);
r.inset = 10;

g.scale = 1;
two.update();
console.log('scale 1 d:', r._renderer.elem.getAttribute('d'), '(expect local inset 10 -> +/-60 +/-40)');

g.scale = 2;
two.update();
console.log('scale 2 d:', r._renderer.elem.getAttribute('d'), '(expect local inset 5 -> +/-65 +/-45)');

g.scale = 4;
two.update();
console.log('scale 4 d:', r._renderer.elem.getAttribute('d'), '(expect local inset 2.5 -> +/-67.5 +/-47.5)');

g.scale = 1;
two.update();
console.log('scale 1 again d:', r._renderer.elem.getAttribute('d'), '(expect +/-60 +/-40)');

// nested dynamic
const outer = new Two.Group();
const inner = new Two.Group();
outer.add(inner);
two.add(outer);
const p = two.makeRectangle(0, 0, 140, 100);
inner.add(p);
p.inset = 10;
outer.scale = 2;
inner.scale = 2;
two.update();
console.log('nested scale 4 d:', p._renderer.elem.getAttribute('d'), '(expect +/-67.5 +/-47.5)');
inner.scale = 1;
two.update();
console.log('nested scale 2 d:', p._renderer.elem.getAttribute('d'), '(expect +/-65 +/-45)');
