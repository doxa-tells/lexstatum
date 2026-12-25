import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText)
ScrollTrigger.config({ ignoreMobileResize: true })
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const anim = document.documentElement.classList.contains('anim')
// на сенсорных экранах прокрутка остаётся полностью родной: ничего не двигаем скриптом вслед за пальцем
const touch = matchMedia('(hover:none)').matches
const head = $('.head'), burger = $('.burger'), menu = $('.menu')

/* плавная прокрутка */
let lenis
if (anim && !touch) {
  lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 1.05 })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
}
const go = (el) => (lenis ? lenis.scrollTo(el, { duration: 1.5, force: true }) : el.scrollIntoView({ behavior: anim ? 'smooth' : 'auto' }))

/* меню */
const setMenu = (on) => {
  menu.classList.toggle('on', on); menu.inert = !on
  burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? 'Закрыть меню' : 'Меню')
  $('#main').inert = on
  document.body.style.overflow = on ? 'hidden' : ''
  on ? lenis?.stop() : lenis?.start()
  tone()
}
burger.addEventListener('click', () => setMenu(!menu.classList.contains('on')))
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('on')) { setMenu(false); burger.focus() } })

/* цвет шапки зависит от того, что под ней */
const light = $$('.services,.compare,.faq'), areas = $('.areas')
let areasOpen = false
function tone() {
  const y = 44, under = (el) => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom > y }
  head.classList.toggle('dark', !menu.classList.contains('on') && (light.some(under) || (anim && under(areas) && !areasOpen)))
}
let last = 0
const onScroll = () => {
  const y = scrollY
  if (Math.abs(y - last) > 6) { head.classList.toggle('out', y > last && y > 120 && !menu.classList.contains('on')); last = y }
  tone()
}
let queued = false
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll() }) } }, { passive: true }); addEventListener('resize', tone); tone()
head.addEventListener('focusin', () => head.classList.remove('out'))

/* вкладки услуг */
const tabs = $$('[data-tab]')
const openTab = (id, focus) => {
  tabs.forEach((t) => { const on = t.dataset.tab === id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus() })
  $$('.panel').forEach((p) => p.toggleAttribute('data-off', p.id !== 'panel-' + id))
  if (anim) gsap.fromTo($$(`#panel-${id} .row`), { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.05, clearProps: 'all' })
  ScrollTrigger.refresh()
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => openTab(t.dataset.tab))
  t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) openTab(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true) })
})

/* раскрытие строк */
$$('.row').forEach((row) => {
  const body = $('.row__b', row)
  $('summary', row).addEventListener('click', (e) => {
    if (!anim) return
    e.preventDefault()
    const closing = row.open && !row.dataset.closing
    gsap.killTweensOf(body)
    if (closing) {
      row.dataset.closing = 1
      gsap.to(body, { height: 0, duration: 0.55, ease: 'power3.inOut', onComplete: () => { row.open = false; delete row.dataset.closing; body.style.height = ''; ScrollTrigger.refresh() } })
    } else {
      const from = row.open ? body.offsetHeight : 0
      delete row.dataset.closing; row.open = true
      gsap.fromTo(body, { height: from }, { height: 'auto', duration: 0.7, ease: 'expo.out', onComplete: () => ScrollTrigger.refresh() })
    }
  })
})

/* ссылки внутри страницы */
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return
  const el = $(a.getAttribute('href')); if (!el) return
  e.preventDefault()
  if (menu.classList.contains('on')) setMenu(false)
  if (a.dataset.open) openTab(a.dataset.open)
  if (a.dataset.topic) $(`[name=topic][value="${a.dataset.topic}"]`).checked = true
  go(el)
  if (a.classList.contains('skip')) { el.tabIndex = -1; el.focus({ preventScroll: true }) }
})

/* запрос: WhatsApp, если номер указан в content.js, иначе копирование */
const form = $('.card')
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const d = new FormData(form), msg = $('.card__msg'), text = (d.get('text') || '').trim()
  if (!text) { msg.textContent = 'Опишите задачу хотя бы в двух словах.'; form.text.focus(); return }
  const name = (d.get('name') || '').trim()
  const out = `Здравствуйте!${name ? ` Меня зовут ${name}.` : ''}\nТема: ${d.get('topic')}\n\n${text}`
  if (form.dataset.wa) { open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(out)}`, '_blank', 'noopener'); return }
  try { await navigator.clipboard.writeText(out); msg.textContent = 'Запрос скопирован. Вставьте его в сообщение юристу.' }
  catch { msg.textContent = 'Не удалось скопировать. Выделите текст и скопируйте вручную.' }
})

/* логотип во всю ширину */
const word = $('.hero__word'), wordIn = $('span', word)
const fit = () => {
  word.style.fontSize = '100px'
  const s = getComputedStyle(word), room = word.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
  word.style.fontSize = (100 * room) / (wordIn.offsetWidth - 10) + 'px'
}

const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise((r) => setTimeout(r, ms))])
if (anim) wait(document.fonts.ready, 1500).then(motion)
else { document.fonts.ready.then(fit); addEventListener('resize', fit) }

function motion() {
  fit(); let w = innerWidth
  addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; fit() } })
  const wide = () => innerWidth > innerHeight

  /* вход: из темноты проявляется окно и одним движением раскрывается, следом мягко поднимается текст */
  const letters = new SplitText(wordIn, { type: 'chars' })
  fit()
  const h1 = new SplitText('.hero h1', { type: 'lines' })
  const box = $('.hero__img'), photo = $('img', box)
  const o = { v: wide() ? 22 : 32, h: wide() ? 40 : 30, r: 300 }
  const drawHero = () => { box.style.clipPath = `inset(${o.v}% ${o.h}% ${o.v}% ${o.h}% round ${o.r}px)` }
  drawHero()
  const intro = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
    .fromTo(photo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7, ease: 'power1.out' }, 0)
    .fromTo(photo, { scale: 1.22 }, { scale: 1, duration: 2.1, ease: 'power2.inOut' }, 0)
    .to(o, { v: 0, h: 0, r: 0, duration: 1.7, ease: 'power2.inOut', onUpdate: drawHero, onComplete: () => (box.style.clipPath = '') }, 0.1)
    .from(letters.chars, { yPercent: 45, autoAlpha: 0, duration: 1.2, stagger: 0.045 }, 1)
    .from(h1.lines, { y: 26, autoAlpha: 0, duration: 1.1, stagger: 0.1 }, 1.15)
    .from('.hero .line', { scaleX: 0, duration: 1.3 }, 1.2)
    .from('.hero__tags .tag', { y: 20, autoAlpha: 0, duration: 1, stagger: 0.07, clearProps: 'all' }, 1.3)
    .from('.head > *', { autoAlpha: 0, duration: 1, stagger: 0.06, clearProps: 'all' }, 1.2)
  // старт только когда фото готово к показу и вся разметка анимаций уже посчитана
  wait(photo.decode(), 2500).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { document.documentElement.classList.add('ready'); intro.play() })))

  if (!touch) gsap.to('.hero__img', { yPercent: 16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
  gsap.to('.hero__mid', { yPercent: touch ? 0 : -60, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: touch ? '2% top' : '10% top', end: touch ? '16% top' : '65% top', scrub: true } })

  /* заголовки по строкам; на телефоне всё начинается у самого края, чтобы при быстрой прокрутке не было пустых мест */
  const at = (n) => `top ${touch ? 100 : n}%`
  $$('.split').forEach((el) => SplitText.create(el, {
    type: 'lines', ...(!touch && { mask: 'lines' }), linesClass: 'ln', autoSplit: true,
    onSplit: (s) => { gsap.set(el, { visibility: 'visible' }); return gsap.from(s.lines, { yPercent: touch ? 35 : 70, autoAlpha: 0, duration: touch ? 0.8 : 1.3, ease: touch ? 'power2.out' : 'expo.out', stagger: touch ? 0.07 : 0.12, scrollTrigger: { trigger: el, start: at(86), once: true } }) },
  }))
  $$('.fade').forEach((el) => gsap.fromTo(el, { y: touch ? 24 : 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: touch ? 0.8 : 1.3, ease: touch ? 'power2.out' : 'expo.out', scrollTrigger: { trigger: el, start: at(90), once: true } }))
  $$('.bar .line,.nums .line').forEach((el) => gsap.from(el, { scaleX: 0, duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }))
  $$('.steps li').forEach((el, i) => gsap.from(el, { y: touch ? 24 : 60, autoAlpha: 0, duration: touch ? 0.8 : 1.2, delay: innerWidth > 900 ? i * 0.1 : 0, ease: touch ? 'power2.out' : 'expo.out', scrollTrigger: { trigger: el, start: at(90), once: true } }))
  $$('tbody tr').forEach((el) => gsap.from(el, { y: touch ? 16 : 34, autoAlpha: 0, duration: touch ? 0.6 : 1.1, ease: touch ? 'power2.out' : 'expo.out', scrollTrigger: { trigger: el, start: at(93), once: true } }))

  /* счётчики */
  $$('[data-count]').forEach((el) => {
    const n = { v: 0 }, to = +el.dataset.count
    gsap.to(n, { v: to, duration: 1.6, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(n.v)), scrollTrigger: { trigger: el, start: 'top 92%', once: true } })
  })

  /* параллакс фонов */
  if (!touch) [['.about__img', '.about'], ['.contact__img', '.contact']].forEach(([img, sec]) => gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } }))

  /* направления */
  const scenes = $$('[data-scene]'), stick = $('.areas__stick')
  // фото сцен распаковываем заранее, чтобы они не подгружались посреди движения
  ScrollTrigger.create({ trigger: '.about', start: 'top 95%', once: true, onEnter: () => scenes.forEach((s) => { const i = $('img', s); i.loading = 'eager'; i.decode().catch(() => {}) }) })
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: areas, start: 'top top', end: () => '+=' + (areas.offsetHeight - stick.offsetHeight), scrub: touch ? 0.9 : 0.6, invalidateOnRefresh: true, onUpdate: (st) => { const o = st.progress * tl.duration() > 0.85; if (o !== areasOpen) { areasOpen = o; areas.classList.toggle('open', o); tone() } } },
  })
  scenes.forEach((s, i) => {
    const img = $('.scene__img', s), t = i * 2
    const parts = [$('.scene__top', s), $('.scene__meta', s)]
    if (i) tl.set(s, { visibility: 'visible' }, t)
    gsap.set([...parts, $('.scene__go', s)], { autoAlpha: 0 })
    // форма окна анимируется числами: строку clip-path браузер сокращает, и она интерполируется неверно
    // x: сдвиг фото, чтобы башня в сцене МФЦА была в центре узкого окна
    const shift = s.dataset.scene === 'aifc' && wide() ? -32 : 0
    const w = i ? { v: 50, h: 50, r: 300, x: shift } : { v: wide() ? 17 : 30, h: wide() ? 38 : 27, r: 300, x: 0 }, pic = $('img', img)
    const draw = () => { img.style.clipPath = w.v ? `inset(${w.v}% ${w.h}% ${w.v}% ${w.h}% round ${w.r}px)` : 'none'; if (shift) pic.style.left = w.x + '%' }
    tl.fromTo(w, { ...w }, { v: 0, h: 0, r: 0, x: 0, duration: 1, ease: 'sine.inOut', onUpdate: draw }, t)
    if (i) tl.set(scenes[i - 1], { visibility: 'hidden' }, t + 1)
    draw()
    tl.fromTo($('img', img), { scale: 1.22 }, { scale: 1, duration: 2 }, t)
    tl.fromTo($('h3 span', s), { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, t + 0.75)
    tl.fromTo(parts, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out', stagger: 0.06 }, t + 0.8)
    tl.fromTo($('.scene__go', s), { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: 'power2.out' }, t + 1.05)
    if (i < scenes.length - 1) tl.to($('.scene__body', s), { autoAlpha: 0, y: -60, duration: 0.35 }, t + 2)
  })
  tl.to('.areas__intro', { autoAlpha: 0, duration: 0.2 }, 0.04)
  tl.to({}, { duration: 0.3 })
  ScrollTrigger.refresh()
}
