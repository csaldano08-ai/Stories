// Key poses (degrees; see rig.js for axis conventions). Blend them with mixPose() for animation.
export const POSES = {
  stand: { shL: [2, 0, 8], shR: [2, 0, 8], elL: [-14], elR: [-14], hipL: [0, 0, 3], hipR: [0, 0, 3], handL: { curl: .3 }, handR: { curl: .3 } },

  // Milo: theatrical presenter — weight on the left leg, right arm opens to the audience
  miloPresent: {
    pelvis: [0, 6, 3], spine: [-3, 6, -2], chest: [-2, 6, -1], neck: [0, -6, 0], head: [-5, -12, 5],
    shR: [-32, -20, 34], elR: [-48], wrR: [-10, 0, 0], handR: { curl: .06, spread: .45, thumb: 0 },
    shL: [6, 0, 12], elL: [-26], handL: { curl: .4 },
    hipL: [-2, 0, 5], hipR: [5, -8, 1], knL: [3], knR: [9], anR: [-4, 0, 0],
    tail: { base: [-118, 0, 10], curl: 14, s: 10, side: 2 },
  },
  // Milo: index raised — "ecco!"
  miloPoint: {
    pelvis: [0, -4, -2], spine: [-4, -4, 2], chest: [-3, -4, 0], head: [-10, 8, -4],
    shL: [-150, 10, 12], elL: [-22], wrL: [0, 0, 0], handL: { curl: .95, point: 1, thumb: .9 },
    shR: [4, 0, 12], elR: [-18], handR: { curl: .35 },
    hipL: [3, 0, 2], hipR: [-3, 0, 5], knL: [8],
    tail: { base: [-122, 0, -8], curl: 12, s: -12, side: -2 },
  },
  // Milo: open welcome, both arms out
  miloWelcome: {
    spine: [-5, 0, 0], chest: [-4, 0, 0], head: [-8, -4, 2],
    shL: [-30, -30, 38], elL: [-62], wrL: [0, 0, 20], handL: { curl: .08, spread: .45, thumb: 0 },
    shR: [-30, -30, 38], elR: [-62], wrR: [0, 0, 20], handR: { curl: .08, spread: .45, thumb: 0 },
    hipL: [0, 0, 7], hipR: [0, 0, 7],
    tail: { base: [-115, 0, 4], curl: 15, s: 6 },
  },

  // Paco: bouncy, curious — leaning in, one hand up with spread fingers
  pacoHello: {
    pelvis: [0, -8, -3], spine: [6, -6, 3], chest: [4, -4, 2], neck: [4, 6, 0], head: [-14, 14, -10],
    shL: [-40, 0, 62], elL: [-75], wrL: [0, 0, 0], handL: { curl: 0, spread: .55, thumb: 0 },
    shR: [10, 0, 14], elR: [-30], handR: { curl: .4 },
    hipL: [-4, 0, 6], hipR: [4, 0, 4], knL: [5], knR: [10],
    tail: { base: [-104, 0, -14], curl: 8, s: 16, side: -4 },
  },
  // Paco: thinking, hand to chin
  pacoThink: {
    spine: [4, 6, 0], chest: [3, 4, 0], head: [4, -8, 10],
    shR: [-50, 0, 14], elR: [-128], wrR: [10, 0, 0], handR: { curl: .7, point: .6, thumb: .5 },
    shL: [-12, 0, 22], elL: [-90], handL: { curl: .6 },
    hipL: [0, 0, 3], hipR: [-6, 10, 6], knR: [6],
    tail: { base: [-108, 0, 12], curl: 10, s: -10, side: 4 },
  },
  // Paco: big shrug
  pacoShrug: {
    spine: [-3, 0, 0], chest: [-3, 0, 0], head: [-6, 0, 12],
    shL: [-10, 0, 40], elL: [-95], wrL: [0, 0, 0], handL: { curl: .05, spread: .45, thumb: 0 },
    shR: [-10, 0, 40], elR: [-95], handR: { curl: .05, spread: .45, thumb: 0 },
    hipL: [0, 0, 5], hipR: [0, 0, 5],
    tail: { base: [-110, 0, 0], curl: 12, s: 12 },
  },
};
