const $ = selector => document.querySelector(selector)
const movie = $('#movie'), video = $('video'), play = $('#play')
const names = ['Joelbot gameplay trailer','Basin Plaza Boost','Palm River Raft','Splash Heights Spin','Crawler Escape','Lazy River','Disco Arena','Battery Pond','Filter Works Crossing','Raft Crossing','Park Panorama','Summit Slide Neon Tunnel','Summit Warden']
const pad = i => String(i).padStart(2,'0')
const strip = $('#strip'), viewer = $('dialog'), slider = $('#position')
let current = 0
const tiles = names.map((name,i)=>{
  const button = document.createElement('button'), image = new Image()
  image.alt = name
  image.src = i ? 't'+pad(i)+'.jpg' : 'trailer-thumb.jpg'
  button.append(image)
  button.onclick = ()=> show(i)
  strip.append(button)
  return button
})
function show(i){
  // The enlarged viewer cycles through stills only.
  if(viewer.open) i = i < 1 ? names.length-1 : i >= names.length ? 1 : i
  current = (i+names.length)%names.length
  if(current) video.pause()
  movie.hidden = current !== 0
  $('#expand').hidden = !current
  const el = tiles[current]
  tiles.forEach(t=>t.setAttribute('aria-current',String(t===el)))
  strip.scrollLeft = el.offsetLeft-tiles[0].offsetLeft-(strip.clientWidth-el.offsetWidth)/2
  if(current) for(const image of [$('#mainshot'),$('#large')]){
    image.src = pad(current)+'.jpg'
    image.alt = names[current]
  }
  slider.value = current+1
  $('#count').textContent = current+' / '+(names.length-1)
}
play.onclick = ()=> video.play().catch(()=>{play.hidden=true})
video.onplay = ()=>{play.hidden=true}
video.onpause = ()=>{play.hidden=false}
show(0)
slider.oninput = ()=> show(slider.value-1)
for(const b of document.querySelectorAll('[data-step]')) b.onclick = ()=>show(current+Number(b.dataset.step))
$('#expand').onclick = ()=>viewer.showModal()
$('#close').onclick = ()=>viewer.close()
viewer.onclick = e=>{if(e.target===viewer)viewer.close()}
document.addEventListener('keydown',e=>{
  if(e.target===video || e.target===slider || e.altKey || e.metaKey || e.ctrlKey)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault()
    show(current+(e.key==='ArrowLeft'?-1:1))
  }
})
for(const image of [$('#mainshot'),$('#large')]){
  let x
  image.ontouchstart = e=>{x=e.touches[0].clientX}
  image.ontouchend = e=>{
    const d=e.changedTouches[0].clientX-x
    if(Math.abs(d)>50){e.preventDefault();show(current-Math.sign(d))}
  }
}
for(const selector of ['.wish','#follow']){
  const buttons=document.querySelectorAll(selector)
  const original=buttons[0].textContent
  for(const b of buttons){
    b.setAttribute('aria-pressed','false')
    b.onclick=()=>{
      const enabled=b.getAttribute('aria-pressed')==='false'
      buttons.forEach(t=>{
        t.setAttribute('aria-pressed',String(enabled))
        t.textContent=enabled?(selector==='.wish'?'✓ On your wishlist':'✓ Following'):original
      })
      $('#feedback').textContent='Preview only · No Steam account changes'
    }
  }
}

const tagToggle = $('#show-tags'), moreTags = $('#more-tags')
tagToggle.onclick = ()=>{
  moreTags.hidden = !moreTags.hidden
  tagToggle.setAttribute('aria-expanded', String(!moreTags.hidden))
  tagToggle.setAttribute('aria-label', moreTags.hidden ? 'Show all 16 tags' : 'Show fewer tags')
  tagToggle.textContent = moreTags.hidden ? '+' : '−'
}

const platforms = document.querySelectorAll('#requirements button')
for (const button of platforms) {
  button.addEventListener('click', () => {
    for (const option of platforms) {
      const selected = option === button
      option.setAttribute('aria-pressed', String(selected))
      document.getElementById(option.getAttribute('aria-controls')).hidden = !selected
    }
  })
}
