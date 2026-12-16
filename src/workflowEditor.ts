import gsap from 'gsap'
import './workflowEditor.scss'

/**
 * A workflow editor as a hero scene: eight blocks form a branching scenario, a light
 * comet runs along the connections and every finished step lands in the run log.
 * Blocks can be dragged (pointer or arrow keys) and the connections re-route live.
 * No framework: give it a host element.
 */
export type WorkflowTheme = 'dark' | 'light'

export interface WorkflowNode {
  id: string
  title: string
  sub: string
  /** Line added to the run log when the block finishes. */
  log: string
  /** SVG path for a 24x24 stroke icon. */
  icon: string
  tone: 'blue' | 'violet' | 'lime' | 'amber'
  /** Position of the top-left corner, percent of the canvas. */
  x: number
  y: number
  /** The centre block of the scenario. */
  hub?: boolean
}

export interface WorkflowOptions {
  theme?: WorkflowTheme
  /** Show the finished state and do not animate (use for reduced motion). */
  still?: boolean
  fileName?: string
  nodes?: WorkflowNode[]
  links?: [string, string][]
  /** Blocks in one step run at the same time. */
  steps?: string[][]
}

export const defaultNodes: WorkflowNode[] = [
  { id: 'form', title: 'Website request', sub: 'Webhook · #1842', log: 'Request #1842 received', tone: 'blue', x: 55, y: 7, icon: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h4' },
  { id: 'check', title: 'Validate data', sub: 'Condition · yes / no', log: 'Data validated', tone: 'amber', x: 12.5, y: 22, icon: 'M12 3l9 9-9 9-9-9zM8.5 12l2.5 2.5 4.5-5' },
  { id: 'engine', title: 'Automation', sub: 'Workflow engine', log: 'Scenario started', tone: 'violet', x: 36, y: 39.5, hub: true, icon: 'M13 2L4 14h7l-1 8 9-12h-7z' },
  { id: 'email', title: 'Client email', sub: 'Confirmation', log: 'Email sent', tone: 'blue', x: 2.5, y: 47, icon: 'M3 6h18v12H3zM3 7l9 7 9-7' },
  { id: 'report', title: 'Report', sub: 'Spreadsheet', log: 'Report updated', tone: 'lime', x: 69.5, y: 26.5, icon: 'M4 20V10M10 20V4M16 20v-7M2 20h20' },
  { id: 'crm', title: 'CRM', sub: 'New client', log: 'Client added to CRM', tone: 'violet', x: 10.5, y: 78, icon: 'M8 11a4 4 0 100-8 4 4 0 000 8zM2 21a6 6 0 0112 0M17 8v6M14 11h6' },
  { id: 'payment', title: 'Payment', sub: 'Invoice', log: 'Invoice paid', tone: 'lime', x: 49, y: 80, icon: 'M3 6h18v12H3zM3 10h18M7 15h4' },
  { id: 'notify', title: 'Notification', sub: 'Telegram', log: 'Team notified', tone: 'blue', x: 69, y: 60, icon: 'M22 3L2 11l7 2 2 7 4-5 5 4z' },
]

export const defaultLinks: [string, string][] = [
  ['form', 'check'],
  ['check', 'engine'],
  ['engine', 'email'],
  ['engine', 'report'],
  ['engine', 'crm'],
  ['engine', 'payment'],
  ['engine', 'notify'],
]

export const defaultSteps: string[][] = [['form'], ['check'], ['engine'], ['email', 'report'], ['crm'], ['payment', 'notify']]

type Box = { x: number; y: number; w: number; h: number }

/** Cubic route between two blocks: top/bottom sides when stacked, left/right when level. */
function connect(a: Box, b: Box) {
  const below = b.y > a.y + a.h + 8
  const above = b.y + b.h < a.y - 8
  if (below || above) {
    const s = below ? 1 : -1
    const p1 = { x: a.x + a.w / 2, y: below ? a.y + a.h : a.y }
    const p2 = { x: b.x + b.w / 2, y: below ? b.y : b.y + b.h }
    const k = Math.max(26, Math.abs(p2.y - p1.y) * 0.55)
    return { p1, p2, d: `M${p1.x} ${p1.y} C${p1.x} ${p1.y + s * k} ${p2.x} ${p2.y - s * k} ${p2.x} ${p2.y}` }
  }
  const s = b.x + b.w / 2 >= a.x + a.w / 2 ? 1 : -1
  const p1 = { x: s > 0 ? a.x + a.w : a.x, y: a.y + a.h / 2 }
  const p2 = { x: s > 0 ? b.x : b.x + b.w, y: b.y + b.h / 2 }
  const k = Math.max(22, Math.abs(p2.x - p1.x) * 0.5)
  return { p1, p2, d: `M${p1.x} ${p1.y} C${p1.x + s * k} ${p1.y} ${p2.x - s * k} ${p2.y} ${p2.x} ${p2.y}` }
}

const SVG = 'http://www.w3.org/2000/svg'

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) {
  const el = document.createElement(tag)
  el.className = className
  if (text !== undefined) el.textContent = text
  return el
}

function makeSvg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>) {
  const el = document.createElementNS(SVG, tag)
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value))
  return el
}

export function createWorkflowEditor(host: HTMLElement, options: WorkflowOptions = {}) {
  const nodes = options.nodes ?? defaultNodes
  const links = options.links ?? defaultLinks
  const steps = options.steps ?? defaultSteps
  const still = options.still ?? false
  const linkId = (from: string, to: string) => `${from}-${to}`

  // --- markup ---------------------------------------------------------------------
  const root = make('div', 'wf')
  root.dataset.theme = options.theme ?? 'dark'

  const bar = make('header', 'wf__bar')
  const dots = make('span', 'wf__dots')
  dots.append(make('i', ''), make('i', ''), make('i', ''))
  const file = make('span', 'wf__file', options.fileName ?? 'Request → payment')
  file.append(make('small', '', '.flow'))
  const phase = make('span', 'wf__phase', 'Ready')
  const runButton = make('button', 'wf__btn wf__btn--run', 'Run')
  const resetButton = make('button', 'wf__btn', 'Reset')
  runButton.type = resetButton.type = 'button'
  resetButton.hidden = true
  const progress = make('span', 'wf__progress')
  const progressFill = make('i', '')
  progress.append(progressFill)
  bar.append(dots, file, phase, runButton, resetButton, progress)

  const board = make('div', 'wf__canvas')
  const svg = makeSvg('svg', { class: 'wf__wires', 'aria-hidden': 'true' })
  const groups = new Map<string, SVGGElement>()
  const comets = new Map<string, SVGCircleElement[]>()
  links.forEach(([from, to]) => {
    const id = linkId(from, to)
    const group = makeSvg('g', {})
    group.append(
      makeSvg('path', { class: 'wf__wire', pathLength: '1', d: 'M0 0' }),
      makeSvg('path', { class: 'wf__flow', d: 'M0 0' }),
      makeSvg('circle', { class: 'wf__port', r: '3.5' }),
      makeSvg('circle', { class: 'wf__port', r: '3.5' }),
    )
    groups.set(id, group)
    svg.append(group)
  })
  links.forEach(([from, to]) => {
    const tail = Array.from({ length: 5 }, (_, i) =>
      makeSvg('circle', { class: 'wf__comet', r: `${5.5 - (i + 1) * 0.8}`, opacity: `${1.15 - (i + 1) * 0.2}` }),
    )
    comets.set(linkId(from, to), tail)
    svg.append(...tail)
  })
  board.append(svg)

  const nodeEls = new Map<string, HTMLElement>()
  nodes.forEach((node) => {
    const el = make('div', `wf__node tone-${node.tone}${node.hub ? ' wf__node--hub' : ''}`)
    el.style.setProperty('--x', `${node.x}%`)
    el.style.setProperty('--y', `${node.y}%`)
    el.tabIndex = 0
    el.setAttribute('aria-label', `${node.title}: drag or move with arrow keys`)
    const card = make('div', 'wf__card')
    const icon = make('span', 'wf__icon')
    const glyph = makeSvg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' })
    glyph.append(makeSvg('path', { d: node.icon }))
    icon.append(glyph)
    const text = make('span', 'wf__text')
    text.append(make('strong', '', node.title), make('small', '', node.sub))
    card.append(icon, text, make('span', 'wf__status'))
    el.append(card)
    nodeEls.set(node.id, el)
    board.append(el)
  })
  board.append(make('p', 'wf__hint', 'Drag the blocks'))

  const footer = make('footer', 'wf__log')
  const line = make('p', 'wf__line', 'Waiting for an event…')
  line.setAttribute('aria-live', 'off')
  const count = make('span', 'wf__count', `0 / ${nodes.length}`)
  footer.append(line, count)
  root.append(bar, board, footer)
  host.append(root)

  // --- state ----------------------------------------------------------------------
  let done = 0
  let clock = 0
  const touched = new Set<string>()
  const paint = () => {
    const state = done === nodes.length ? 'done' : touched.size ? 'running' : 'ready'
    phase.textContent = state === 'done' ? 'Completed' : state === 'running' ? 'Running' : 'Ready'
    phase.dataset.state = state
    count.textContent = `${done} / ${nodes.length}`
    progressFill.style.scale = `${done / nodes.length} 1`
    links.forEach(([from, to]) => groups.get(linkId(from, to))!.classList.toggle('is-lit', touched.has(to)))
  }
  const activate = (id: string) => {
    touched.add(id)
    nodeEls.get(id)!.classList.add('is-active')
    paint()
  }
  const finish = (id: string) => {
    touched.add(id)
    const el = nodeEls.get(id)!
    el.classList.remove('is-active')
    el.classList.add('is-done')
    done += 1
    clock += 0.18 + done * 0.03
    const tick = make('b', '', '✓')
    line.replaceChildren(tick, make('span', '', nodes.find((n) => n.id === id)!.log), make('time', '', `${clock.toFixed(2)} s`))
    paint()
  }
  const clear = () => {
    done = 0
    clock = 0
    touched.clear()
    nodeEls.forEach((el) => el.classList.remove('is-active', 'is-done'))
    line.textContent = 'Waiting for an event…'
    paint()
  }

  // --- connections follow the blocks ----------------------------------------------
  const boxOf = (id: string): Box => {
    const r = nodeEls.get(id)!.getBoundingClientRect()
    const o = board.getBoundingClientRect()
    return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }
  }
  const updateWires = () => {
    svg.setAttribute('viewBox', `0 0 ${board.clientWidth} ${board.clientHeight}`)
    links.forEach(([from, to]) => {
      const { p1, p2, d } = connect(boxOf(from), boxOf(to))
      const group = groups.get(linkId(from, to))!
      group.querySelectorAll('path').forEach((path) => path.setAttribute('d', d))
      group.querySelectorAll('circle').forEach((port, i) => {
        port.setAttribute('cx', `${(i ? p2 : p1).x}`)
        port.setAttribute('cy', `${(i ? p2 : p1).y}`)
      })
    })
  }

  // --- scenario -------------------------------------------------------------------
  let sequence: gsap.core.Timeline | undefined
  const comet = (id: string) => {
    const tail = comets.get(id)!
    const path = groups.get(id)!.querySelector('path')!
    const proxy = { value: 0 }
    return gsap.to(proxy, {
      value: 1,
      duration: 0.75,
      ease: 'power1.inOut',
      onStart: () => gsap.set(tail, { autoAlpha: 1 }),
      onUpdate: () => {
        const length = path.getTotalLength()
        tail.forEach((dot, i) => {
          const p = path.getPointAtLength(length * Math.max(0, proxy.value - i * 0.045))
          dot.setAttribute('cx', `${p.x}`)
          dot.setAttribute('cy', `${p.y}`)
        })
      },
      onComplete: () => gsap.set(tail, { autoAlpha: 0 }),
    })
  }
  const run = () => {
    sequence?.kill()
    clear()
    comets.forEach((tail) => gsap.set(tail, { autoAlpha: 0 }))
    if (still) {
      steps.flat().forEach(finish)
      return
    }
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 2.6 })
    tl.call(clear)
    steps.forEach((step) => {
      const label = `step-${step.join('-')}`
      tl.addLabel(label, '>')
      step.forEach((id) => links.filter(([, to]) => to === id).forEach(([from]) => tl.add(comet(linkId(from, id)), label)))
      tl.call(() => step.forEach(activate))
      step.forEach((id) => {
        tl.fromTo(nodeEls.get(id)!.firstElementChild, { scale: 0.96 }, { scale: 1, duration: 0.5, ease: 'back.out(2.4)', immediateRender: false }, '<')
      })
      tl.call(() => step.forEach(finish), undefined, '+=0.15')
    })
    sequence = tl
  }
  runButton.addEventListener('click', run)

  // --- spotlight and dragging -----------------------------------------------------
  const abort = new AbortController()
  const { signal } = abort
  board.addEventListener(
    'pointermove',
    (event) => {
      const r = board.getBoundingClientRect()
      board.style.setProperty('--gx', `${event.clientX - r.left}px`)
      board.style.setProperty('--gy', `${event.clientY - r.top}px`)
    },
    { signal },
  )

  let zTop = 10
  const place = (el: HTMLElement, wantX: number, wantY: number) => {
    const nr = el.getBoundingClientRect()
    const rr = board.getBoundingClientRect()
    const baseLeft = nr.left - rr.left - Number(gsap.getProperty(el, 'x'))
    const baseTop = nr.top - rr.top - Number(gsap.getProperty(el, 'y'))
    gsap.to(el, {
      x: gsap.utils.clamp(6 - baseLeft, rr.width - 6 - nr.width - baseLeft, wantX),
      y: gsap.utils.clamp(6 - baseTop, rr.height - 6 - nr.height - baseTop, wantY),
      duration: 0.22,
      ease: 'power3.out',
      overwrite: 'auto',
    })
    resetButton.hidden = false
  }
  nodeEls.forEach((el) => {
    let start = { x: 0, y: 0 }
    let origin = { x: 0, y: 0 }
    let moved = false
    const release = (event: PointerEvent) => {
      if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId)
      if (moved && !still) gsap.fromTo(el.firstElementChild, { scale: 1.07 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.5)' })
      moved = false
      el.classList.remove('is-held')
      root.classList.remove('is-dragging')
    }
    el.addEventListener(
      'pointerdown',
      (event) => {
        if (event.button !== 0) return
        start = { x: event.clientX, y: event.clientY }
        origin = { x: Number(gsap.getProperty(el, 'x')), y: Number(gsap.getProperty(el, 'y')) }
        moved = false
        el.style.zIndex = String(++zTop)
        el.setPointerCapture(event.pointerId)
      },
      { signal },
    )
    el.addEventListener(
      'pointermove',
      (event) => {
        if (!el.hasPointerCapture(event.pointerId)) return
        const dx = event.clientX - start.x
        const dy = event.clientY - start.y
        if (!moved && Math.hypot(dx, dy) < 4) return
        moved = true
        el.classList.add('is-held')
        root.classList.add('is-dragging')
        place(el, origin.x + dx, origin.y + dy)
      },
      { signal },
    )
    el.addEventListener('pointerup', release, { signal })
    el.addEventListener('pointercancel', release, { signal })
    el.addEventListener(
      'keydown',
      (event) => {
        const size = event.shiftKey ? 40 : 16
        const delta = ({ ArrowLeft: [-size, 0], ArrowRight: [size, 0], ArrowUp: [0, -size], ArrowDown: [0, size] } as Record<string, [number, number]>)[event.key]
        if (!delta) return
        event.preventDefault()
        place(el, Number(gsap.getProperty(el, 'x')) + delta[0], Number(gsap.getProperty(el, 'y')) + delta[1])
      },
      { signal },
    )
  })
  const resetLayout = () => {
    gsap.to([...nodeEls.values()], { x: 0, y: 0, duration: still ? 0 : 0.85, ease: 'expo.inOut', stagger: still ? 0 : 0.03, overwrite: 'auto' })
    nodeEls.forEach((el) => (el.style.zIndex = ''))
    zTop = 10
    resetButton.hidden = true
  }
  resetButton.addEventListener('click', resetLayout)

  // --- playback -------------------------------------------------------------------
  const resize = new ResizeObserver(updateWires)
  resize.observe(board)
  let playing = false
  let started = false
  const play = () => {
    if (playing) return
    playing = true
    gsap.ticker.add(updateWires)
    if (started) {
      sequence?.resume()
      return
    }
    started = true
    updateWires()
    if (still) return run()
    const els = [...nodeEls.values()]
    const wires = svg.querySelectorAll('.wf__wire')
    sequence = gsap
      .timeline({ onComplete: run })
      .fromTo(els, { autoAlpha: 0, scale: 0.86 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(1.7)', stagger: 0.07 })
      .fromTo(wires, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut', stagger: 0.06 }, '-=0.55')
  }
  const pause = () => {
    if (!playing) return
    playing = false
    gsap.ticker.remove(updateWires)
    sequence?.pause()
  }
  const dispose = () => {
    pause()
    sequence?.kill()
    abort.abort()
    resize.disconnect()
    root.remove()
  }
  const setTheme = (theme: WorkflowTheme) => {
    root.dataset.theme = theme
  }
  paint()

  return { play, pause, run, resetLayout, setTheme, dispose }
}
