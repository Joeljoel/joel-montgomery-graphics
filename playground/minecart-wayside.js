// Ride-only wayside sound: places the cart passes and the iron under it.
// Every cue is a bounded one-shot keyed to a survey metre. No beds, no timers.
export const waysideSamples = [
  'astra_pickaxe_echo', 'astra_falls', 'astra_hoist', 'astra_seep', 'astra_timber_creak',
  'rail_click_a', 'rail_click_b', 'trestle_knock', 'wood_groan', 'cart_rattle'
];
// Restore the normalized cues at their original bed levels, accounting
// for the .882 gain of the existing wheel bus below threshold.
const kinds = {
  pick: { names: ['astra_pickaxe_echo'], gain: .157, reach: 16 },
  falls: { names: ['astra_falls'], gain: .116, reach: 20 },
  chug: { names: ['astra_hoist'], gain: .134, reach: 13 },
  drip: { names: ['astra_seep'], gain: .061, reach: 9 },
  creak: { names: ['astra_timber_creak'], gain: .136, reach: 6 },
  groan: { names: ['wood_groan'], gain: .12 },
  rattle: { names: ['cart_rattle'], gain: .10 }
};
// [cue metre, kind, source metre, source offset]. Positive offsets are rider's
// right. Sources mirror minecart-geometry.js. Kinds without one ride the cart.
export const places = [
  // Beyond the loading stages at 53, 969 and 1519.
  [18, 'pick', 53, -14], [36, 'pick', 53, -14], [54, 'pick', 53, -14],
  [936, 'pick', 969, 14], [962, 'pick', 969, 14], [984, 'pick', 969, 14],
  [1482, 'pick', 1519, -14], [1508, 'pick', 1519, -14],
  // Falling water, including the pool chamber, the rift and the tram gorge.
  [100, 'falls', 120, -23], [296, 'falls', 312, -23], [590, 'falls', 600, -23],
  [1110, 'falls', 1128, -15], [1308, 'falls', 1312, 12], [1750, 'falls', 1768, -19],
  [1810, 'falls', 1816, -19], [1950, 'falls', 1968, 23], [2456, 'falls', 2472, -23],
  [2892, 'falls', 2904, -23], [3008, 'falls', 3024, 23],
  // Flooded cuts at both sumps, the pool and the rift.
  [384, 'drip', 390, 2], [398, 'drip', 403, -2], [1118, 'drip', 1124, -7],
  [1136, 'drip', 1141, -4], [1322, 'drip', 1326, 8], [2586, 'drip', 2592, -2], [2602, 'drip', 2607, 2],
  // Mills at 240 and 2040, crusher, flywheel compressor, headframe.
  [226, 'chug', 240, -22], [574, 'chug', 586, 10.4], [2022, 'chug', 2040, -22],
  [2262, 'chug', 2284, 5.5], [2774, 'chug', 2781, 12.8],
  // Single timber sets in the bores, one of them in the lights-out run.
  [434, 'creak', 440, -2.9], [746, 'creak', 752, 2.9], [826, 'creak', 832, -2.9],
  [882, 'creak', 888, 2.9], [1210, 'creak', 1216, -2.9], [1378, 'creak', 1384, 2.9],
  [1658, 'creak', 1664, -2.9], [2378, 'creak', 2384, 2.9], [2626, 'creak', 2632, -2.9],
  // The cart's weight on tall trestles, clear of each jump and landing.
  [206, 'groan'], [308, 'groan'], [662, 'groan'], [1764, 'groan'], [1838, 'groan'],
  [2196, 'groan'], [2848, 'groan'], [2974, 'groan'],
  // Loose hardware as the floor drops into a plunge.
  [446, 'rattle'], [838, 'rattle'], [1688, 'rattle'], [2644, 'rattle']
];
// Open bents at least 5.5 m tall, every twelve metres on the same marks as the joints.
export const trestles = [
  [132, 204], [264, 312], [540, 684], [1740, 1872], [1932, 1992], [2064, 2088],
  [2136, 2220], [2316, 2388], [2472, 2508], [2544, 2568], [2724, 2868], [2904, 2976]
];
const maxLive = 5;

export function createWayside(ctx, rail, voice) {
  const live = new Map(), reached = new WeakMap();

  function hear(place, r) {
    const { gain, reach } = kinds[place[1]], [, , s, x] = place;
    if (s === undefined) return { gain };
    const away = Math.hypot(s - r.s, x, 3);
    return { gain: gain * Math.min(1, reach / away), pan: .75 * x / away };
  }
  // A cue never interrupts another. With no room or no sample it is dropped.
  function play(key, name, rate, { gain, pan }, place) {
    if (live.has(key) || live.size >= maxLive) return;
    const v = voice(name, gain, rate, 0, false, () => live.delete(key), { pan, under: true });
    if (v) live.set(key, Object.assign(v, { place, level: gain, side: v.side, at: pan }));
  }
  // Furthest metre of this ride, kept through mute, faults and retries, so a
  // place already passed stays passed.
  function advance(before, r) {
    const from = Math.max(reached.get(r) ?? before.s, before.s);
    reached.set(r, Math.max(from, r.s));
    return from;
  }
  function pass(before, from, r) {
    const step = r.s - before.s;
    if (step <= 0 || step > 6) return;
    const grounded = !before.air && !r.air && rail.rails(r.s).includes(r.lane);
    places.forEach((place, i) => {
      if (!(from < place[0] && r.s >= place[0])) return;
      if (place[2] === undefined && !grounded) return;
      const { names } = kinds[place[1]];
      play(i, names[i % names.length], .94 + (i * 5 % 7) * .02, hear(place, r), place);
    });
    if (!grounded) return;
    // Front axle only, layered on some of the existing joints.
    const k = Math.max(0, Math.min(1, (r.speed - 17) / 30));
    const index = Math.floor((r.s + .65) / 12), metre = index * 12;
    if (index > 0 && before.s + .65 < metre) {
      const which = index * 7 % 5;
      if (which < 3) play('click', which < 2 ? 'rail_click_a' : 'rail_click_b',
        .95 + index % 4 * .03, { gain: .04 + .03 * k });
      if (!(index % 2) && trestles.some(([a, b]) => metre >= a && metre <= b))
        play('knock', 'trestle_knock', .93 + index % 5 * .03, { gain: .06 + .04 * k });
    }
    // Wheels through the switch points and the closing frog.
    for (const e of rail.turnouts) for (const mark of [e.at - 64, e.join])
      if (before.s < mark && r.s >= mark) play('click', 'rail_click_b', .88, { gain: .08 });
  }
  // Keep each source where it stands while the cart moves by.
  function follow(r) {
    const now = ctx.currentTime;
    for (const v of live.values()) {
      const to = r.phase === 'run' ? v.place ? hear(v.place, r) : null : { gain: 0 };
      if (!to) continue;
      if (Math.abs(to.gain - v.level) > .004) v.amp.gain.setTargetAtTime(v.level = to.gain, now, .06);
      if (v.side && to.pan !== undefined && Math.abs(to.pan - v.at) > .03)
        v.side.pan.setTargetAtTime(v.at = to.pan, now, .05);
    }
  }
  function silence() {
    for (const v of live.values()) v.stop();
    live.clear();
  }
  return { advance, pass, follow, silence };
}
