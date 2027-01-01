// Synthetic people for testing the matcher. Not real faces: see "Limits" in the README.
let seed = 7;
const rand = (lo, hi) => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return lo + ((hi - lo) * seed) / 2147483648;
};

const LEFT = {
  eye: [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246],
  brow: [70, 63, 105, 66, 107, 55, 65, 52, 53, 46],
  iris: 468,
};
const RIGHT = {
  eye: [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466],
  brow: [300, 293, 334, 296, 336, 285, 295, 282, 283, 276],
  iris: 473,
};

// Shape in pixels, for a face that fills a normal webcam frame.
const person = () => ({
  spacing: rand(150, 200),
  eyeWidth: rand(55, 80),
  eyeHeight: rand(16, 32),
  tilt: rand(-5, 5),
  browHeight: rand(28, 48),
  browArch: rand(4, 16),
  irisRadius: rand(13, 17),
});

// One webcam frame: the head moves, leans and changes distance; landmarks jitter.
const frame = (p, { blink = 1 } = {}) => {
  const x0 = rand(450, 830), y0 = rand(250, 470), lean = rand(-0.15, 0.15), zoom = rand(0.8, 1.2);
  const points = [];
  const put = (i, x, y) => {
    points[i] = {
      x: x0 + zoom * (x * Math.cos(lean) - y * Math.sin(lean)) + rand(-0.8, 0.8),
      y: y0 + zoom * (x * Math.sin(lean) + y * Math.cos(lean)) + rand(-0.8, 0.8),
    };
  };
  for (const [side, map] of [[-1, LEFT], [1, RIGHT]]) {
    const cx = (side * p.spacing) / 2;
    map.eye.forEach((i, k) => {
      const a = (k * Math.PI) / 8; // starts at the outer corner, then along the lower lid
      put(i, cx + (side * Math.cos(a) * p.eyeWidth) / 2,
        (Math.sin(a) * p.eyeHeight * blink) / 2 - Math.cos(a) * p.tilt);
    });
    map.brow.forEach((i, k) => {
      const t = (k % 5) / 4;
      put(i, cx + side * (0.6 - 1.2 * t) * p.eyeWidth,
        -p.browHeight - Math.sin(Math.PI * t) * p.browArch + (k > 4 ? 8 : 0));
    });
    [[0, 0], [1, 0], [0, -1], [-1, 0], [0, 1]].forEach(([dx, dy], k) =>
      put(map.iris + k, cx + dx * p.irisRadius, dy * p.irisRadius));
  }
  return points;
};

module.exports = { person, frame };
