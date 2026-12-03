function makeNode(tag) {
  return { tagName: tag, nodeName: tag, attributes: {}, children: [], parentNode: null, style: {}, dataset: {}, classList: [],
    setAttribute(n,v){this.attributes[n]=String(v); if(n==='id')this.id=String(v);},
    getAttribute(n){return n in this.attributes?this.attributes[n]:null;},
    removeAttribute(n){delete this.attributes[n];},
    setAttributeNS(ns,n,v){this.setAttribute(n,v);},
    appendChild(c){c.parentNode=this;this.children.push(c);return c;},
    removeChild(c){const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1);return c;},
    querySelector(){return null;}, getContext(){return {};}, addEventListener(){}, removeEventListener(){} };
}
global.document = { createElementNS:(ns,t)=>makeNode(t), createElement:(t)=>makeNode(t), head:makeNode('head'), documentElement:makeNode('html'), body:makeNode('body') };
global.window = { addEventListener(){}, removeEventListener(){}, document: global.document, navigator:{userAgent:'node'} };
global.navigator = { userAgent: 'node' };
const Two = require('/workspace/build/two.js');
const two = new Two({ width: 400, height: 400 });
const r = two.makeRectangle(100, 100, 140, 100);
r.inset = 10;
two.update();
const first = r._renderer.vertices;
two.update(); two.update(); two.update();
const after = r._renderer.vertices;
console.log('same inset array reused across updates:', first === after);
// width change should rebuild
r.width = 200;
two.update();
const rebuilt = r._renderer.vertices;
console.log('new array after width change:', rebuilt !== after);
console.log('d:', r._renderer.elem.getAttribute('d'));
// scale change should rebuild (local inset changes)
const g = new Two.Group();
two.add(g); g.add(r); g.scale = 3;
two.update();
const scaled = r._renderer.vertices;
console.log('new array after scale change:', scaled !== rebuilt);
console.log('scaled d:', r._renderer.elem.getAttribute('d'), '(local inset = 10/3 =', 10/3, ')');
// back to scale 1 reuses... plotId unchanged but localInset changed; verify values
g.scale = 1;
two.update();
console.log('restored d:', r._renderer.elem.getAttribute('d'));
