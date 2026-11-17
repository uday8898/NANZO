/* The layered cut-out game (outfits drawn over the girl, wardrobe patches). Kept for reference, NOT imported. */

/* ---------- get ready: the styling game ----------
   Pixel outfits hang in the two wardrobes. Tap one and it goes on her (and into your look below); tap it again to
   take it off. The match bar scores the look for the occasion; a dress, or a top and a bottom, completes it.
   The previous game (hotspots over a painted wardrobe, with shoes + bag) is kept in game-original.js, unused. */
const scene = $('#sc')
const OCC = ['Birthday', 'Bachelorette', 'Vacation', 'Date night']
let GM = {}
try { GM = JSON.parse($('#nzl-garments')?.textContent || '{}') } catch { /* no art: nothing to hang */ }
// slot, how well it suits each occasion (0..1), where it hangs [x1,y1,x2,y2 on the 1685x934 scene],
// and where it sits on her: { top, h } in scene px (it is centred on her at x 850; width follows the artwork)
const ITEMS = [
  { id: 'burgundy',   name: 'Burgundy sequin dress',    slot: 'dress',  s: [0.7, 1, 0.3, 1],   hang: [118, 284, 270, 574],   on: { top: 340, h: 232 } },
  { id: 'cherubtop',  name: 'Cherub top',               slot: 'top',    s: [0.8, 0.6, 1, 0.7], hang: [257, 286, 362, 429],   on: { top: 338, h: 150 } },
  { id: 'cherubskirt',name: 'Cherub maxi skirt',        slot: 'bottom', s: [0.8, 0.5, 1, 0.7], hang: [250, 422, 394, 690],   on: { top: 452, h: 300 } },
  { id: 'silver',     name: 'Silver off-shoulder dress',slot: 'dress',  s: [0.8, 1, 0.2, 0.9], hang: [349, 322, 507, 528],   on: { top: 340, h: 215 } },
  { id: 'softpink',   name: 'Soft pink sequin dress',   slot: 'dress',  s: [1, 0.8, 0.6, 0.8], hang: [477, 284, 606, 578],   on: { top: 340, h: 228 } },
  { id: 'cape',       name: 'Sheer cape wrap',          slot: 'outer',  s: [0.7, 0.8, 0.5, 0.9], hang: [1082, 294, 1296, 606], on: { top: 334, h: 190 } },
  { id: 'embtop',     name: 'Embroidered crop top',     slot: 'top',    s: [0.7, 0.5, 1, 0.7], hang: [1144, 351, 1242, 432], on: { top: 338, h: 125 } },
  { id: 'embskirt',   name: 'Embroidered patchwork skirt', slot: 'bottom', s: [0.7, 0.5, 1, 0.7], hang: [1146, 426, 1249, 530], on: { top: 452, h: 112 } },
  { id: 'pearltop',   name: 'Pearl quilted crop top',   slot: 'top',    s: [0.9, 0.8, 0.6, 0.9], hang: [1302, 281, 1424, 429], on: { top: 338, h: 130 } },
  { id: 'pearlskirt', name: 'Pearl quilted mini skirt', slot: 'bottom', s: [0.9, 0.8, 0.5, 0.9], hang: [1289, 428, 1436, 562], on: { top: 452, h: 108 } },
  { id: 'lace',       name: 'Pink lace slip dress',     slot: 'dress',  s: [0.6, 0.9, 0.4, 1], hang: [1434, 286, 1592, 568], on: { top: 340, h: 236 } },
].filter((it) => GM[it.id])
const CELLS = [['top', 'Top / dress'], ['bottom', 'Bottom'], ['outer', 'Cape']]
const SW = 1685, SH = 934, GIRL_X = 850
const DEMO_PRICE = 4200

let occ = 1
let look = {} // slot -> item ("dress" fills top + bottom)
let styled = parseInt(store.get('nzl_styled') || '0', 10) || 0
let wasComplete = false
const hotBtns = new Map(), wornImgs = new Map(), cuts = new Map()
const thumb = (it) => GM[it.id]

/* ---- UI scaffolding ---- */
const gocc = $('#gocc'), tray = $('#tray')
tray.style.gridTemplateColumns = `repeat(${CELLS.length}, minmax(0, 1fr))`
tray.style.maxWidth = '560px'; tray.style.margin = '0 auto'
OCC.forEach((name, i) => {
  const b = document.createElement('button')
  b.type = 'button'; b.className = 'gm-chip'; b.textContent = name
  b.addEventListener('click', () => { occ = i; render() })
  gocc.appendChild(b)
})
const cells = CELLS.map(([slot, label]) => {
  const el = document.createElement('div')
  el.className = 'gm-cell'; el.dataset.slot = slot
  tray.appendChild(el)
  return { slot, label, el }
})
const slotItem = (slot) => (slot === 'top' ? look.dress || look.top : slot === 'bottom' ? (look.dress ? null : look.bottom) : look[slot])
const worn = () => [...new Set(Object.values(look).filter(Boolean))]

function score() {
  const items = worn()
  const outfit = !!look.dress || !!(look.top && look.bottom)
  const missing = []
  if (!outfit) missing.push(look.top ? 'a bottom' : look.bottom ? 'a top' : 'a dress or a top and bottom')
  const pct = items.length ? Math.round((items.reduce((n, i) => n + i.s[occ], 0) / items.length) * 100) : 0
  return { items, pct, missing, complete: outfit }
}

/* ---- the girl: worn pieces are layered over her, hung pieces fade to a ghost while worn ---- */
const Z = { dress: 11, bottom: 11, top: 12, outer: 13 }
let placed = null
function paintGirl() {
  const on = new Set(worn())
  ITEMS.forEach((it) => {
    let im = wornImgs.get(it)
    if (on.has(it)) {
      if (!im) {
        im = document.createElement('img')
        im.src = GM[it.id]; im.alt = ''; im.className = 'gw-on'; im.draggable = false
        im.style.cssText = `top:${it.on.top / (SH / 100)}%;height:${it.on.h / (SH / 100)}%;left:${GIRL_X / (SW / 100)}%;z-index:${Z[it.slot]}`
        im.addEventListener('click', () => pick(it, hotBtns.get(it)))
        scene.appendChild(im)
        wornImgs.set(it, im)
      }
      im.classList.toggle('pop', placed === it)
    } else if (im) {
      im.classList.add('off')
      const gone = im
      wornImgs.delete(it)
      setTimeout(() => gone.remove(), 260)
    }
  })
  scene.classList.toggle('is-dressed', on.size > 0)
}

function render() {
  $$('.gm-chip', gocc).forEach((b, i) => { b.classList.toggle('on', i === occ); b.setAttribute('aria-pressed', String(i === occ)) })
  cells.forEach(({ slot, label, el }) => {
    const it = slotItem(slot)
    const dressBottom = slot === 'bottom' && look.dress
    el.classList.toggle('on', !!it)
    el.classList.toggle('off', !!dressBottom)
    el.innerHTML = `${it ? `<img alt="${esc(it.name)}" src="${thumb(it)}"${placed === it ? ' class="pop"' : ''}>` : ''}<small>${dressBottom ? 'Dress' : label}</small>`
  })
  hotBtns.forEach((b, it) => b.classList.toggle('is-worn', worn().includes(it)))
  cuts.forEach((im, it) => im.classList.toggle('gone', worn().includes(it)))
  paintGirl()

  const s = score()
  $('#gbar').style.width = `${s.pct}%`
  $('#gpct').textContent = s.items.length ? `${s.pct}%` : ''
  let msg
  if (!s.items.length) msg = 'Pick outfits from the wardrobes.'
  else if (!s.complete) msg = `Still missing: ${s.missing.join(', ')}.`
  else if (s.pct >= 90) msg = 'Main character. Screenshot this look.'
  else if (s.pct >= 75) msg = 'So cute. Swap one piece to hit 100%.'
  else msg = `Hmm, not very ${OCC[occ].toLowerCase()}. Try a swap?`
  $('#gmsg').textContent = msg
  $('#gstars').textContent = s.complete ? (s.pct >= 90 ? '★★★' : s.pct >= 75 ? '★★☆' : '★☆☆') : ''
  $('#gcount').textContent = `Looks styled: ${styled}`
  $('#atc').disabled = !s.items.length

  if (s.complete && !wasComplete) celebrate(s)
  wasComplete = s.complete
  placed = null
}

function say(text) {
  const bub = $('#bub')
  bub.textContent = text
  bub.classList.add('on')
  clearTimeout(bub.t); bub.t = setTimeout(() => bub.classList.remove('on'), 2600)
}
function sparkle(n, x = 50, y = 46) {
  if (reduce) return
  for (let i = 0; i < n; i++) {
    const sp = document.createElement('span')
    sp.className = 'sp'; sp.textContent = '✦'
    const a = Math.random() * 6.28, d = 50 + Math.random() * 90
    sp.style.cssText = `left:${x}%;top:${y}%;--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;margin-left:${Math.random() * 40 - 20}px`
    scene.appendChild(sp)
    setTimeout(() => sp.remove(), 1200)
  }
  scene.classList.remove('bump'); void scene.offsetWidth; scene.classList.add('bump')
}
function celebrate(s) {
  styled++
  store.set('nzl_styled', String(styled))
  say(s.pct >= 90 ? 'OBSESSED. Look complete!' : 'Look complete!')
  sparkle(18)
}

/* ---- picking ---- */
function toggle(it) {
  const had = worn().includes(it)
  if (had) Object.keys(look).forEach((k) => { if (look[k] === it) delete look[k] })
  else if (it.slot === 'dress') { delete look.top; delete look.bottom; look.dress = it }
  else { if (it.slot === 'top' || it.slot === 'bottom') delete look.dress; look[it.slot] = it }
  return !had
}
const cellFor = (it) => cells.find((c) => c.slot === (it.slot === 'dress' ? 'top' : it.slot))?.el

function pick(it, btn, delay = 0) {
  const added = toggle(it)
  if (!added) { render(); return say(`${it.name} goes back in the wardrobe.`) }
  placed = it
  const target = cellFor(it)
  flyToBag({ fromRect: btn.getBoundingClientRect(), to: target, image: thumb(it), radius: '10px', size: 54, delay }).then(render)
  render() // she puts it on straight away; the tray fills as the piece lands
  say(`Ooh. The ${it.name.toLowerCase()}.`)
  sparkle(7, 50, 46)
}

const HANG = { hangL: [120, 226, 610, 308], hangR: [1075, 226, 1595, 308] }
Object.entries(HANG).forEach(([key, [x1, y1, x2, y2]]) => {
  if (!GM[key]) return
  const hi = document.createElement('img')
  hi.src = GM[key]; hi.alt = ''; hi.className = 'gw-hang'; hi.draggable = false
  hi.style.cssText = `left:${x1 / (SW / 100)}%;top:${y1 / (SH / 100)}%;width:${(x2 - x1) / (SW / 100)}%;height:${(y2 - y1) / (SH / 100)}%`
  scene.appendChild(hi)
})

ITEMS.forEach((it) => {
  const [x1, y1, x2, y2] = it.hang
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'gw'
  b.style.cssText = `left:${x1 / (SW / 100)}%;top:${y1 / (SH / 100)}%;width:${(x2 - x1) / (SW / 100)}%;height:${(y2 - y1) / (SH / 100)}%`
  b.setAttribute('aria-label', `${it.name}, ${it.slot === 'dress' ? 'dress' : it.slot}`)
  b.innerHTML = `<span class="p">${esc(it.name)}</span>`
  b.addEventListener('click', () => pick(it, b))
  hotBtns.set(it, b)
  if (GM[it.id + '_c']) {
    const ci = document.createElement('img')
    ci.src = GM[it.id + '_c']; ci.alt = ''; ci.className = 'gw-cut'; ci.draggable = false
    ci.style.cssText = `left:${x1 / (SW / 100)}%;top:${y1 / (SH / 100)}%;width:${(x2 - x1) / (SW / 100)}%;height:${(y2 - y1) / (SH / 100)}%`
    scene.appendChild(ci)
    cuts.set(it, ci)
  }
  scene.appendChild(b)
})

/* ---- actions ---- */
const rnd = (a) => a[(Math.random() * a.length) | 0]
const bySlot = (s) => ITEMS.filter((h) => h.slot === s)
$('#gshuf').addEventListener('click', () => {
  look = {}; wasComplete = false
  const next = []
  if (Math.random() < 0.45 && bySlot('dress').length) next.push(rnd(bySlot('dress')))
  else if (bySlot('top').length && bySlot('bottom').length) next.push(rnd(bySlot('top')), rnd(bySlot('bottom')))
  if (Math.random() < 0.4 && bySlot('outer').length) next.push(rnd(bySlot('outer')))
  next.forEach((it, i) => {
    if (it.slot === 'dress') { delete look.top; delete look.bottom; look.dress = it }
    else { if (it.slot === 'top' || it.slot === 'bottom') delete look.dress; look[it.slot] = it }
    flyToBag({ fromRect: hotBtns.get(it).getBoundingClientRect(), to: cellFor(it), image: thumb(it), radius: '10px', size: 50, delay: i * 140 }).then(() => { if (i === next.length - 1) render() })
  })
  say('Surprise! Does she like it?')
  render()
})
$('#grst').addEventListener('click', () => { look = {}; wasComplete = false; render(); say('Fresh start. What are we wearing?') })

$('#atc').addEventListener('click', () => {
  const items = worn()
  if (!items.length) return toast('Pick an outfit from the wardrobes first')
  const lines = [], missing = []
  items.forEach((it) => {
    const cell = cellFor(it)
    const rect = cell.getBoundingClientRect()
    // match each piece to a real product by name (e.g. a product titled "Cherub maxi skirt")
    const hit = pieces.find((p) => p.variants && (p.title.toLowerCase().includes(it.name.toLowerCase()) || it.name.toLowerCase().includes(p.title.toLowerCase())))
    if (hit) {
      const l = lineFor(hit, hit.sizes.includes('M') ? 'M' : hit.sizes[0], rect, 58)
      if (l) { l.fly.image = thumb(it) || l.fly.image; return lines.push(l) }
    }
    if (!live) {
      lines.push({ id: undefined, quantity: 1, meta: { key: it.name, title: it.name, size: '', price: DEMO_PRICE, image: thumb(it), url: '' }, fly: { fromRect: rect, image: thumb(it), radius: '10px', size: 58 } })
    } else missing.push(it.name)
  })
  if (lines.length) addToBag(lines, lines.length > 1 ? `Your look (${lines.length} pieces)` : lines[0].meta.title)
  if (missing.length) toast(`Not in the shop yet: ${missing.join(', ')}`)
})
render()

