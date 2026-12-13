/* footer: shells that react to the cursor, hiding the zip bag that holds the codes */
export function initShellFooter(toast = () => {}) {
  const ft = document.getElementById('ft')
  if (!ft) return
  const cv = ft.querySelector('#fc'), cx = cv.getContext('2d'), bag = ft.querySelector('#zipbag'), card = ft.querySelector('#zbcard'), zb = bag.parentElement
  let W = 0, H = 0, dpr = 1, shells = [], mx = -999, my = -999, raf = 0, visible = false
  // the logo's own shell (the --s mask), painted in the brand's colours: [light, main, edge]
  const TINTS = [ // soft, dusty shades that sit back into the warm footer photo
    ['#efd3d6', '#cf9ea9', '#9a6c78'], ['#f6e6df', '#dcbfb2', '#a88a7e'], ['#e6c2c4', '#bd858f', '#875863'], ['#eee0c2', '#cdb585', '#97825a'],
    ['#d9e0d3', '#a9b7a0', '#76856f'], ['#d8dde2', '#a6b1bd', '#727d89'], ['#e2d6de', '#b7a2b2', '#836f7f'], ['#efd5c4', '#cc9f86', '#976e59'],
  ]
  const sprites = TINTS.map(() => document.createElement('canvas'))
  const mark = new Image()
  mark.onload = () => TINTS.forEach(([light, main, edge], i) => {
    const o = sprites[i], w = 128, h = Math.round((w * mark.height) / mark.width)
    o.width = w + 4; o.height = h + 5
    const paint = (fill) => {
      const l = document.createElement('canvas'); l.width = w; l.height = h
      const c = l.getContext('2d'); c.drawImage(mark, 0, 0, w, h)
      c.globalCompositeOperation = 'source-in'; c.fillStyle = fill(c); c.fillRect(0, 0, w, h)
      return l
    }
    const c = o.getContext('2d')
    c.drawImage(paint(() => edge), 4, 5) // a darker copy underneath keeps neighbouring shells apart
    c.drawImage(paint((x) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, light); g.addColorStop(0.65, main); return g }), 0, 0)
  })
  const src = /url\(["']?(.*?)["']?\)/.exec(getComputedStyle(ft).getPropertyValue('--s'))
  if (src) mark.src = src[1]

  function size() {
    W = ft.clientWidth; H = ft.clientHeight
    dpr = Math.min(2, devicePixelRatio || 1)
    cv.width = W * dpr; cv.height = H * dpr
    cx.setTransform(dpr, 0, 0, dpr, 0, 0)
    zb.style.setProperty('--tx', `${15 + Math.random() * 50}%`)
  }
  function spawn() {
    const n = Math.min(110, Math.round(W / 12))
    shells = Array.from({ length: n }, (_, i) => ({ x: Math.random() * W, y: -Math.random() * H * 1.2, vx: 0, vy: 0, r: 22 + Math.random() * 13, a: Math.random() * 6.28, va: 0, i: i % TINTS.length }))
  }
  function step() {
    cx.clearRect(0, 0, W, H)
    for (const s of shells) {
      s.vy += 0.55
      const dx = s.x - mx, dy = s.y - my, d = Math.hypot(dx, dy)
      if (d < 130) { const f = ((130 - d) / 130) * 3.2; s.vx += (dx / (d || 1)) * f; s.vy += (dy / (d || 1)) * f - 0.4; s.va += (dx / (d || 1)) * 0.02 }
      s.vx *= 0.985; s.vy *= 0.985; s.va *= 0.95
      s.x += s.vx; s.y += s.vy; s.a += s.va
      if (s.x < s.r) { s.x = s.r; s.vx *= -0.4 }
      if (s.x > W - s.r) { s.x = W - s.r; s.vx *= -0.4 }
      if (s.y > H - s.r + 4) { s.y = H - s.r + 4; s.vy *= -0.25; s.vx *= 0.9 }
    }
    // shell-vs-shell collisions through a spatial grid (n log-ish instead of n²)
    const CELL = 64
    for (let pass = 0; pass < 2; pass++) {
      const grid = new Map()
      for (let i = 0; i < shells.length; i++) {
        const s = shells[i], key = ((s.x / CELL) | 0) + ((s.y / CELL) | 0) * 1000
        ;(grid.get(key) || grid.set(key, []).get(key)).push(i)
      }
      for (let i = 0; i < shells.length; i++) {
        const a = shells[i], cxk = (a.x / CELL) | 0, cyk = (a.y / CELL) | 0
        for (let gx = cxk - 1; gx <= cxk + 1; gx++) for (let gy = cyk - 1; gy <= cyk + 1; gy++) {
          const cell = grid.get(gx + gy * 1000)
          if (!cell) continue
          for (const j of cell) {
            if (j <= i) continue
            const b = shells[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * 0.82, d2 = dx * dx + dy * dy
            if (d2 < m * m && d2 > 0.01) { const d = Math.sqrt(d2), o = (m - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o }
          }
        }
      }
    }
    for (const s of shells) { cx.save(); cx.translate(s.x, s.y); cx.rotate(s.a); cx.drawImage(sprites[s.i], -s.r * 1.15, -s.r, s.r * 2.3, s.r * 2); cx.restore() }
    raf = visible && !document.hidden ? requestAnimationFrame(step) : 0
  }
  const wake = () => { if (visible && !document.hidden && !raf) raf = requestAnimationFrame(step) }
  let started = false
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible && !started) { started = true; size(); spawn() }
    wake()
  }, { threshold: 0.15 }).observe(ft)
  document.addEventListener('visibilitychange', wake)
  ft.addEventListener('pointermove', (e) => { const r = ft.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top })
  ft.addEventListener('pointerleave', () => { mx = my = -999 })
  addEventListener('resize', () => { if (started) { size(); spawn() } })
  cv.style.zIndex = 1; cv.style.pointerEvents = 'none'; ft.querySelector('.ft-img').style.zIndex = 0
  const open = () => { card.hidden = false; bag.setAttribute('aria-expanded', 'true') }
  bag.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open() })
  bag.addEventListener('click', () => { bag.classList.remove('go'); void bag.offsetWidth; bag.classList.add('go'); open() }) // reflow restarts the hop
  card.addEventListener('click', (e) => {
    const code = e.target.closest('[data-code]')?.dataset.code
    if (!code) return
    try { navigator.clipboard.writeText(code).catch(() => {}) } catch { /* clipboard unavailable */ }
    toast(`${code} copied`)
  })
}
