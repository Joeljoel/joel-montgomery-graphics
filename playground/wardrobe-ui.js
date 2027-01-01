// The game owns keyboard/pad routing and the camera. Keep previews off the saved outfit.
function wardrobeUI(onPreview, onCommit, onClose, onDismiss, guideText) {
  const slots = ['head', 'torso', 'feet', 'set'];
  const pieces = [
    [['Default', 'head-default'], ['Snorkel & mask', 'head-snorkel'], ['Cowboy hat', 'head-cowboy'], ['Roningasa', 'head-roningasa'], ['Ivory head drape', 'head-drape'], ['Clip shades', 'head-shades'], ['Diving bell helmet', 'bell'], ['Robotopia cap', 'head-robotopia']],
    [['Default', 'torso-default'], ['Red swim trunks', 'torso-trunks'], ['Western poncho', 'torso-western'], ['Kimono & hakama', 'torso-kimono'], ['Desert robe', 'torso-desert'], ['Nightshift coat', 'torso-nightshift'], ['Rain poncho', 'rain'], ['Vintage Surf Tee', 'torso-surf-tee']],
    [['Default', 'feet-default'], ['Swim flippers', 'feet-flippers'], ['Cowboy boots', 'feet-cowboy'], ['Wooden geta', 'feet-geta'], ['Arc boots', 'feet-arc'], ['Leather sandals', 'feet-sandals'], ['Roller skates', 'skates']]
  ];
  const approvedIcons = {bell:'wardrobe-head.svg', rain:'wardrobe-torso.svg', skates:'wardrobe-feet.svg'};
  const sets = [
    ['Default', {head:0,torso:0,feet:0}, 'set-default'],
    // v0.427: matching sets for the three full collections.
    ['Swim', {head:1,torso:1,feet:1}, 'set-swim'],
    ['Western', {head:2,torso:2,feet:2}, 'set-western'],
    ['Japanese', {head:3,torso:3,feet:3}, 'set-japanese'],
    ['Nightshift', {head:5,torso:5,feet:4}, 'set-nightshift'],
    ['Arabian', {head:4,torso:4,feet:5}, 'set-arabian']
  ];
  const groove=['Disco Groove','torso-disco-groove'];
  sets.push([groove[0],{head:0,torso:pieces[1].length,feet:pieces[2].length},groove[1]]);
  pieces[1].push(groove);
  pieces[2].push(['Black dress shoes','feet-dress']);
  pieces[0].push(['Felt fedora','head-adventure']);
  pieces[1].push(['Leather jacket','torso-adventure']);
  pieces[2].push(['Work boots','feet-adventure']);
  sets.push(['Adventure',{head:8,torso:9,feet:8},'set-adventure']);
  let choices,presets,shop,owned,equipped;
  const preset = () => presets.findIndex(([, set]) =>
    Object.keys(set).every(k => outfit[k] === set[k]));
  const panel = document.createElement('dialog');
  panel.id = 'wardrobe';
  panel.setAttribute('aria-labelledby', 'wardrobe-title');
  panel.innerHTML = `
    <style>
      #wardrobe {
        position:fixed;inset:0 max(3vw,env(safe-area-inset-right)) 0 auto;
        margin:auto 0;width:clamp(310px,48vw,384px);overflow:auto;overscroll-behavior:contain;max-width:none;max-height:94dvh;
        border:3px solid #fffdf0;border-radius:26px;padding:18px;color:#fffdf0;
        background:linear-gradient(150deg,#175473,#0a2848 68%);
        box-shadow:0 5px #06314b77,0 16px 38px #032e5066;user-select:none;
      }
      #wardrobe::backdrop {background:linear-gradient(90deg,transparent 40%,#0b224939)}
      #wardrobe .shop-heading {margin-bottom:14px}
      #wardrobe-title {margin:0;font:900 27px/1.12 "Avenir Next",system-ui;letter-spacing:-.04em;outline:none}
      #wardrobe-title small {display:block;color:#80eee8;font:800 11px/1.6 system-ui;letter-spacing:.16em}
      #wardrobe button {margin:0;border:0;padding:0;box-shadow:none;min-height:44px;touch-action:manipulation}
      #wardrobe .slot {scroll-margin-top:55px;display:grid;grid-template-columns:44px 1fr 44px;align-items:center;
        background:#fffdf1;color:#103b58;border-radius:18px;margin-bottom:10px;
        border:2px solid transparent;padding:5px 0}
      #wardrobe .slot.active {border-color:#ffc534;background:#fff0bc;box-shadow:0 0 0 2px #ffce4a}
      #wardrobe .slot button {background:transparent;border-radius:14px;font:700 28px/1 system-ui}
      #wardrobe .slot button:hover {background:#ffc53466}
      #wardrobe .slot strong {display:block;font:800 16px/1.25 system-ui;text-align:center}
      #wardrobe .slot .piece-name {display:flex;align-items:center;justify-content:center;gap:5px}
      #wardrobe .piece-icon {width:29px;height:25px;object-fit:contain;flex:none}
      #wardrobe .piece-icon[hidden] {display:none}
      #wardrobe .slot small {display:block;color:#12657c;font:750 13px/1.35 system-ui}
      #wardrobe .slot small b {text-transform:uppercase;letter-spacing:.08em;font-size:11px}
      #wardrobe .slot small .shop-price {color:#103b58}
      #wardrobe .error {color:#ffdaa2;text-align:center}
      #wardrobe .actions {position:static;transform:none;display:flex;gap:10px;margin-top:18px}
      #wardrobe .actions button {flex:1;background:#17496a;color:white;border:2px solid #71cccc;font:800 15px system-ui;white-space:normal}
      #wardrobe .actions button:last-child {background:#ffcf48;border-color:#ffeb9d;color:#0b3053;flex:2}
      #wardrobe .actions button:enabled:hover {filter:brightness(1.15)}
      #wardrobe button:focus-visible {outline:3px solid #19bdea}
      #wardrobe button:active {transform:translateY(2px)}
      #wardrobe .guide:empty {display:none}
      #wardrobe .guide {margin:14px 0 0;color:#b5e5ef;text-align:center;font:650 12px system-ui}
      @media (orientation:portrait), (max-width:520px) {
        #wardrobe {inset:auto 0 max(10px,env(safe-area-inset-bottom));margin:0 auto;width:min(420px,95vw)}
        #wardrobe::backdrop {background:linear-gradient(transparent 50%,#0b224939)}
      }
      @media (orientation:portrait), (max-width:660px), (max-height:480px) {
        #wardrobe {padding:10px 12px;border-radius:20px}
        #wardrobe-title {font-size:21px}
        #wardrobe .shop-heading {margin-bottom:8px}
        #wardrobe-title small {line-height:14px;font-size:10px}
        #wardrobe .slot {padding:0;margin-bottom:6px}
        #wardrobe .slot strong {font-size:14px}
        #wardrobe .actions {margin-top:9px}
        #wardrobe .guide {display:none}
      }
    </style>
    <div class="shop-heading"><h2 id="wardrobe-title" tabindex="-1" autofocus><small>SWIM SUPPLIES</small>Wardrobe</h2>
      <span class="shop-wallet" aria-live="polite"></span></div>
    ${slots.map(slot => `<div class="slot">
      <button aria-label="Previous ${slot} item">‹</button>
      <strong><small>${slot}</small><span class="piece-name"><img alt="" class="piece-icon" hidden><span aria-live="polite"></span></span></strong>
      <button aria-label="Next ${slot} item">›</button>
    </div>`).join('')}
    <div role="status" class="error"></div>
    <div class="actions"><button>Back</button><button></button></div>
    <p class="guide"></p>`;
  document.body.appendChild(panel);
  const rows = [...panel.querySelectorAll('.slot')];
  let outfit, row, beforeSet;
  const info=panel.querySelector('.error'),wallet=panel.querySelector('.shop-wallet');
  const [back,primary]=panel.querySelectorAll('.actions button');
  const parts=slots.slice(0,3);
  const canApply=()=>parts.every(k=>owned(k,outfit[k]));
  function offerFor(slot){
    if(!shop)return null;
    if(slot!=='set'){
      const q=shop.quote(slot,outfit[slot]);
      return q&&{...q,items:{[slot]:outfit[slot]}};
    }
    if(preset()<0)return null;
    const items={};
    let price=0;
    for(const k of parts){
      if(owned(k,outfit[k]))continue;
      const q=shop.quote(k,outfit[k]);
      if(!q)return null;
      items[k]=outfit[k];
      price+=q.price;
    }
    return Object.keys(items).length?{tier:'Total',price,items}:null;
  }
  function render() {
    const offer=offerFor(slots[row]);
    const missing=offer?offer.price-shop.balance:0;
    const changed=parts.some(k=>outfit[k]!==equipped[k]);
    info.textContent='';
    wallet.hidden=!shop;
    if(shop)showCoins(wallet,shop.balance);
    primary.disabled=offer?missing>0:!changed||!canApply();
    primary.classList.toggle('short',missing>0);
    primary.textContent=missing>0?'Need '+missing+' more coins':offer?offer.price?'Buy & equip':'Claim & equip':changed?'Equip':'Equipped';
    if(offer?.price&&missing<=0)addPrice(primary,offer.price);
    panel.querySelector('.guide').textContent=guideText('↑ ↓ Slot   ← → Item',primary.disabled?'':offer?.price?'Buy':'Equip');

    const selectedSet = presets[preset()];
    rows.forEach((el, i) => {
      el.classList.toggle('active', row === i);
      const img=el.querySelector('img');
      const [label, icon] = i === 3
        ? [selectedSet?.[0] ?? 'Custom', selectedSet?.[2] ?? 'set-custom']
        : pieces[i][outfit[slots[i]]];
      const src = './assets/' + (approvedIcons[icon] ?? `wardrobe-icons/${icon}.svg`);
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      img.hidden = false;
      el.querySelector('span[aria-live]').textContent = label;
      const k=slots[i],q=offerFor(k);
      const worn=i===3?slots.slice(0,3).every(s=>outfit[s]===equipped[s]):outfit[k]===equipped[k];
      const state=q?q.tier:worn?'Equipped':i===3&&!selectedSet?'':'Owned';
      const meta=el.querySelector('small'),name=document.createElement('b');
      name.textContent=k;
      meta.replaceChildren(name);
      if(state)meta.append(' · '+state);
      if(q?.price)addPrice(meta,q.price);
      else if(q)meta.append(' · Free');
    });
  }
  function open(value,owns,hideShopName=false,current=value,store=null) {
    shop=store;owned=owns;equipped=current;
    // Keep the original model IDs even when inventory has holes.
    choices=pieces.map((list,i)=>list.map((_,id)=>id).filter(id=>owns(slots[i],id)||shop?.quote(slots[i],id)));

    presets=sets.filter(([,set])=>parts.every((k,i)=>choices[i].includes(set[k])));
    beforeSet=null;
    panel.querySelector('#wardrobe-title small').style.display=hideShopName?'none':'';
    outfit = {...value};
    choices.forEach((ids,i)=>{if(!ids.includes(outfit[slots[i]]))outfit[slots[i]]=ids[0]});
    row = 0;
    render();
    panel.showModal();
  }
  // Only the highlighted row can carry an unpaid preview.
  function selectRow(next){
    if(next===row)return;
    const key=slots[row];
    if(key==='set'&&beforeSet){
      outfit=beforeSet;
      beforeSet=null;
      onPreview({...outfit});
    }else if(key!=='set'&&!owned(key,outfit[key])){
      outfit[key]=equipped[key];
      onPreview({...outfit});
    }
    row=next;
  }
  function move(dx, dy) {
    if (!panel.open) return;
    selectRow((row + Math.sign(dy) + slots.length) % slots.length);
    const key = slots[row];
    if (dx) {
      if (key === 'set') {
        const current = preset();
        const next = current < 0 ? (dx > 0 && presets.length>1 ? 1 : 0) : (current + Math.sign(dx) + presets.length) % presets.length;
        beforeSet??=outfit;
        outfit = {...presets[next][1]};
        if(canApply())beforeSet=null;
      } else {
        const ids=choices[row];
        outfit[key]=ids[(ids.indexOf(outfit[key])+Math.sign(dx)+ids.length)%ids.length];
      }
      onPreview({...outfit});
    }
    render();
  }
  function cancel() {
    if (!panel.open) return;
    panel.close();
    onClose();
  }
  function apply(){
    if(!panel.open||primary.disabled)return;
    const offer=offerFor(slots[row]);
    if(offer&&!shop.buy(offer.items)){
      render();
      if(!primary.disabled)info.textContent='Couldn’t save purchase. Try again.';
      return;
    }
    if(offer)beforeSet=null;
    if(!canApply()||!onCommit({...outfit})){
      render();
      info.textContent=offer?'Purchased. Equip again to retry saving.':'Couldn’t save outfit. Try again.';
      return;
    }
    equipped={...outfit};
    if(shop)render();
    else cancel();
  }
  rows.forEach((el, i) => {
    el.querySelectorAll('button').forEach((button, j) => {
      button.onclick = () => { selectRow(i); move(j ? 1 : -1, 0); };
    });
  });
  back.onclick=cancel;
  primary.onclick=apply;
  panel.oncancel=e=>{e.preventDefault();if(panel.open)onDismiss()};
  return {open, move, apply, cancel};
}
