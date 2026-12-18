// The game owns keyboard/pad routing and the camera. Keep previews off the saved outfit.
function wardrobeUI(onPreview, onClose) {
  const slots = ['head', 'torso', 'feet', 'set'];
  const names = [
    ['Default', 'Snorkel & mask', 'Cowboy hat', 'Roningasa', 'Ivory head drape', 'Clip shades'],
    ['Default', 'Red swim trunks', 'Western poncho', 'Kimono & hakama', 'Desert robe', 'Nightshift coat'],
    ['Default', 'Swim flippers', 'Cowboy boots', 'Wooden geta', 'Arc boots', 'Leather sandals']
  ];
  const presets = [
    ['Default', {head:0,torso:0,feet:0}],
    ['Nightshift', {head:5,torso:5,feet:4}],
    ['Arabian', {head:4,torso:4,feet:5}]
  ];
  const preset = () => presets.findIndex(([, set]) =>
    Object.keys(set).every(k => outfit[k] === set[k]));
  const panel = document.createElement('dialog');
  panel.id = 'wardrobe';
  panel.setAttribute('aria-labelledby', 'wardrobe-title');
  panel.innerHTML = `
    <style>
      #wardrobe {
        position:fixed;inset:0 max(3vw,env(safe-area-inset-right)) 0 auto;
        margin:auto 0;width:min(360px,46vw);max-width:none;max-height:94dvh;
        border:3px solid #fffdf0;border-radius:26px;padding:18px;color:#fffdf0;
        background:linear-gradient(150deg,#175473,#0a2848 68%);
        box-shadow:0 5px #06314b77,0 16px 38px #032e5066;user-select:none;
      }
      #wardrobe::backdrop {background:linear-gradient(90deg,transparent 40%,#0b224939)}
      #wardrobe-title {margin:0 0 14px;font:900 27px/1.12 "Avenir Next",system-ui;letter-spacing:-.04em;outline:none}
      #wardrobe-title small {display:block;color:#80eee8;font:800 11px/1.6 system-ui;letter-spacing:.16em}
      #wardrobe button {margin:0;border:0;padding:0;box-shadow:none;min-height:44px;touch-action:manipulation}
      #wardrobe .slot {display:grid;grid-template-columns:44px 1fr 44px;align-items:center;
        background:#fffdf1;color:#103b58;border-radius:18px;margin-bottom:10px;
        border:2px solid transparent;padding:5px 0}
      #wardrobe .slot.active {border-color:#ffc534;background:#fff0bc;box-shadow:0 0 0 2px #ffce4a}
      #wardrobe .slot button {background:transparent;border-radius:14px;font:700 28px/1 system-ui}
      #wardrobe .slot button:hover {background:#ffc53466}
      #wardrobe .slot strong {display:block;font:800 16px/1.25 system-ui;text-align:center}
      #wardrobe .slot small {display:block;text-transform:uppercase;color:#12657c;letter-spacing:.13em;font:800 10px/1.5 system-ui}
      #wardrobe .actions {position:static;transform:none;display:flex;gap:10px;margin-top:18px}
      #wardrobe .actions button {flex:1;background:#17496a;color:white;border:2px solid #71cccc;font-size:15px}
      #wardrobe .actions button:last-child {background:#ffcf48;border-color:#ffeb9d;color:#0b3053;flex:1.35}
      #wardrobe .actions button:hover {filter:brightness(1.15)}
      #wardrobe button:focus-visible {outline:3px solid #19bdea}
      #wardrobe button:active {transform:translateY(2px)}
      #wardrobe .guide {margin:14px 0 0;color:#b5e5ef;text-align:center;font:650 12px system-ui}
      @media (orientation:portrait), (max-width:520px) {
        #wardrobe {inset:auto 0 max(10px,env(safe-area-inset-bottom));margin:0 auto;width:min(420px,95vw)}
        #wardrobe::backdrop {background:linear-gradient(transparent 50%,#0b224939)}
      }
      @media (orientation:portrait), (max-width:660px), (max-height:480px) {
        #wardrobe {padding:10px 12px;border-radius:20px}
        #wardrobe-title {font-size:21px;margin-bottom:8px}
        #wardrobe-title small {float:right;line-height:24px;font-size:10px}
        #wardrobe .slot {padding:0;margin-bottom:6px}
        #wardrobe .slot strong {font-size:14px}
        #wardrobe .actions {margin-top:9px}
        #wardrobe .guide {display:none}
      }
    </style>
    <h2 id="wardrobe-title" tabindex="-1" autofocus><small>SWIM SUPPLIES</small>Wardrobe</h2>
    ${slots.map(slot => `<div class="slot">
      <button aria-label="Previous ${slot} item">‹</button>
      <strong><small>${slot}</small><span aria-live="polite"></span></strong>
      <button aria-label="Next ${slot} item">›</button>
    </div>`).join('')}
    <div class="actions"><button>Cancel</button><button>Apply</button></div>
    <p class="guide">↑ ↓ Slot &nbsp; ← → Item &nbsp; Enter / E / A Apply &nbsp; Esc / B Back</p>`;
  document.body.appendChild(panel);
  const rows = [...panel.querySelectorAll('.slot')];
  let outfit, row;
  function render() {
    rows.forEach((el, i) => {
      el.classList.toggle('active', row === i);
      el.querySelector('span').textContent = slots[i] === 'set'
        ? presets[preset()]?.[0] ?? 'Custom' : names[i][outfit[slots[i]]];
    });
  }
  function open(value) {
    outfit = {...value};
    row = 0;
    render();
    panel.showModal();
  }
  function move(dx, dy) {
    if (!panel.open) return;
    row = (row + Math.sign(dy) + slots.length) % slots.length;
    const key = slots[row];
    if (dx) {
      if (key === 'set') {
        const current = preset();
        const next = current < 0 ? (dx > 0 ? 1 : 0) : (current + Math.sign(dx) + presets.length) % presets.length;
        outfit = {...presets[next][1]};
      } else outfit[key] = (outfit[key] + Math.sign(dx) + names[row].length) % names[row].length;
      onPreview({...outfit});
    }
    render();
  }
  function finish(value) {
    if (!panel.open) return;
    panel.close();
    onClose(value);
  }
  function apply() { finish({...outfit}); }
  function cancel() { finish(null); }
  rows.forEach((el, i) => {
    el.querySelectorAll('button').forEach((button, j) => {
      button.onclick = () => { row = i; move(j ? 1 : -1, 0); };
    });
  });
  const actions = panel.querySelectorAll('.actions button');
  actions[0].onclick = cancel;
  actions[1].onclick = apply;
  panel.oncancel = e => { e.preventDefault(); cancel(); };
  return {open, move, apply, cancel};
}
