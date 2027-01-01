/**
 * Turns MediaPipe FaceMesh landmarks into a 128-number description of the eye area.
 *
 * The points are moved, rotated and scaled so both outer eye corners always land
 * in the same place. Without that step the numbers mostly describe where the
 * face is in the frame, not whose face it is.
 */

// Bump when the numbers change meaning. The server rejects other versions.
export const EMBEDDING_VERSION = 2;

const OUTER_CORNERS = [33, 263];
const LEFT_EYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const RIGHT_EYE = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];
const LEFT_BROW = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
const RIGHT_BROW = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];
const LEFT_IRIS = [468, 469, 470, 471, 472];
const RIGHT_IRIS = [473, 474, 475, 476, 477];

const CONTOUR = [...LEFT_EYE, ...RIGHT_EYE, ...LEFT_BROW, ...RIGHT_BROW];
const NEEDED = [...CONTOUR, ...LEFT_IRIS, ...RIGHT_IRIS];

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// The first iris point is the centre, the other four sit on its edge.
const irisRadius = ([centre, ...edge]) =>
  edge.reduce((sum, p) => sum + distance(centre, p), 0) / edge.length;

/**
 * @param {Array<{x: number, y: number}>} keypoints - FaceMesh landmarks in pixels
 * @returns {number[]|null} 128 numbers, or null if the eyes are not fully visible
 */
export const extractIrisEmbedding = (keypoints) => {
  if (NEEDED.some((i) => !keypoints[i])) return null;

  const [left, right] = OUTER_CORNERS.map((i) => keypoints[i]);
  const scale = distance(left, right);
  if (!scale) return null;

  const mid = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
  const cos = (right.x - left.x) / scale;
  const sin = (right.y - left.y) / scale;
  const align = (i) => {
    const dx = (keypoints[i].x - mid.x) / scale;
    const dy = (keypoints[i].y - mid.y) / scale;
    return { x: dx * cos + dy * sin, y: dy * cos - dx * sin };
  };

  const leftIris = LEFT_IRIS.map(align);
  const rightIris = RIGHT_IRIS.map(align);

  return [
    ...CONTOUR.map(align).flatMap((p) => [p.x, p.y]), // 52 points, 104 numbers
    ...leftIris.flatMap((p) => [p.x, p.y]), // 10
    ...rightIris.flatMap((p) => [p.x, p.y]), // 10
    irisRadius(leftIris),
    irisRadius(rightIris),
    distance(leftIris[0], rightIris[0]),
    distance(align(33), align(133)),
  ];
};
