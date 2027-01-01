// Canyon cart Foley on the game's effects bus. Simulation owns all cue edges.
import { createWayside, waysideSamples } from './minecart-wayside.js?astra=1';
const assetURL = name => new URL('./minecart-sfx/' +
  (name.startsWith('astra_') ? name + '.wav?v=1' : 'minecart_' + name + '.wav'), import.meta.url);
const preload = [
  'astra_coupler', 'astra_rail_wheels', 'astra_cavern_wind', 'astra_lean_grind',
  'astra_spring_release', 'astra_rail_landing', 'astra_branch_landing', 'astra_points',
  'smash_hit_wood', 'smash_hit_iron', 'smash_hit_raider', 'switch_clunk', 'fall', 'derail_screech', 'wobble_chatter_loop',
  'wobble_groan', 'save_slam', 'hit_bar', 'hit_strike', 'raider_knockoff', 'raider_leap', 'raider_land',
  'astra_low_beam', 'astra_boarding_lunge', 'astra_rival_cart', 'astra_chassis_punch', 'astra_rival_tumble',
  'crash_tumble', 'smash_jump', 'smash_land_a',
  ...waysideSamples,
  // Finale only. Last in the queue, so every ride sound still loads first.
  'astra_fight_rail_impact', 'finale_board', 'finale_blow_a', 'finale_blow_b', 'finale_ram', 'astra_station_flyby',
  'finale_grab', 'finale_shove_b', 'finale_wrestle', 'finale_strain_a', 'finale_strain_b', 'finale_strain_c',
  'finale_squeal', 'finale_sparks', 'finale_fracture', 'finale_breach', 'finale_lever', 'finale_hook',
  'astra_visor_focus', 'astra_scramble', 'astra_wall_approach', 'astra_wall_collapse', 'astra_stand_up'
];
// Opus comparison was rendered through the .45 game master. Keep its
// fight/brake multipliers and the audition's common output trim.
const shared = 10 ** (-2.8 / 20), fight = 1.2 * shared, brake = 1.1 * shared;
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
// Web Audio time constants. A step covers about 90% of its travel in 2.3 tau.
const contactFades = {
  shoe: { attack: .025, release: .014 },
  roll: { attack: .024, release: .029 },
  grind: { attack: .052, release: .093 },
  wobble: { attack: .048, release: .083 }
};
const crossed = (before, after, mark) => before < mark && after >= mark;
const maxShots = 9;
const TRIM = .6;
// The render's .34 s impact minus the measured leading trim.
const crashImpactOffset = .34 - 1487 / 44100;
// Film second at which this run's cart is abreast of the platform lens. Entry
// speed moves it a little, so solve the run's own travel once.
let passRun, passAt;
function abreast(q, rail, crash) {
  if (q === passRun) return passAt;
  passRun = q; passAt = 2.526;
  if (q.travel) {
    const metre = rail.end - crash.stationBack - 1.1;
    let lo = 1, hi = 4;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (q.travel(mid).s < metre) lo = mid; else hi = mid; }
    if (hi < 3.9) passAt = hi;
  }
  return passAt;
}

export function createMinecartSfx(ctx, bus, rail, crash, enabled, fetcher = fetch) {
  const buffers = new Map();
  // Rail beds and scenery share a compressor. Direct transients and the
  // film bypass it. Both paths still feed the player's Sound control.
  const mix = ctx.createGain(), beds = ctx.createGain(), limiter = ctx.createDynamicsCompressor?.();
  beds.connect(mix);
  if (limiter) {
    for (const [key, value] of [['threshold', -9], ['knee', 6], ['ratio', 12], ['attack', .003], ['release', .14]])
      limiter[key].value = value;
    // The node adds about 3.4 dB of makeup. Trim it so the bus stays under
    // full scale: nothing after it limits, and the score needs its room.
    const trim = ctx.createGain();
    trim.gain.value = TRIM;
    mix.connect(limiter);
    limiter.connect(trim);
    trim.connect(bus);
  } else mix.connect(bus);
  // Cart strikes skip that limiter, which held them level with the rail bed.
  // Their gains are set against the clips' fixed peaks to leave the score room.
  const DIRECT = { direct: true };
  // Astra gains undo the individual .84 peak exports, apply the original
  // 1.42 master and shared trim, then compensate the downstream .45 master.
  // Hoist and final rail impact also undo .8 encoding trim for EQ headroom.
  const astra = (name, slot, gain, priority, pan) =>
    shot('astra_' + name, slot, gain, priority, 1, 0, { direct: true, dip: null, pan });
  let film = false, ducked = false, lastBlow = null;
  const loops = new Map();
  const shots = new Map();
  // Its own small voice budget: scenery can never take a gameplay cue's slot.
  const wayside = createWayside(ctx, rail, voice);
  let loading = 0, nextAsset = 0, nextLoadAt = 0;
  let breach = null, run, previous;

  // Only scope (one call per frame) starts work. A late decode can only fill the cache.
  function warm() {
    if (loading >= 3 || nextAsset >= preload.length || ctx.currentTime < nextLoadAt) return;
    const name = preload[nextAsset++];
    loading++;
    Promise.resolve().then(() => fetcher(assetURL(name))).then(response => {
      if (!response.ok) throw Error('Minecart sample unavailable');
      return response.arrayBuffer();
    }).then(data => ctx.decodeAudioData(data)).then(buffer => {
      if (buffer.duration > 0) buffers.set(name, buffer);
    }).catch(() => {}).finally(() => {
      loading--;
      nextLoadAt = ctx.currentTime + .012;
    });
  }

  function voice(name, gain, rate, offset, loop, ended, { pan, under, direct } = {}) {
    const buffer = buffers.get(name);
    if (!buffer || offset >= buffer.duration) return;
    const source = ctx.createBufferSource(), amp = ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    amp.gain.value = gain;
    const side = pan !== undefined && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    source.connect(amp);
    const out = loop || under ? beds : film || direct ? bus : mix;
    if (side) { side.pan.value = pan; amp.connect(side); side.connect(out); }
    else amp.connect(out);
    function disconnect() {
      source.onended = null;
      for (const node of [source, amp, side]) node?.disconnect();
    }
    source.onended = () => { disconnect(); ended(); };
    try {
      source.start(ctx.currentTime, offset);
    } catch {
      disconnect();
      return;
    }
    return {
      source, amp, side,
      stop() {
        disconnect();
        source.stop();
      }
    };
  }

  function cut(bank, key) {
    const v = bank.get(key);
    if (v) {
      v.stop();
      bank.delete(key);
    }
  }
  function silence() {
    lastBlow?.stop();
    lastBlow = null;
    quiet();
  }
  function quiet() {
    for (const key of loops.keys()) cut(loops, key);
    for (const key of shots.keys()) cut(shots, key);
    wayside.silence();
    breach = null;
    if (ducked) {
      const now = ctx.currentTime;
      beds.gain.cancelScheduledValues(now);
      beds.gain.setValueAtTime(1, now);
      ducked = false;
    }
  }
  // The death screen stops the ride on the frame of the last hit. Everything
  // else ends there, but that one blow rings out. Pause and mute still cut it.
  function stop() {
    quiet();
    run = previous = null;
    film = false;
  }
  function shot(name, slot, gain, priority, rate = 1, offset = 0, shape) {
    if (!enabled() || !buffers.has(name)) return false;
    const active = shots.get(slot);
    if (active?.priority > priority) return false;
    if (!active && shots.size >= maxShots) {
      const lowest = [...shots].reduce((a, b) => a[1].priority <= b[1].priority ? a : b);
      if (lowest[1].priority > priority) return false;
      cut(shots, lowest[0]);
    }
    cut(shots, slot);
    const v = voice(name, gain, rate, offset, false, () => shots.delete(slot), shape);
    if (!v) return false;
    const dip = shape?.dip === undefined ? [.58, .13, .11] : shape.dip;
    if (dip && !film && priority >= 3 && gain >= .7) {
      const now = ctx.currentTime;
      beds.gain.cancelScheduledValues?.(now);
      beds.gain.setTargetAtTime(dip[0], now, .008);
      beds.gain.setTargetAtTime(1, now + dip[1], dip[2]);
      ducked = true;
    }
    v.priority = priority;
    v.at = ctx.currentTime;
    shots.set(slot, v);
    return true;
  }
  function loop(name, gain, rate, fade, sample = name, shape) {
    let v = loops.get(name);
    if (!v && gain > .001) {
      v = voice(sample, 0, rate, 0, true, () => loops.delete(name), shape);
      if (v) loops.set(name, v);
    }
    if (!v) return;
    const now = ctx.currentTime;
    if (v.side && shape?.pan !== undefined && Math.abs((v.pan ?? 9) - shape.pan) > .03)
      v.side.pan.setTargetAtTime(v.pan = shape.pan, now, .04);
    if (v.gain === undefined || Math.abs(gain - v.gain) >= .004 || (gain === 0 && v.gain !== 0)) {
      const tau = typeof fade === 'number' ? fade : gain > (v.gain ?? 0) ? fade.attack : fade.release;
      v.gain = gain;
      v.amp.gain.setTargetAtTime(gain, now, tau);
    }
    if (v.rate === undefined || Math.abs(rate - v.rate) >= .004) {
      v.rate = rate;
      v.source.playbackRate.setTargetAtTime(rate, now, .06);
    }
  }

  // Crash clips carry their own rumble. A new strike lets go of an older one's
  // tail instead of stacking on it or clicking it off, so peaks never pile up.
  function letGo(slot, tau = .02) {
    const v = shots.get(slot);
    if (!v) return;
    const now = ctx.currentTime, out = slot + ' tail';
    cut(shots, out);
    shots.delete(slot);
    shots.set(out, v);
    v.priority = -1;
    v.source.onended = () => { if (shots.get(out) === v) shots.delete(out); v.stop(); };
    v.amp.gain.setTargetAtTime(0, now, tau);
    v.source.stop(now + tau * 7);
  }
  const age = slot => shots.has(slot) ? ctx.currentTime - shots.get(slot).at : Infinity;
  // Faster carts hit harder. Level only: the contact itself is the simulation's.
  const force = r => .8 + .2 * clamp((r.speed - 17) / 21);

  // One blow per contact the simulation reports, on every heart.
  function blow(r, fatal) {
    const kind = r.hitKind;
    letGo('impact');
    letGo('landing', .006);
    letGo('launch', .006);
    const hit = shot(kind === 'raider' ? 'smash_hit_raider' : kind === 'beam' ? 'smash_hit_wood' : 'smash_hit_iron', 'impact', .96 * force(r), 5, 1, 0, DIRECT) ||
      shot(kind === 'raider' ? 'hit_strike' : 'hit_bar', 'impact', 1.45, 5, 1, 0, DIRECT);
    if (hit && fatal) {
      const v = shots.get('impact');
      shots.delete('impact');
      lastBlow = v;
      v.source.onended = () => { if (lastBlow === v) lastBlow = null; v.stop(); };
    }
    return hit;
  }

  function releaseGroan() {
    const v = shots.get('groan');
    if (!v) return;
    const now = ctx.currentTime;
    v.amp.gain.setTargetAtTime(0, now, .045);
    // Keep its slot occupied until the tail ends, including on a rapid re-lean.
    v.source.stop(now + .2);
  }

  function running(before, r, signal, canReplaceHurt) {
    // The spring sample already has an attack. Trigger when the wheels
    // actually lift, not on a buffered button or a rejected preload.
    if (r.air && !before.air) {
      astra('spring_release', 'launch', .464, 3) || shot('smash_jump', 'launch', .5, 3, 1, 0, DIRECT);
    }
    if (!r.air && before.air) {
      const last = r.s >= rail.breaks.at(-1).resume;
      const name = last ? 'fight_rail_impact' : before.target ? 'branch_landing' : 'rail_landing';
      const gain = last ? 1.19 : before.target ? .748 : .782;
      astra(name, 'landing', gain * (age('impact') < .3 ? .3 : 1), 4) ||
        shot('smash_land_a', 'landing', .8, 4, 1, 0, DIRECT);
    }
    if (before.lane && !r.lane) astra('points', 'switch', .356, 3);
    if (r.duck && !before.duck) astra('low_beam', 'beam', .265, 2);
    if (crossed(before.s, r.s, rail.end - crash.lead - 18)) astra('rival_cart', 'rival', .377, 2, .28);
    for (const s of rail.buffers) if (crossed(before.s, r.s, s - 1) && !r.lane && r.lift < .83) {
      letGo('landing', .006);
      letGo('launch', .006);
      letGo('impact');
      if (shot('smash_hit_wood', 'slam', .9, 4, 1, 0, DIRECT) || shot('hit_bar', 'slam', 1.3, 4, .8, 0, DIRECT)) breach = r.elapsed;
    }

    if (r.held < before.held) releaseGroan();
    for (const beat of [1.6, 2.3]) {
      if (crossed(before.held, r.held, beat)) shot('wobble_groan', 'groan', .8, 2, beat === 1.6 ? 1 : .88);
    }
    if (r.saveRock && crossed(before.saveTime, r.saveRock.time, .155)) {
      shot('save_slam', 'movement', Math.min(1.1, .55 + Math.abs(r.saveRock.roll) * 1.7), 3);
    }

    const enemy = r.enemy, same = enemy && enemy === before.enemy;
    if (enemy && !same) astra('rival_cart', 'rival', .377, 2, enemy.event.side * .28);
    if (enemy?.air && (!same || !before.enemyAir)) {
      astra('boarding_lunge', 'raider', .409, 3, enemy.event.side * .22) || shot('raider_leap', 'raider', .55, 3);
    }
    if (same && enemy.out && !before.enemyOut) {
      if (enemy.spun) {
        astra('chassis_punch', 'strike', .873, 4, enemy.event.side * .16);
        astra('rival_tumble', 'depart', .264, 3, enemy.event.side * .24);
      } else if (enemy.evaded) shot('raider_knockoff', 'raider', .5, 4, .92);
    }
    // advance() records the contact that won this tick, including when a
    // boarder slips and the cart hits a set at the same metre.
    if (signal === 'hit') return blow(r, !canReplaceHurt);
    return false;
  }

  // Finale beats. The performance is keyed in pose time, so invert the film's
  // own acting() map once instead of copying screen times.
  let beats = null;
  function finale() {
    if (beats) return beats;
    const pose = key => {
      let lo = 0, hi = crash.duration;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        if (crash.acting(mid) < key) lo = mid; else hi = mid;
      }
      return hi;
    };
    // [film second, sample, slot, gain, priority, rate, pan]
    return beats = [
      // One sound per contact. The glove jabs use stage seconds and carry
      // a short arm movement ahead of the hit, so they start that much early.
      [1.16 - 0.055, 'finale_blow_a', 'fist', .76, 4],                // left into the faceplate
      [pose(1.36), 'finale_wrestle', 'wrestle', .8, 3],
      [1.52 - 0.055, 'finale_blow_b', 'fist', .74, 4],                 // right, skids off the grille
      [pose(1.56), 'finale_ram', 'counter', .72, 4],                    // hull to hull, back into the boards
      [2.28 - 0.055 / .9, 'finale_blow_a', 'fist', .62, 4, .9, -.6],  // seen from the platform
      [2.96, 'finale_ram', 'counter', .44, 3, 1.14],                  // second lunge, gone before the hook
      [pose(1.99), 'finale_grab', 'grapple', .62, 3, 1.245], // fading as the hook takes over
      [crash.release, 'finale_hook', 'grapple', 1.06, 4, 1],          // chosen layered armour hit
      [pose(5.72), 'finale_grab', 'grapple', .64, 3, 1.24],
      // The pawl engages as the shoes bite. Leave the authored slips
      // on their own voices so the kick and return can ring through.
      [pose(5.85), 'finale_strain_a', 'strain', 1, 3],
      [pose(6.03), 'switch_clunk', 'pawl', .60, 3, 1.18],
      [pose(7.24), 'finale_strain_b', 'strain', .98, 3],
      [pose(7.42), 'switch_clunk', 'pawl', .65, 3, 1.04],
      [pose(8.04), 'finale_strain_c', 'link', .93, 3],
      [pose(8.97), 'switch_clunk', 'pawl', .69, 3, .96],
      [crash.dropAt + .49, 'finale_lever', 'lever', .3, 2, 1, .35],
      [crash.release + .46, 'astra_visor_focus', 'focus', .184, 2],
      [crash.dropAt - .25, 'astra_wall_approach', 'approach', .295, 3],
      [crash.dropAt + .4, 'astra_scramble', 'escape', .432, 3],
      [crash.launchAt - .22, 'astra_spring_release', 'launch', .556, 3],
      [crash.wake + .88, 'astra_stand_up', 'rise', .261, 2],
      [crash.wake - .17, 'astra_hoist', 'hoist', .114, 1],
      [crash.wake + .16, 'astra_pickaxe_echo', 'pick', .05, 1]
    ];
  }
  // Same keys as brakePose() in canyon-crash-direction.js.
  function brakeLoad(t) {
    if (t >= crash.snap) return 0;
    const u = crash.acting(t), hold = (a, b, c, d) => crash.ease(a, b, u) * (1 - crash.ease(c, d, u));
    const tension = .5 * hold(5.85, 6.32, 6.53, 6.72) + .85 * hold(7.24, 7.71, 7.87, 8.11) + crash.ease(8.9, 9.21, u);
    return Math.max(tension, .34 * hold(8.04, 8.57, 8.89, 9.19));
  }

  function cinematic(before, r) {
    const q = r.crash, t = q.t, from = before.t;
    film = true;
    if (q.skip || q.done) { silence(); return; }
    if (before.phase !== 'crash') for (const key of shots.keys()) if (key !== 'rival' && key !== 'landing') cut(shots, key);
    if (q.air > 0 && crossed(from, t, q.air)) {
      astra('fight_rail_impact', 'landing', 1.19, 4) || shot('smash_land_a', 'landing', .92, 4);
    }
    if (crossed(from, t, crash.pounce)) shot('raider_leap', 'raider', .38 * fight, 3);
    if (crossed(from, t, crash.land)) {
      letGo('raider', .008);
      shot('finale_board', 'raider', .76 * fight, 4) || shot('raider_land', 'raider', .68, 3);
    }
    // The stereo sweep already travels across the station.
    if (crossed(from, t, abreast(q, rail, crash) - .318)) astra('station_flyby', 'flyby', .71, 4);
    if (crossed(from, t, 3.34)) letGo('counter', .02);
    if (crossed(from, t, crash.release)) {
      shot('raider_knockoff', 'raider', .33 * fight, 4);
    }
    if (crossed(from, t, crash.snap)) {
      letGo('link', .006);
      shot('finale_fracture', 'switch', .98 * brake, 5) || shot('switch_clunk', 'switch', .26, 3);
    }
    if (crossed(from, t, crash.impact - 1e-9)) {
      silence();
      // The old cue covers for a sample that never arrived. It opens with a
      // pre-impact rattle: skip that, the bumper impact is the sync point.
      astra('wall_collapse', 'impact', 1.54, 5) || shot('finale_breach', 'impact', 1, 5) ||
        shot('crash_tumble', 'impact', .55, 5, 1, crashImpactOffset);
    }
    for (const [at, name, slot, gain, priority, rate, pan] of finale())
      if (crossed(from, t, at)) {
        if (name.startsWith('astra_')) {
          shot(name, slot, gain, priority, 1, 0, DIRECT);
        } else if (name === 'finale_hook') {
          shot(name, slot, gain * fight, priority, rate, .024, { pan }) ||
            shot('finale_shove_b', slot, .56, priority, 1.18);
        } else {
          if (slot === 'fist' || slot === 'counter') letGo(slot, .012);
          shot(name, slot, gain * (at < crash.release ? fight : brake), priority, rate, 0, { pan });
        }
      }
  }

  function snapshot(r) {
    return {
      phase: r.phase, s: r.s, air: r.air, age: r.age, lane: r.lane, target: r.target,
      duck: r.duck || 0,
      held: r.held, saveTime: r.saveRock?.time ?? 0,
      enemy: r.enemy, enemyAir: r.enemy?.air, enemyOut: r.enemy?.out,
      t: r.crash?.t ?? 0
    };
  }
  function scope(near, r) {
    if (r !== run) {
      stop();
      if (r && lastBlow) silence();
      run = r;
      previous = r && snapshot(r);
    }
    if (!enabled()) { silence(); return; }
    if (near || r) warm();
    if (!r || (r.phase !== 'run' && r.phase !== 'crash')) return;
    if (r.crash && (r.crash.t >= crash.impact - 1e-9 || r.crash.skip || r.crash.done)) return;
    wayside.follow(r);
    const air = r.crash ? r.crash.air > r.crash.t : !!r.air;
    const aperture = rail.aperture(r.s);
    const moving = clamp(r.speed / 12);
    const grounded = !air && (r.crash || rail.rails(r.s).includes(r.lane));
    // No restart at the film cut. The wheels thin in flight while cavern
    // air follows velocity and exposure. Rail contact ends at the bumper.
    const bed = 1 / (limiter ? 1.47 * TRIM : 1);
    const speed = r.speed / 38, tip = r.crash ? 0 : r.tip || 0;
    const load = ease(Math.abs(tip) / rail.tilt);
    loop('astra_rail_wheels', .329 * Math.sqrt(speed) * (grounded ? 1 : .14) * bed,
      .68 + .32 * speed, contactFades.roll);
    loop('astra_cavern_wind', .112 * (.00126 + (.0028 + .0038 * aperture) * speed) / .00786 * bed,
      .9 + .1 * speed, .14);
    loop('astra_lean_grind', .206 * load * moving * (grounded ? 1 : .14) * bed,
      .82 + .28 * speed, contactFades.grind, 'astra_lean_grind', { pan: Math.sign(tip) * .36 });
    const sway = r.phase === 'run' ? clamp((r.held - 1.06) / 1.8) : 0;
    const chatter = grounded ? moving * (.4 + .6 * Math.sqrt(sway)) * ease(sway / .14) : 0;
    loop('wobble_chatter_loop', chatter, .85 + .45 * sway, r.crash ? .018 : contactFades.wobble);
    if (r.crash) {
      // Film clock and pose drive these two, so they rejoin in place after a pause.
      const t = r.crash.t, load = brakeLoad(t);
      const away = clamp((t - crash.snap) / (crash.impact - crash.snap));
      // Pitch climbs with shoe pressure. Give the leading edge of
      // each pull a hotter crackle, leaving room for the lever at rest.
      const rise = Math.max(0, load - brakeLoad(t - .125));
      const judder = .92 + .08 * Math.sin(crash.acting(t) * 53);
      const squeal = 1.02 * Math.sqrt(load) * judder;
      loop('finale_squeal', grounded ? squeal * bed * brake : 0, .72 + .59 * load, contactFades.shoe);
      const spit = t < crash.snap ? Math.min(1.06, .64 * load + 2.38 * rise)
        : (.16 + .5 * away ** 1.3) * (.82 + .18 * Math.sin(29 * t + 3 * Math.sin(11 * t)));
      loop('finale_sparks', grounded ? spit * bed * brake : 0, .86 + .4 * Math.max(away, .4 * load), .02);
    }
  }

  function tick(r, signal, canReplaceHurt = true) {
    if (r !== run) scope(false, r);
    const before = previous;
    // Record even silent ticks. A cue skipped during mute or decode never plays late.
    previous = snapshot(r);
    const reached = wayside.advance(before, r);
    if (!enabled()) { silence(); return false; }
    if (signal === 'retry') {
      silence();
    } else if (r.phase === 'board' && crossed(before.age, r.age, r.board.contact)) {
      astra('coupler', 'coupler', .597, 3);
    } else if (r.phase === 'fault' && before.phase !== 'fault') {
      const bufferAge = breach === null ? Infinity : r.elapsed - breach;
      silence();
      shot(r.reason === 'derail' ? 'derail_screech' : 'fall', 'impact', 1.2, 5);
      // Straight through a rail buffer: its boards go with the fall.
      if (r.reason === 'gap' && bufferAge < .4)
        shot('smash_hit_wood', 'slam', .9, 4, 1, bufferAge, DIRECT) || shot('hit_bar', 'slam', 1.3, 4, .8, .8 * bufferAge, DIRECT);
    } else if (r.phase === 'crash') {
      cinematic(before, r);
    } else if (r.phase === 'run') {
      wayside.pass(before, reached, r);
      return running(before, r, signal, canReplaceHurt);
    } else if (r.phase !== before.phase) {
      silence();
    }
    return false;
  }
  return { scope, tick, silence, stop };
}
