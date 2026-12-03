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
const r = two.makeRectangle(100, 100, 140, 100);
g.add(r);
r.inset = 10;
g.scale = 2;
two.update();
console.log('after scale 2, d:', r._renderer.elem.getAttribute('d'));
console.log('world matrix elements:', Array.from(r.worldMatrix.elements).slice(0,6));
console.log('cache localInset:', r._renderer.insetCache && r._renderer.insetCache.localInset);
