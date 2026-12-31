// Canyon cart Foley on the game's effects bus. Simulation owns all cue edges.
const assetURL = name => new URL('./minecart-sfx/minecart_' + name + '.wav', import.meta.url);
const preload = [
  'roll_loop', 'tunnel_loop', 'air_loop', 'joint_a', 'jump_yank', 'land_a',
  'hit_bar', 'switch_clunk', 'fall', 'derail_screech', 'wobble_chatter_loop',
  'wobble_groan', 'save_slam', 'joint_b', 'joint_c', 'land_b',
  'timber_pass_a', 'timber_pass_b', 'raider_leap', 'raider_land', 'hit_strike',
  'raider_windup', 'raider_knockoff', 'crash_tumble'
];
const clamp = value => Math.max(0, Math.min(1, value));
const crossed = (before, after, mark) => before < mark && after >= mark;
const maxShots = 4;
// The render's .34 s impact minus the measured leading trim.
const crashImpactOffset = .34 - 1487 / 44100;

export function createMinecartSfx(ctx, bus, rail, crash, enabled, fetcher = fetch) {
  const buffers = new Map();
  const loops = new Map();
  const shots = new Map();
  let loading = false, nextAsset = 0, nextLoadAt = 0;
  let run, previous, lastTimber = -Infinity, landVariant = 0, timberVariant = 0;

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

  function voice(name, gain, rate, offset, loop, ended) {
    const buffer = buffers.get(name);
    if (!buffer || offset >= buffer.duration) return;
    const source = ctx.createBufferSource(), amp = ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    amp.gain.value = gain;
    source.connect(amp);
    amp.connect(bus);
    function disconnect() {
      source.onended = null;
      source.disconnect();
      amp.disconnect();
    }
    source.onended = () => { disconnect(); ended(); };
    try {
      source.start(ctx.currentTime, offset);
    } catch {
      disconnect();
      return;
    }
    return {
      source, amp,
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
  }
  function stop() {
    silence();
    run = previous = null;
    lastTimber = -Infinity;
    landVariant = timberVariant = 0;
  }
  function shot(name, slot, gain, priority, rate = 1, offset = 0) {
    if (!enabled() || !buffers.has(name)) return false;
    const active = shots.get(slot);
    if (active?.priority > priority) return false;
    if (!active && shots.size >= maxShots) {
      const lowest = [...shots].reduce((a, b) => a[1].priority <= b[1].priority ? a : b);
      if (lowest[1].priority > priority) return false;
      cut(shots, lowest[0]);
    }
    cut(shots, slot);
    const v = voice(name, gain, rate, offset, false, () => shots.delete(slot));
    if (!v) return false;
    v.priority = priority;
    shots.set(slot, v);
    return true;
  }
  function loop(name, gain, rate, fade) {
    let v = loops.get(name);
    if (!v && gain > .001) {
      v = voice(name, 0, rate, 0, true, () => loops.delete(name));
      if (v) loops.set(name, v);
    }
    if (!v) return;
    const now = ctx.currentTime;
    if (v.gain === undefined || Math.abs(gain - v.gain) >= .004 || (gain === 0 && v.gain !== 0)) {
      v.gain = gain;
      v.amp.gain.setTargetAtTime(gain, now, fade);
    }
    if (v.rate === undefined || Math.abs(rate - v.rate) >= .004) {
      v.rate = rate;
      v.source.playbackRate.setTargetAtTime(rate, now, .06);
    }
  }

  function trackDistance(before, r, k) {
    // Test the front and rear axles separately so no deferred joint can play in the air.
    for (const [offset, slot, gain] of [[.65, 'front', .095], [-.65, 'rear', .068]]) {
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
    shot('timber_pass_' + (timberVariant++ % 2 ? 'b' : 'a'), 'timber', .13, 1, .9 + .2 * k);
  }

  function running(before, r, signal, canReplaceHurt) {
    const k = clamp((r.speed - 17) / 30);
    if (crossed(crash.approach(rail,before.s), crash.approach(rail,r.s), -crash.prelude))
      shot('raider_leap', 'raider', .25, 3);
    if (r.brace && !before.brace) shot('jump_yank', 'movement', .34, 3);
    if (!r.air && before.air) shot(landVariant++ % 2 ? 'land_b' : 'land_a', 'movement', .4, 3);
    if (r.target && !before.target) shot('switch_clunk', 'switch', .33, 3);

    if (r.held < before.held) cut(shots, 'groan');
    for (const beat of [1.6, 2.3]) {
      if (crossed(before.held, r.held, beat)) shot('wobble_groan', 'groan', .22, 2, beat === 1.6 ? 1 : .88);
    }
    if (r.saveRock && crossed(before.saveTime, r.saveRock.time, .155)) {
      shot('save_slam', 'movement', Math.min(.36, .13 + Math.abs(r.saveRock.roll) * .43), 3);
    }

    const enemy = r.enemy, same = enemy && enemy === before.enemy;
    if (enemy && enemy.air > 0 && (!same || !before.enemyAir)) shot('raider_leap', 'raider', .25, 3);
    if (same && crossed(before.enemyAir, enemy.air, rail.flight) && !enemy.out) {
      shot('raider_land', 'raider', .34, 3);
    }
    if (same && !enemy.out && enemy.held > 0 && !before.enemyHeld) {
      shot('raider_windup', 'windup', .20, 2, 1, Math.max(0, 1.72 - enemy.event.hold));
    }
    const departed = same && enemy.out && !before.enemyOut;
    if (departed) {
      cut(shots, 'windup');
      if (enemy.spun || enemy.evaded) {
        shot('raider_knockoff', 'raider', enemy.spun ? .31 : .19, 4, enemy.evaded ? .92 : 1);
      }
    }
    // advance() gives first refusal to the raider. His failed grip sets out
    // but reports no strike, so a coincident boom still owns the hit.
    if (signal === 'hit' && canReplaceHurt) {
      const strike = departed && !enemy.spun && !enemy.evaded;
      return shot(strike ? 'hit_strike' : 'hit_bar', 'impact', .41, 5);
    }
    if (before.phase === 'run' && !before.air && !r.air && rail.rails(r.s).includes(r.lane)) {
      trackDistance(before, r, k);
    }
    timber(before, r, k);
    return false;
  }

  function cinematic(before, r) {
    const q = r.crash, t = q.t, from = before.t;
    if (q.skip || q.done) { silence(); return; }
    if (before.phase !== 'crash') for (const key of shots.keys()) if (key !== 'raider') cut(shots, key);
    if (q.air > 0 && crossed(from, t, q.air)) {
      shot(landVariant++ % 2 ? 'land_b' : 'land_a', 'movement', .38, 3);
    }
    if (before.phase === 'crash' && t >= q.air && t < crash.impact) {
      trackDistance(before, r, clamp((r.speed - 17) / 30));
    }
    if (crossed(from, t, .68)) shot('raider_land', 'raider', .37, 3);
    if (crossed(from, t, crash.release)) shot('raider_knockoff', 'raider', .33, 4);
    if (crossed(from, t, crash.snap)) shot('switch_clunk', 'switch', .26, 3);
    if (crossed(from, t, crash.impact)) {
      silence();
      // Skip the sample's pre-impact rattle. The bumper impact is the sync point.
      shot('crash_tumble', 'impact', .55, 5, 1, crashImpactOffset);
    }
    if (crossed(from, t, crash.wake)) silence();
  }

  function snapshot(r) {
    return {
      phase: r.phase, s: r.s, air: r.air, brace: r.brace, target: r.target,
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
    if (near || r) warm();
    if (!r || (r.phase !== 'run' && r.phase !== 'crash')) return;
    if (r.crash && (r.crash.t >= crash.impact || r.crash.skip || r.crash.done)) return;
    const air = r.crash ? r.crash.air > r.crash.t : !!r.air;
    const k = clamp((r.speed - 17) / 30), aperture = rail.aperture(r.s);
    const moving = clamp(r.speed / 12);
    const grounded = !air && (r.crash || rail.rails(r.s).includes(r.lane));
    loop('roll_loop', grounded ? moving * (.14 + .24 * k ** .8) : 0, .82 + .38 * k, grounded ? .017 : .008);
    loop('tunnel_loop', moving * (1 - aperture) * (.13 + .15 * k) * (air ? .7 : 1), .9 + .2 * k, .08);
    loop('air_loop', moving * aperture * (.075 + .14 * k), .9 + .25 * k, .08);
    const sway = r.phase === 'run' ? clamp((r.held - 1.06) / 1.8) : 0;
    loop('wobble_chatter_loop', sway > 0 ? .085 + .18 * Math.sqrt(sway) : 0, .85 + .45 * sway, .018);
  }

  function tick(r, signal, canReplaceHurt = true) {
    if (r !== run) scope(false, r);
    const before = previous;
    // Record even silent ticks. A cue skipped during mute or decode never plays late.
    previous = snapshot(r);
    if (!enabled()) { silence(); return false; }
    if (signal === 'retry') {
      silence();
      lastTimber = -Infinity;
    } else if (r.phase === 'fault' && before.phase !== 'fault') {
      silence();
      shot(r.reason === 'derail' ? 'derail_screech' : 'fall', 'impact', .49, 5);
    } else if (r.phase === 'crash') {
      cinematic(before, r);
    } else if (r.phase === 'run') {
      return running(before, r, signal, canReplaceHurt);
    } else if (r.phase !== before.phase) {
      silence();
    }
    return false;
  }
  return { scope, tick, silence, stop };
}
