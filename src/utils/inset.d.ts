declare module 'two.js/src/utils/inset' {
  import { Anchor } from 'two.js/src/anchor';
  /**
   * @name Two.Utils.getInsetVertices
   * @function
   * @param {Two.Anchor[]} vertices - The render-time anchors of a single closed polygon, plotted with move or line commands.
   * @param {Number} amount - The distance in local coordinates to move every edge toward the polygon's interior.
   * @returns {Two.Anchor[]|null} A new list of anchors describing the inset polygon, or `null` when the vertices don't describe a straight-edged polygon this routine can offset.
   * @description Calculate a polygon inset by shifting every edge inward by `amount` and intersecting adjacent shifted edges. Used by {@link Two.Path#inset} for straight-edged, closed paths. Curves, arcs and open paths return `null` so callers can fall back to the original geometry.
   */
  export function getInsetVertices(
    vertices: Anchor[],
    amount: number
  ): Anchor[] | null;
}
