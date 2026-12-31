// Canyon cart Foley on the game's effects bus. Simulation owns all cue edges.
import { createWayside, waysideSamples } from './minecart-wayside.js';
const assetURL = name => new URL('./minecart-sfx/minecart_' + name + '.wav', import.meta.url);
const preload = [
  'roll_loop', 'tunnel_loop', 'air_loop', 'joint_a', 'jump_yank', 'ride_land_a',
  'ride_hit_wood', 'ride_hit_iron', 'switch_clunk', 'fall', 'derail_screech', 'wobble_chatter_loop',
  'wobble_groan', 'save_slam', 'joint_b', 'joint_c', 'ride_land_b', 'land_a', 'land_b', 'hit_bar',
  'timber_pass_a', 'timber_pass_b', 'raider_leap', 'raider_land', 'hit_strike',
  'raider_windup', 'raider_knockoff', 'crash_tumble',
  ...waysideSamples,
  // Finale only. Last in the queue, so every ride sound still loads first.
  'finale_grab', 'finale_shove_a', 'finale_shove_b', 'finale_wrestle',
  'finale_strain_a', 'finale_strain_b', 'finale_strain_c', 'finale_squeal',
  'finale_sparks', 'finale_snap', 'finale_impact', 'finale_cascade',
  'finale_dust', 'finale_lever', 'finale_rise'
];
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
// Web Audio time constants. A step covers about 90% of its travel in 2.3 tau.
const contactFades = {
  roll: { attack: .024, release: .029 },
  rattle: { attack: .038, release: .052 },
  flange: { attack: .035, release: .068 },
  scrape: { attack: .031, release: .057 },
  wobble: { attack: .048, release: .083 }
};
const crossed = (before, after, mark) => before < mark && after >= mark;
const maxShots = 6;
const NOISE = '*noise', TRIM = .6;
// The render's .34 s impact minus the measured leading trim.
const crashImpactOffset = .34 - 1487 / 44100;

export function createMinecartSfx(ctx, bus, rail, crash, enabled, fetcher = fetch) {
  const buffers = new Map();
  // Ride mix: beds dip briefly under impacts, then everything meets one
  // limiter ahead of the player's Sound volume. The film keeps its approved
  // direct path and levels.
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
  let film = false, ducked = false;
  // Two seconds of fixed-seed noise, shaped live into wind, whoosh and hiss.
  function breath() {
    if (buffers.has(NOISE) || !ctx.createBuffer) return;
    const n = Math.floor(ctx.sampleRate * 2), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0);
    let h = 0x2f6e2b1;
    for (let i = 0; i < n; i++) {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      a[i] = (h >>> 0) / 2147483648 - 1;
    }
    buffers.set(NOISE, b);
  }
  const loops = new Map();
  const shots = new Map();
  // Its own small voice budget: scenery can never take a gameplay cue's slot.
  const wayside = createWayside(ctx, rail, voice);
  let loading = false, nextAsset = 0, nextLoadAt = 0;
  let breach = null, run, previous, lastTimber = -Infinity, landVariant = 0, timberVariant = 0;

  // Only scope (one call per frame) starts work. A late decode can only fill the cache.
  function warm() {
    if (loading || nextAsset >= preload.length || ctx.currentTime < nextLoadAt) return;
    const name = preload[nextAsset++];
    loading = true;
    Promise.resolve().then(() => fetcher(assetURL(name))).then(response => {
      if (!response.ok) throw Error('Minecart sample unavailable');
      return response.arrayBuffer();
    }).then(data => ctx.decodeAudioData(data)).then(buffer => {
      if (buffer.duration > 0) buffers.set(name, buffer);
    }).catch(() => {}).finally(() => {
      loading = false;
      nextLoadAt = ctx.currentTime + .035;
    });
  }

  function voice(name, gain, rate, offset, loop, ended, { band, q = .8, pan, span, under } = {}) {
    const buffer = buffers.get(name);
    if (!buffer || offset >= buffer.duration) return;
    const source = ctx.createBufferSource(), amp = ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    amp.gain.value = gain;
    if (loop && span) [source.loopStart, source.loopEnd] = span;
    const filter = band && ctx.createBiquadFilter ? ctx.createBiquadFilter() : null;
    const side = pan !== undefined && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (filter) {
      filter.type = 'bandpass'; filter.frequency.value = band; filter.Q.value = q;
      source.connect(filter); filter.connect(amp);
    } else source.connect(amp);
    const out = loop || under ? beds : film ? bus : mix;
    if (side) { side.pan.value = pan; amp.connect(side); side.connect(out); }
    else amp.connect(out);
    function disconnect() {
      source.onended = null;
      for (const node of [source, filter, amp, side]) node?.disconnect();
    }
    source.onended = () => { disconnect(); ended(); };
    try {
      source.start(ctx.currentTime, offset);
    } catch {
      disconnect();
      return;
    }
    return {
      source, amp, filter, side,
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
  function stop() {
    silence();
    run = previous = null;
    film = false;
    lastTimber = -Infinity;
    landVariant = timberVariant = 0;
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
    if (!film && priority >= 3 && gain >= .7) {
      const now = ctx.currentTime;
      beds.gain.cancelScheduledValues?.(now);
      beds.gain.setTargetAtTime(.58, now, .008);
      beds.gain.setTargetAtTime(1, now + .13, .11);
      ducked = true;
    }
    v.priority = priority;
    shots.set(slot, v);
    return true;
  }
  // Moving air: one filtered sweep with a soft front and a long tail.
  function whoosh(slot, from, to, length, gain, priority, pan = 0) {
    if (!shot(NOISE, slot, 0, priority, 1, (shots.size * .37) % 1, { band: from, q: .9, pan })) return;
    const v = shots.get(slot), now = ctx.currentTime, g = v.amp.gain;
    g.setTargetAtTime(gain, now, length * .16);
    g.setTargetAtTime(0, now + length * .42, length * .2);
    v.filter?.frequency.setTargetAtTime(to, now, length * .4);
    v.source.stop(now + length * 1.5);
  }
  function loop(name, gain, rate, fade, sample = name, shape) {
    let v = loops.get(name);
    if (!v && gain > .001) {
      v = voice(sample, 0, rate, 0, true, () => loops.delete(name), shape);
      if (v) loops.set(name, v);
    }
    if (!v) return;
    const now = ctx.currentTime;
    if (v.filter && shape?.band && Math.abs((v.band ?? 0) - shape.band) > 12)
      v.filter.frequency.setTargetAtTime(v.band = shape.band, now, .07);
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

  function releaseGroan() {
    const v = shots.get('groan');
    if (!v) return;
    const now = ctx.currentTime;
    v.amp.gain.setTargetAtTime(0, now, .045);
    // Keep its slot occupied until the tail ends, including on a rapid re-lean.
    v.source.stop(now + .2);
  }

  function trackDistance(before, r, k) {
    // Test the front and rear axles separately so no deferred joint can play in the air.
    for (const [offset, slot, gain] of (film ? [[.65, 'front', .095], [-.65, 'rear', .068]] :
        [[.65, 'front', .3 + .26 * k], [-.65, 'rear', .22 + .2 * k]])) {
      const index = Math.floor((r.s + offset) / 12);
      const metre = index * 12;
      if (index > 0 && crossed(before.s + offset, r.s + offset, metre) &&
          rail.rails(metre).includes(r.lane)) {
        const variant = ['a', 'b', 'c'][index % 3];
        const rate = .976 + (index % 5) * .012 + .08 * k;
        shot('joint_' + variant, slot, gain, 0, rate);
      }
    }
  }

  function timber(before, r, k) {
    // The main-line gallery cap sits directly over the track every four metres.
    // Use the oak stretch, spacing passes at least .16 s apart at ride speed.
    const metre = Math.floor(r.s / 4) * 4;
    if (metre < 948 || metre > 1716 || (metre >= 1360 && metre <= 1412) ||
        !crossed(before.s, r.s, metre) || r.elapsed - lastTimber < .16) return;
    lastTimber = r.elapsed;
    shot('timber_pass_' + (timberVariant++ % 2 ? 'b' : 'a'), 'timber', .42 + .2 * k, 1, .9 + .2 * k);
  }

  function running(before, r, signal, canReplaceHurt) {
    const k = clamp((r.speed - 17) / 30);
    if (crossed(crash.approach(rail,before.s), crash.approach(rail,r.s), -crash.prelude))
      shot('raider_leap', 'raider', .25, 3);
    if (r.brace && !before.brace) shot('jump_yank', 'movement', 1, 3);
    if (r.air && !before.air) whoosh('sweep', 420, 1500, .62, .62, 2);
    if (!r.air && before.air) {
      const name = landVariant++ % 2 ? 'land_b' : 'land_a';
      if (!shot('ride_' + name, 'movement', 1.25, 3, .94)) {
        shot(name, 'movement', 1.25, 3, .94);
        shot('joint_a', 'slam', .7, 3, .72);
      }
    }
    if (r.target && !before.target) shot('switch_clunk', 'switch', .8, 3);
    // Two wheels leave the rail, then drop back on it.
    const tip = Math.abs(r.tip), was = Math.abs(before.tip), toward = Math.sign(r.tip) * .45;
    if (crossed(was, tip, .16)) {
      shot('save_slam', 'lean', .82, 3, 1.22, 0, { pan: toward });
      whoosh('sweep', 900, 380, .3, .3, 1, -toward);
    }
    if (crossed(-was, -tip, -.13) && !r.air) shot('joint_c', 'lean', .85, 3, .66, 0, { pan: -toward });
    if (r.duck && !before.duck) whoosh('sweep', 700, 260, .26, .34, 2);
    // Displaced air off every set and beam, from the side it stands on.
    for (const [marks, level] of [[rail.booms, .5], [rail.beams, .72]]) for (const e of marks) {
      if (crossed(before.s, r.s, e.at - 1.5) && (!e.path || e.path === 'both' || !r.lane))
        whoosh('pass', 1500, 240, .34, level * (.55 + .45 * k), 2, e.side ? -e.side * .6 : 0);
    }
    for (const s of rail.buffers) if (crossed(before.s, r.s, s - 1) && !r.lane && r.lift < .83) {
      if (shot('hit_bar', 'slam', 1.1, 4, .8)) breach = r.elapsed;
    }

    if (r.held < before.held) releaseGroan();
    for (const beat of [1.6, 2.3]) {
      if (crossed(before.held, r.held, beat)) shot('wobble_groan', 'groan', .8, 2, beat === 1.6 ? 1 : .88);
    }
    if (r.saveRock && crossed(before.saveTime, r.saveRock.time, .155)) {
      shot('save_slam', 'movement', Math.min(1.1, .55 + Math.abs(r.saveRock.roll) * 1.7), 3);
    }

    const enemy = r.enemy, same = enemy && enemy === before.enemy;
    if (enemy && enemy.air > 0 && (!same || !before.enemyAir)) shot('raider_leap', 'raider', .55, 3);
    if (same && crossed(before.enemyAir, enemy.air, rail.flight) && !enemy.out) {
      shot('raider_land', 'raider', .85, 3);
    }
    if (same && !enemy.out && enemy.held > 0 && !before.enemyHeld) {
      shot('raider_windup', 'windup', .5, 2, 1, Math.max(0, 1.72 - enemy.event.hold));
    }
    const departed = same && enemy.out && !before.enemyOut;
    if (departed) {
      cut(shots, 'windup');
      if (enemy.spun || enemy.evaded) {
        shot('raider_knockoff', 'raider', enemy.spun ? .8 : .5, 4, enemy.evaded ? .92 : 1);
      }
    }
    // advance() records the contact that won this tick, including when a
    // boarder slips and the cart hits a set at the same metre.
    if (signal === 'hit' && canReplaceHurt) {
      if (r.hitKind === 'raider') return shot('hit_strike', 'impact', 1.2, 5);
      const name = r.hitKind === 'beam' ? 'ride_hit_wood' : 'ride_hit_iron';
      return shot(name, 'impact', 1.2, 5) || shot('hit_bar', 'impact', 1.2, 5);
    }
    if (before.phase === 'run' && !before.air && !r.air && rail.rails(r.s).includes(r.lane)) {
      trackDistance(before, r, k);
    }
    timber(before, r, k);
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
      [pose(.72), 'finale_grab', 'grapple', .34, 3],                 // hands close on his plates
      [pose(1.16), 'finale_shove_a', 'grapple', .4, 3],              // counter-shove
      [pose(1.36), 'finale_wrestle', 'wrestle', .4, 2],              // locked, loading up
      [pose(1.56), 'finale_shove_b', 'grapple', .36, 3, .94],              // return shove
      [pose(1.63), 'finale_shove_a', 'grapple', .44, 3, 1.09],       // last shove before the throw
      [pose(1.99), 'finale_grab', 'grapple', .27, 3, .9],             // right hand anchors the hook
      [crash.release, 'finale_shove_b', 'grapple', .56, 4, 1.18],     // glove on armour
      [pose(5.72), 'finale_grab', 'grapple', .22, 3, 1.24],          // both hands on the brake
      [pose(5.85), 'finale_strain_a', 'strain', .4, 3],              // first pull
      [pose(7.24), 'finale_strain_b', 'strain', .48, 3],             // second pull
      [pose(8.04), 'finale_strain_c', 'link', .54, 3],               // brace, then the last pull
      [pose(9.4), 'finale_shove_b', 'grapple', .24, 3, 1.16],        // thrown back into the tub
      [crash.dropAt + .49, 'finale_lever', 'lever', .3, 2, 1, .35],  // handle reaches the track
      [crash.launchAt, 'finale_shove_b', 'grapple', .3, 3, .86],     // kicks off the floor
      [crash.impact + .1, 'finale_cascade', 'cascade', .36, 4],
      [crash.black, 'finale_dust', 'dust', .4, 3],
      [pose(15.41), 'finale_rise', 'rise', .3, 2]
    ];
  }
  // Same keys as brakePose() in canyon-crash-direction.js.
  function brakeLoad(t) {
    if (t >= crash.snap) return 0;
    const u = crash.acting(t), hold = (a, b, c, d) => crash.ease(a, b, u) * (1 - crash.ease(c, d, u));
    const tension = .5 * hold(5.85, 6.32, 6.53, 6.72) + .85 * hold(7.24, 7.71, 7.87, 8.11) + crash.ease(8.9, 9.21, u);
    const grip = Math.max(tension, .34 * hold(8.04, 8.57, 8.89, 9.19));
    // The shoe judders with the lever's visible tremor.
    return grip * (.84 + .16 * Math.sin(u * 53));
  }

  function cinematic(before, r) {
    const q = r.crash, t = q.t, from = before.t;
    film = true;
    if (q.skip || q.done) { silence(); return; }
    if (before.phase !== 'crash') for (const key of shots.keys()) if (key !== 'raider') cut(shots, key);
    if (q.air > 0 && crossed(from, t, q.air)) {
      shot(landVariant++ % 2 ? 'land_b' : 'land_a', 'movement', .38, 3);
    }
    if (before.phase === 'crash' && t >= q.air && t < crash.impact) {
      trackDistance(before, r, clamp((r.speed - 17) / 30));
    }
    if (crossed(from, t, .68)) shot('raider_land', 'raider', .37, 3);
    if (crossed(from, t, crash.release)) {
      shot('raider_knockoff', 'raider', .33, 4);
      whoosh('sweep', 520, 1300, .46, .2, 2);
    }
    if (crossed(from, t, crash.snap)) {
      cut(shots, 'link');
      shot('finale_snap', 'switch', .62, 4) || shot('switch_clunk', 'switch', .26, 3);
    }
    if (crossed(from, t, crash.impact)) {
      silence();
      // The old cue covers for a sample that never arrived. It opens with a
      // pre-impact rattle: skip that, the bumper impact is the sync point.
      shot('finale_impact', 'impact', .8, 5) ||
        shot('crash_tumble', 'impact', .55, 5, 1, crashImpactOffset);
    }
    for (const [at, name, slot, gain, priority, rate, pan] of finale())
      if (crossed(from, t, at)) shot(name, slot, gain, priority, rate, 0, { pan });
    // The blow is over by the time he wakes. Debris and dust settle on their own.
    if (crossed(from, t, crash.wake)) cut(shots, 'impact');
  }

  function snapshot(r) {
    return {
      phase: r.phase, s: r.s, air: r.air, brace: r.brace, target: r.target,
      tip: r.tip || 0, duck: r.duck || 0,
      held: r.held, saveTime: r.saveRock?.time ?? 0,
      enemy: r.enemy, enemyAir: r.enemy?.air, enemyHeld: r.enemy?.held, enemyOut: r.enemy?.out,
      t: r.crash?.t ?? 0
    };
  }
  function scope(near, r) {
    if (r !== run) {
      stop();
      run = r;
      previous = r && snapshot(r);
    }
    if (!enabled()) { silence(); return; }
    if (near || r) { breath(); warm(); }
    if (!r || (r.phase !== 'run' && r.phase !== 'crash')) return;
    if (r.crash && (r.crash.t >= crash.impact || r.crash.skip || r.crash.done)) return;
    wayside.follow(r);
    const air = r.crash ? r.crash.air > r.crash.t : !!r.air;
    const k = clamp((r.speed - 17) / 30), aperture = rail.aperture(r.s);
    const moving = clamp(r.speed / 12);
    const grounded = !air && (r.crash || rail.rails(r.s).includes(r.lane));
    // The takeover hands the loud ride back to the film's approved bed level.
    // Divide out what the limiter chain adds below its threshold.
    const ride = r.crash ? 1 - clamp(r.crash.t / .8) : 1;
    const level = (loud, approved) => loud * ride + approved * (1 - ride) / (limiter ? 1.47 * TRIM : 1);
    const rollFade = r.crash ? (grounded ? .017 : .008) : contactFades.roll;
    loop('roll_loop', grounded ? moving * level(.42 + .78 * k ** .8, .14 + .24 * k ** .8) : 0, .82 + .38 * k, rollFade);
    loop('tunnel_loop', moving * (1 - aperture) * level(.24 + .33 * k, .13 + .15 * k) * (air ? .7 : 1), .9 + .2 * k, .18);
    // Wind climbs steeply with speed, opens out in the caverns and rushes
    // in the moment the wheels stop masking it.
    const rush = k ** 1.5 * (.12 + .88 * aperture) * (air ? 1.3 : 1);
    loop('air_loop', moving * level(.045 + .12 * aperture + .65 * rush, aperture * (.075 + .14 * k)), .9 + .3 * k, .18);
    const tip = r.crash ? 0 : r.tip || 0, edge = Math.sign(tip) * .45;
    loop('gust', moving * ride * (.012 + .105 * rush), 1, .22, NOISE, { band: 420 + 1500 * k + (air ? 500 : 0), q: .7, pan: -edge * .7 });
    // Light contact starts in the flange. The brighter scrape comes in as
    // the outside wheel bears more weight, and falls away as the cart centres.
    const load = grounded ? ease((Math.abs(tip) - .12) / .3) : 0;
    const bite = ride * moving * load;
    const rattle = grounded ? moving * ride * (.1 + .5 * k * k) * (1 - .16 * load) : 0;
    loop('rattle', rattle, .74 + .5 * k, r.crash ? .02 : contactFades.rattle, 'wobble_chatter_loop');
    loop('flange', bite * (.34 + .3 * k), .62 + .34 * k + .3 * Math.abs(tip), r.crash ? .025 : contactFades.flange, 'derail_screech', { span: [.22, .82], pan: edge });
    loop('scrape', bite * (.16 + .2 * k) * (.38 + .62 * load), 1, r.crash ? .02 : contactFades.scrape, NOISE, { band: 2300 + 1500 * k, q: 3, pan: edge });
    const sway = r.phase === 'run' ? clamp((r.held - 1.06) / 1.8) : 0;
    const chatter = grounded ? moving * (.4 + .6 * Math.sqrt(sway)) * ease(sway / .14) : 0;
    loop('wobble_chatter_loop', chatter, .85 + .45 * sway, r.crash ? .018 : contactFades.wobble);
    if (r.crash) {
      // Film clock and pose drive these two, so they rejoin in place after a pause.
      const t = r.crash.t, load = brakeLoad(t), bed = 1 / (limiter ? 1.47 * TRIM : 1);
      const away = clamp((t - crash.snap) / (crash.impact - crash.snap));
      loop('finale_squeal', grounded ? .5 * load ** 1.2 * bed : 0, .88 + .2 * load, .018);
      const spit = t < crash.snap ? .34 * load ** 1.5
        : (.16 + .5 * away ** 1.3) * (.82 + .18 * Math.sin(29 * t + 3 * Math.sin(11 * t)));
      loop('finale_sparks', grounded ? spit * bed : 0, .86 + .4 * Math.max(away, .4 * load), .02);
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
      lastTimber = -Infinity;
    } else if (r.phase === 'fault' && before.phase !== 'fault') {
      const bufferAge = breach === null ? Infinity : r.elapsed - breach;
      silence();
      shot(r.reason === 'derail' ? 'derail_screech' : 'fall', 'impact', 1.2, 5);
      // Straight through a rail buffer: its boards go with the fall.
      if (r.reason === 'gap' && bufferAge < .4)
        shot('hit_bar', 'slam', 1.1, 4, .8, .8 * bufferAge);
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
