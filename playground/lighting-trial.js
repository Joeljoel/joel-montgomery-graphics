import * as T from './vendor/three.module.min.js';

function installAcesShadowLift() {
  // r160 emits this chunk before the selected toneMapping wrapper.
  const key = 'tonemapping_pars_fragment';
  T.ShaderChunk[key] = T.ShaderChunk[key].replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping( vec3 color ) {
  vec3 mapped = ACESFilmicToneMapping( color );
  float luminance = dot( mapped, vec3( 0.2126, 0.7152, 0.0722 ) );
  float peak = max( mapped.r, max( mapped.g, mapped.b ) );
  // Shared gain keeps linear RGB ratios and fades out at the highlight anchor.
  float lift = 0.32 * ( 1.0 - smoothstep( 0.0, 0.24, luminance ) ) * ( 1.0 - peak );
  vec3 base = mapped * ( 1.0 + lift );
  // Modest luminance-preserving vibrance: favor muted midtones, protect
  // saturated colors, deep black and highlights, and keep all channels in gamut.
  float y = dot( base, vec3( 0.2126, 0.7152, 0.0722 ) );
  float hi = max( base.r, max( base.g, base.b ) );
  float lo = min( base.r, min( base.g, base.b ) );
  float saturation = ( hi - lo ) / max( hi, 0.00001 );
  float vibrance = 0.16 * ( 1.0 - smoothstep( 0.18, 0.80, saturation ) )
    * smoothstep( 0.015, 0.10, y ) * ( 1.0 - smoothstep( 0.50, 0.80, y ) );
  float margin = min( 1.0 - hi, lo );
  float radius = max( hi - y, y - lo );
  float gain = min( vibrance, margin / max( radius, 0.00001 ) );
  return base + ( base - vec3( y, y, y ) ) * gain;
}`);
}

export function readLightingTrial(search) {
  const query = new URLSearchParams(search);
  if (query.get('dev') !== '1') return null;
  const mode = query.get('lighting');
  const tone = mode === 'agx' ? T.AgXToneMapping :
    (mode === 'aces' || mode === 'aces-stock') ? T.ACESFilmicToneMapping : T.NoToneMapping;
  const environment = query.get('lightingenv') === '1';
  const porch = query.get('lightingao') === '1';
  if (!tone && !environment && !porch) return null;
  const exposure = tone === T.AgXToneMapping ? .81 :
    tone === T.ACESFilmicToneMapping ? (environment ? .85 : .878) : 1;
  return {tone, exposure, environment, porch, liftShadows: mode === 'aces'};
}

export const lightingTrialOptions = readLightingTrial(globalThis.location?.search);

// Only named display art and emissive materials opt out. Keep their normal
// color-space conversion, alpha, depth and any existing custom callbacks.
export function preserveTrialColor(material, options = lightingTrialOptions) {
  if (options?.tone) material.toneMapped = false;
}

// Sun, hemisphere and fill-direction intensities, then their linear tints
// and the gain on materials already using the shared reflection cards.
function profile(sun, hemi, bounce, key, sky, ground, kicker, probe = 1) {
  return {sun, hemi, bounce, key: new T.Color(key), sky: new T.Color(sky),
    ground: new T.Color(ground), kicker: new T.Color(kicker), probe};
}

function canyonAt(park, point) {
  const gate = park.canyon;
  if (!gate) return false;
  const x = point.x - park.origin;
  return !!(gate.ground?.contains(point.x, point.z) ||
    gate.shoulderSurfaces?.some(surface => surface.contains(point.x, point.z)) ||
    gate.openApron?.(gate.along(x, point.z), gate.across(x, point.z)));
}

export function trialRegion(park, indoor, point, free, canyonCut) {
  if (indoor) return 'interior';
  if (!park) return 'base';
  if (free) {
    const hall = park.crowd?.zones.works;
    const x = point.x - park.origin;
    if (hall && x >= hall.x0 && x <= hall.x1 && point.z >= hall.z0 &&
        point.z <= hall.z1 && point.y < hall.roof) return 'interior';
  }
  return (canyonCut || (free ? canyonAt(park, point) : park.canyon?.inside)) ? 'canyon' : 'splash';
}

export function createLightingTrial(renderer, options = lightingTrialOptions) {
  if (!options) return null;
  const tone = renderer.toneMapping;
  const exposure = renderer.toneMappingExposure;
  if (options.tone) {
    if (options.liftShadows) installAcesShadowLift();
    renderer.toneMapping = options.liftShadows ? T.CustomToneMapping : options.tone;
    renderer.toneMappingExposure = options.exposure;
  }
  const probes = new Map();
  let lights, baseline, current, profiles, lastReset, lastRegion, settle;
  function apply(values, inMenu = false) {
    if (lights) {
      const [sun, fill, bounce] = lights;
      sun.intensity = values.sun;
      fill.intensity = values.hemi;
      bounce.intensity = values.bounce;
      sun.color.copy(values.key);
      fill.color.copy(values.sky);
      fill.groundColor.copy(values.ground);
      bounce.color.copy(values.kicker);
    }
    for (const [material, gains] of probes) {
      material.envMapIntensity = inMenu ? gains.menu : gains.play * values.probe;
    }
  }
  function attach(sun, fill, bounce) {
    lights = [sun, fill, bounce];
    baseline = profile(sun.intensity, fill.intensity, bounce.intensity,
      sun.color, fill.color, fill.groundColor, bounce.color);
    const base = options.tone ? profile(3.65, .83, .28, 0xffd8ad, 0xb6d9ff, 0x9bb6c5, 0xffebcc) : baseline;
    profiles = {
      base,
      splash: profile(3.55, .94, .30, 0xffdfad, 0xb6e0ff, 0x94b29a, 0xffebcc, .93),
      canyon: profile(3.90, .72, .32, 0xffce96, 0xb4cbec, 0xc19369, 0xffd1a3, .80),
      interior: profile(2.05, .56, .14, 0xffddba, 0xc0d4ee, 0x909da6, 0xd0d7df, .62)
    };
    // ACES crushes low values and turns lit orange towards yellow. Less sun and
    // more hemisphere ease the contrast; less green and blue in the key and
    // fill hold the park's warm paving, sand and timber. The hall stays cool.
    if (options.tone === T.ACESFilmicToneMapping) Object.assign(profiles, {
      splash: profile(3.15, 1.28, .30, 0xffcfa5, 0xc8d8e8, 0xb4a88e, 0xffe2bc, .93),
      canyon: profile(3.25, 1.42, .32, 0xffc292, 0xc8ccd8, 0xc49c78, 0xffd4aa, .80),
      interior: profile(2.05, 1.22, .20, 0xffd8ae, 0xc4d4ea, 0x989c9e, 0xd0d7df, .70)
    });
    current = profile(base.sun, base.hemi, base.bounce, base.key, base.sky, base.ground, base.kicker);
    apply(current);
  }
  function update(region, elapsed, resetId) {
    if (!options.environment || !current) return;
    const next = profiles[region];
    if (region !== lastRegion) settle = 1;
    if (region === lastRegion && resetId === lastReset && settle === 0) return;
    const dt = Math.max(0, Math.min(.1, elapsed || 0));
    settle = Math.max(0, settle - dt);
    const weight = lastReset !== resetId || !settle ? 1 : 1 - Math.exp(-5 * dt);
    if (weight === 1) settle = 0;
    lastReset = resetId;
    lastRegion = region;
    for (const key of ['sun', 'hemi', 'bounce', 'probe']) current[key] += (next[key] - current[key]) * weight;
    for (const key of ['key', 'sky', 'ground', 'kicker']) current[key].lerp(next[key], weight);
    apply(current);
  }
  function trackProbe(material, baselineGain, menuGain = baselineGain) {
    if (!options.environment) return;
    // parkFinishes supplies the original gain, including on repeated visits.
    probes.set(material, {play: baselineGain, menu: menuGain});
    material.envMapIntensity = baselineGain * (current?.probe ?? 1);
  }
  function menu(draw) {
    const mode = renderer.toneMapping, gain = renderer.toneMappingExposure;
    renderer.toneMapping = tone;
    renderer.toneMappingExposure = exposure;
    if (baseline) apply(baseline, true);
    try {
      return draw();
    } finally {
      renderer.toneMapping = mode;
      renderer.toneMappingExposure = gain;
      if (current) apply(current);
    }
  }
  return {attach, update, trackProbe, menu};
}
