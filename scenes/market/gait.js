// How people get along, shared by whoever paints the poses (paint/people.js) and whoever walks them about (life.js).
// Nobody here is in a hurry unless they have a reason. The plan speaks of paces as people think of them; `calm` says what
// that comes to on the ground, in metres a second: 1.25 is an ordinary errand, and it is a stroll.
export const calm = p => p <= 0.5 ? p * 0.96 : p < 1.6 ? 0.48 + (p - 0.5) * 0.57 : p < 2.1 ? 1.107 + (p - 1.6) * 1.187 : p * 0.81
// Ground covered by one full cycle of the legs, both steps together, in head units (a quarter of a metre), for size 1.
const EASY = { M: 4.5, W: 3.9, G: 4.1, H: 3.7 }, STRIDES = { slow: { M: 3.3, W: 2.9, G: 3.1, H: 2.8 }, brisk: { M: 5.2, W: 4.5 }, over: { M: 3.7, W: 3.5 }, yoke: { M: 3.7, W: 3.5 }, top: { W: 3.6 }, carry: { M: 4.0, W: 3.6 }, push: { M: 4.0 }, run: { M: 7.2, W: 7.2 } }
export const strideOf = (pose, body) => STRIDES[pose]?.[body] ?? EASY[body] ?? 4
// Where in the cycle one foot stands under the body with the other just passing it. Walks begin and end there.
const DUTY = { run: 0.34, brisk: 0.6 }
export const dutyOf = pose => DUTY[pose] ?? 0.64
export const passing = pose => pose === 'stilts' || pose === 'dance' ? 0 : dutyOf(pose) / 2
