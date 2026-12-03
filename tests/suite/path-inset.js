/**
 * Tests Two.js Path Inset Functionality:
 */

(function () {
  QUnit.module('Path Inset');

  function makeRectPath(two) {
    // World coordinates: (40,40) (180,40) (180,140) (40,140)
    var path = new Two.Path(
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
    path.fill = '#ccc';
    path.stroke = '#111';
    path.linewidth = 2;
    two.add(path);
    path.translation.set(110, 90);
    path.center();
    return path;
  }

  function makeIrregularPath(two) {
    // World coordinates: (30,80) (160,50) (150,160) (40,140)
    var path = new Two.Path(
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
    two.add(path);
    path.translation.set(95, 105);
    path.center();
    return path;
  }

  function dOf(two, path) {
    two.update();
    return path._renderer.elem.getAttribute('d');
  }

  QUnit.test('Rectangle path baseline d without inset', function (assert) {
    assert.expect(7);

    var two = new Two({ width: 400, height: 400, autostart: false });
    var rect = makeRectPath(two);

    assert.deepEqual(
      [rect.translation.x, rect.translation.y],
      [110, 90],
      'Path is positioned at 110, 90.'
    );
    assert.equal(
      dOf(two, rect),
      'M -70 -50 L 70 -50 L 70 50 L -70 50 Z ',
      'Baseline d is unchanged, trailing space preserved.'
    );
    assert.ok(rect.contains(45, 90), '(45, 90) is inside without inset.');
    assert.ok(rect.contains(60, 90), '(60, 90) is inside without inset.');
    assert.equal(rect.fill, '#ccc', 'Fill is preserved.');
    assert.equal(rect.stroke, '#111', 'Stroke is preserved.');
    assert.equal(rect.linewidth, 2, 'Linewidth is preserved.');

    QUnit.Utils.addInstanceToTest(assert.test, two);
  });

  QUnit.test('Rectangle path inset 10', function (assert) {
    assert.expect(10);

    var two = new Two({ width: 400, height: 400, autostart: false });
    var rect = makeRectPath(two);
    rect.inset = 10;

    assert.deepEqual(
      [rect.translation.x, rect.translation.y],
      [110, 90],
      'Translation is unchanged by inset.'
    );
    assert.equal(
      dOf(two, rect),
      'M -60 -40 L 60 -40 L 60 40 L -60 40 Z ',
      'Inset d contracts every edge by 10 local units.'
    );
    assert.notOk(rect.contains(45, 90), '(45, 90) is excluded after inset.');
    assert.ok(rect.contains(60, 90), '(60, 90) remains inside.');
    assert.ok(rect.contains(110, 90), '(110, 90) remains inside.');
    assert.notOk(rect.contains(175, 90), '(175, 90) is excluded after inset.');
    assert.equal(rect.fill, '#ccc', 'Fill is preserved.');
    assert.equal(rect.linewidth, 2, 'Linewidth is preserved and not used as the gap.');
    assert.deepEqual(
      rect.vertices.map(function (v) {
        return [v.x, v.y];
      }),
      [
        [-70, -50],
        [70, -50],
        [70, 50],
        [-70, 50],
      ],
      'Stored vertices are not mutated.'
    );
    assert.equal(rect.length, 480, 'Path length stays based on the original vertices.');

    QUnit.Utils.addInstanceToTest(assert.test, two);
  });

  QUnit.test('Irregular path inset 8', function (assert) {
    assert.expect(6);

    var two = new Two({ width: 400, height: 400, autostart: false });
    var irr = makeIrregularPath(two);

    assert.deepEqual(
      [irr.translation.x, irr.translation.y],
      [95, 105],
      'Path is positioned at 95, 105.'
    );
    assert.equal(
      dOf(two, irr),
      'M -65 -25 L 65 -55 L 55 55 L -55 35 Z ',
      'Baseline d matches the original path.'
    );

    irr.inset = 8;
    assert.deepEqual(
      [irr.translation.x, irr.translation.y],
      [95, 105],
      'Translation is unchanged by inset.'
    );
    assert.equal(
      dOf(two, irr),
      'M -55.872339 -18.896129 L 56.032493 -44.720321 L 47.824804 45.564262 L -48.033745 28.135435 Z ',
      'Inset 8 d matches the offset-line intersection result.'
    );
    assert.ok(irr.contains(95, 105), 'Centroid (95, 105) remains inside.');
    assert.notOk(
      irr.contains(35, 85),
      '(35, 85) sat in the removed outer ring and is now excluded.'
    );

    QUnit.Utils.addInstanceToTest(assert.test, two);
  });

  QUnit.test('Inset is measured in screen pixels under scaled groups', function (assert) {
    assert.expect(6);

    var two = new Two({ width: 600, height: 600, autostart: false });
    var group = new Two.Group();
    group.scale = 2;
    group.translation.set(200, 150);
    two.add(group);

    var panel = makeRectPath(two);
    group.add(panel);
    panel.translation.set(110, 90);
    panel.inset = 10;

    assert.equal(
      dOf(two, panel),
      'M -65 -45 L 65 -45 L 65 45 L -65 45 Z ',
      'Screen 10px becomes a 5 unit local inset under scale 2.'
    );
    assert.equal(
      group._renderer.elem.getAttribute('transform'),
      'matrix(2 0 0 2 200 150)',
      'Group transform is unchanged.'
    );
    assert.equal(
      panel._renderer.elem.getAttribute('transform'),
      'matrix(1 0 0 1 110 90)',
      'Path transform is unchanged.'
    );
    assert.notOk(panel.contains(285, 330), 'World point (285, 330) is excluded.');
    assert.ok(panel.contains(300, 330), 'World point (300, 330) is inside.');
    assert.ok(panel.contains(420, 330), 'World point (420, 330) is inside.');

    QUnit.Utils.addInstanceToTest(assert.test, two);
  });

  QUnit.test('Inset 0 restores the original d and save/reload insets once', function (
    assert
  ) {
    assert.expect(7);

    var two = new Two({ width: 400, height: 400, autostart: false });
    var rect = makeRectPath(two);
    var baseline = 'M -70 -50 L 70 -50 L 70 50 L -70 50 Z ';

    rect.inset = 10;
    assert.equal(
      dOf(two, rect),
      'M -60 -40 L 60 -40 L 60 40 L -60 40 Z ',
      'Inset applies before saving.'
    );

    var saved = rect.toObject();
    assert.equal(saved.inset, 10, 'inset is serialized.');
    assert.deepEqual(
      saved.vertices.map(function (v) {
        return [v.x, v.y];
      }),
      [
        [-70, -50],
        [70, -50],
        [70, 50],
        [-70, 50],
      ],
      'Serialized vertices are the original four.'
    );

    var reloaded = Two.Path.fromObject(JSON.parse(JSON.stringify(saved)));
    two.add(reloaded);
    assert.equal(
      dOf(two, reloaded),
      'M -60 -40 L 60 -40 L 60 40 L -60 40 Z ',
      'Reloaded path renders the once-inset d, never inset twice.'
    );
    assert.deepEqual(
      reloaded.vertices.map(function (v) {
        return [v.x, v.y];
      }),
      [
        [-70, -50],
        [70, -50],
        [70, 50],
        [-70, 50],
      ],
      'Reloaded vertices remain the original four.'
    );

    rect.inset = 0;
    assert.equal(
      dOf(two, rect),
      baseline,
      'Setting inset back to 0 restores the baseline d.'
    );
    assert.deepEqual(
      [rect.translation.x, rect.translation.y],
      [110, 90],
      'Translation remains 110, 90.'
    );

    QUnit.Utils.addInstanceToTest(assert.test, two);
  });

  QUnit.test('Inset toggles back and forth without drifting', function (assert) {
    assert.expect(5);

    var two = new Two({ width: 400, height: 400, autostart: false });
    var rect = makeRectPath(two);
    var baseline = 'M -70 -50 L 70 -50 L 70 50 L -70 50 Z ';
    var insetD = 'M -60 -40 L 60 -40 L 60 40 L -60 40 Z ';

    rect.inset = 10;
    assert.equal(dOf(two, rect), insetD, 'First inset applies.');
    rect.inset = 0;
    assert.equal(dOf(two, rect), baseline, 'Inset 0 restores the baseline d.');
    rect.inset = 10;
    assert.equal(
      dOf(two, rect),
      insetD,
      'Re-enabling the inset rewrites the inset d.'
    );
    two.update();
    two.update();
    assert.equal(
      dOf(two, rect),
      insetD,
      'Repeated updates keep the same inset d.'
    );
    assert.deepEqual(
      rect.vertices.map(function (v) {
        return [v.x, v.y];
      }),
      [
        [-70, -50],
        [70, -50],
        [70, 50],
        [-70, 50],
      ],
      'Stored vertices remain the originals through every toggle.'
    );

    QUnit.Utils.addInstanceToTest(assert.test, two);
  });

  QUnit.test('Inset reacts to dynamic ancestor scale changes', function (assert) {
    assert.expect(3);

    var two = new Two({ width: 400, height: 400, autostart: false });
    var group = new Two.Group();
    two.add(group);
    var rect = makeRectPath(two);
    group.add(rect);
    rect.inset = 10;

    group.scale = 1;
    assert.equal(
      dOf(two, rect),
      'M -60 -40 L 60 -40 L 60 40 L -60 40 Z ',
      'Scale 1 gives a 10 unit local inset.'
    );

    group.scale = 2;
    assert.equal(
      dOf(two, rect),
      'M -65 -45 L 65 -45 L 65 45 L -65 45 Z ',
      'Changing the group scale to 2 re-insets using 5 local units.'
    );

    group.scale = 1;
    assert.equal(
      dOf(two, rect),
      'M -60 -40 L 60 -40 L 60 40 L -60 40 Z ',
      'Restoring the group scale restores the 10 unit local inset.'
    );

    QUnit.Utils.addInstanceToTest(assert.test, two);
  });

  QUnit.test('Paths that cannot be polygon-offset ignore the inset', function (
    assert
  ) {
    assert.expect(4);

    var two = new Two({ width: 400, height: 400, autostart: false });

    var open = new Two.Path(
      [
        new Two.Anchor(0, 0),
        new Two.Anchor(100, 0),
        new Two.Anchor(100, 100),
        new Two.Anchor(0, 100),
      ],
      false,
      false,
      false
    );
    two.add(open);
    open.inset = 10;
    assert.equal(
      dOf(two, open),
      'M 0 0 L 100 0 L 100 100 L 0 100 ',
      'Open paths render their original geometry.'
    );

    var circle = two.makeCircle(200, 200, 50);
    var curvedBaseline = dOf(two, circle);
    circle.inset = 10;
    assert.equal(
      dOf(two, circle),
      curvedBaseline,
      'Curved paths fall back to their original d.'
    );
    assert.equal(circle.vertices.length, 4, 'Curved path vertices are untouched.');

    var legacy = makeRectPath(two);
    assert.equal(
      dOf(two, legacy),
      'M -70 -50 L 70 -50 L 70 50 L -70 50 Z ',
      'Old drawings without an inset keep their original d.'
    );

    QUnit.Utils.addInstanceToTest(assert.test, two);
  });
})();
