import { Commands } from './path-commands.js';
import { Anchor } from '../anchor.js';

/**
 * @name Two.Utils.getInsetVertices
 * @function
 * @param {Two.Anchor[]} vertices - The render-time anchors of a single closed polygon, plotted with {@link Two.Commands} of move or line.
 * @param {Number} amount - The distance in local coordinates to move every edge toward the polygon's interior.
 * @returns {Two.Anchor[]|null} A new list of anchors describing the inset polygon, or `null` when the vertices don't describe a straight-edged polygon this routine can offset.
 * @description Calculate a polygon inset by shifting every edge inward by `amount` and intersecting adjacent shifted edges. This implements the straight-skeleton style offset used by {@link Two.Path#inset} for straight-edged, closed paths. Curves, arcs and open paths return `null` so callers can fall back to the original geometry.
 */
export function getInsetVertices(vertices, amount) {
  const sourceLength = vertices.length;

  if (!(amount > 0) || sourceLength < 3) {
    return null;
  }

  // Only single-ring, straight-edged polygons can be offset this way.
  // Drop duplicate closing points (e.g. Two.Polygon's extra final anchor)
  // so they don't produce zero-length edges.
  let subpaths = 0;
  const points = [];
  for (let i = 0; i < sourceLength; i++) {
    const vertex = vertices[i];
    const command = vertex.command;
    if (command === Commands.move) {
      subpaths++;
      if (subpaths > 1) {
        return null;
      }
    } else if (command !== Commands.line) {
      return null;
    }

    // A closing anchor duplicates either the point before it (consecutive
    // duplicate) or the first anchor (ring-closing point).
    const comparison = points.length ? points[points.length - 1] : null;
    const ringStart = points.length ? points[0] : null;
    const isDuplicate =
      (comparison &&
        Math.abs(vertex.x - comparison.x) <= 1e-12 &&
        Math.abs(vertex.y - comparison.y) <= 1e-12) ||
      (ringStart &&
        i === sourceLength - 1 &&
        Math.abs(vertex.x - ringStart.x) <= 1e-12 &&
        Math.abs(vertex.y - ringStart.y) <= 1e-12);

    if (!isDuplicate) {
      points.push(vertex);
    }
  }

  const length = points.length;
  if (length < 3) {
    return null;
  }

  // Signed, doubled area. Its sign selects which side of each directed
  // edge faces the interior regardless of winding direction.
  let area2 = 0;
  for (let i = 0; i < length; i++) {
    const a = points[i];
    const b = points[(i + 1) % length];
    area2 += a.x * b.y - b.x * a.y;
  }

  if (area2 === 0) {
    return null;
  }

  const sign = area2 > 0 ? 1 : -1;

  // Build one offset line per edge. Each line is stored as a point on
  // the shifted edge plus its unit direction vector.
  const lines = new Array(length);
  for (let i = 0; i < length; i++) {
    const a = points[i];
    const b = points[(i + 1) % length];

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const edgeLength = Math.sqrt(dx * dx + dy * dy);

    if (!(edgeLength > 0)) {
      return null;
    }

    const ux = dx / edgeLength;
    const uy = dy / edgeLength;

    // Left unit normal of the directed edge, flipped to point inward.
    const nx = -uy * sign;
    const ny = ux * sign;

    lines[i] = {
      x: a.x + nx * amount,
      y: a.y + ny * amount,
      dx: ux,
      dy: uy,
    };
  }

  const relative = vertices[0].relative;
  const result = new Array(length);

  for (let i = 0; i < length; i++) {
    const previous = lines[(i + length - 1) % length];
    const current = lines[i];

    // Intersect previous + t * previous.direction with
    // current + s * current.direction.
    const denominator =
      previous.dx * current.dy - previous.dy * current.dx;

    let x;
    let y;

    if (Math.abs(denominator) <= 1e-12) {
      // Collinear or parallel edges: keep the shifted vertex position.
      x = current.x;
      y = current.y;
    } else {
      const ex = current.x - previous.x;
      const ey = current.y - previous.y;
      const t = (ex * current.dy - ey * current.dx) / denominator;
      x = previous.x + t * previous.dx;
      y = previous.y + t * previous.dy;
    }

    const anchor = new Anchor(
      x,
      y,
      0,
      0,
      0,
      0,
      i === 0 ? Commands.move : Commands.line
    );
    anchor.relative = relative;

    result[i] = anchor;
  }

  return result;
}
