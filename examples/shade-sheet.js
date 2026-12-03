const { JSDOM } = require("jsdom");

const dom = new JSDOM("<!doctype html><body></body>");
global.document = dom.window.document;
global.window = dom.window;
global.navigator = dom.window.navigator;

const Two = require("../build/two.js");

function sheet(label, poly, root) {
  root.update();
  const elem = root.renderer.domElement.querySelector("#" + poly.id);
  console.log(label, "d", elem.getAttribute("d"));
  console.log(label, "pos", poly.position.x, poly.position.y, "inset", poly.inset);
}

const plain = new Two({ width: 400, height: 300, type: Two.Types.svg });
const rect = plain.makePath(40, 40, 180, 40, 180, 140, 40, 140);
rect.closed = true;
rect.fill = "#ccc";
rect.stroke = "#111";
rect.linewidth = 2;
sheet("rect", rect, plain);
rect.inset = 10;
sheet("rect-gap", rect, plain);
console.log("rect 45,90", rect.contains(45, 90));
console.log("rect 60,90", rect.contains(60, 90));
console.log("rect 110,90", rect.contains(110, 90));
console.log("rect 175,90", rect.contains(175, 90));

const shadeRoot = new Two({ width: 400, height: 300, type: Two.Types.svg });
const shade = shadeRoot.makePath(30, 80, 160, 50, 150, 160, 40, 140);
shade.closed = true;
shade.fill = "#ccc";
shade.inset = 8;
sheet("shade-gap", shade, shadeRoot);
console.log("shade 95,105", shade.contains(95, 105));
console.log("shade 35,85", shade.contains(35, 85));

const grouped = new Two({ width: 800, height: 600, type: Two.Types.svg });
const group = grouped.makeGroup();
group.scale = 2;
group.position.set(200, 150);
const inner = grouped.makePath(40, 40, 180, 40, 180, 140, 40, 140);
inner.closed = true;
inner.fill = "#ccc";
inner.linewidth = 2;
inner.inset = 10;
group.add(inner);
sheet("group-gap", inner, grouped);
console.log("group 285,330", inner.contains(285, 330));
console.log("group 300,330", inner.contains(300, 330));
console.log("group 420,330", inner.contains(420, 330));
