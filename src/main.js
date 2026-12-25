import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText)
ScrollTrigger.config({ ignoreMobileResize: true })
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const anim = document.documentElement.classList.contains('anim')
const head = $('.head'), burger = $('.burger'), menu = $('.menu')

/* плавная прокрутка */
let lenis
if (anim) {
  lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 1.05 })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
}
const go = (el) => (lenis ? lenis.scrollTo(el, { duration: 1.5, force: true }) : el.scrollIntoView())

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
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', tone); tone()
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

if (anim) document.fonts.ready.then(motion)
else { document.fonts.ready.then(fit); addEventListener('resize', fit) }

function motion() {
  fit(); let w = innerWidth
  addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; fit() } })
  const pill = () => (innerWidth < innerHeight ? 'inset(30% 27% 30% 27% round 200px)' : 'inset(17% 38% 17% 38% round 300px)')
  const full = 'inset(0% 0% 0% 0% round 0px)'

  /* вход: окно раскрывается, буквы поднимаются */
  const letters = new SplitText(wordIn, { type: 'chars', mask: 'chars', charsClass: 'ch' })
  fit()
  const h1 = new SplitText('.hero h1', { type: 'lines', mask: 'lines' })
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo('.hero__img', { clipPath: pill() }, { clipPath: full, duration: 1.7, ease: 'expo.inOut', clearProps: 'clipPath' })
    .fromTo('.hero__img img', { scale: 1.25 }, { scale: 1, duration: 2.2, ease: 'power3.out' }, 0.2)
    .from(letters.chars, { yPercent: 105, duration: 1.3, stagger: 0.05 }, 1)
    .from(h1.lines, { yPercent: 110, duration: 1.2, stagger: 0.1 }, 1.2)
    .from('.hero .line', { scaleX: 0, duration: 1.4 }, 1.2)
    .from('.hero__tags .tag', { y: 24, autoAlpha: 0, duration: 1, stagger: 0.07, clearProps: 'all' }, 1.4)
    .from('.head > *', { y: -24, autoAlpha: 0, duration: 1, stagger: 0.07, clearProps: 'all' }, 1.3)

  gsap.to('.hero__img', { yPercent: 16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
  gsap.to('.hero__mid', { yPercent: -60, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '10% top', end: '65% top', scrub: true } })

  /* заголовки по строкам */
  $$('.split').forEach((el) => SplitText.create(el, {
    type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
    onSplit: (s) => { gsap.set(el, { visibility: 'visible' }); return gsap.from(s.lines, { yPercent: 115, duration: 1.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 86%', once: true } }) },
  }))
  $$('.fade').forEach((el) => gsap.fromTo(el, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }))
  $$('.bar .line,.nums .line').forEach((el) => gsap.from(el, { scaleX: 0, duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }))
  $$('.steps li').forEach((el, i) => gsap.from(el, { y: 60, autoAlpha: 0, duration: 1.2, delay: innerWidth > 900 ? i * 0.1 : 0, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }))
  $$('tbody tr').forEach((el) => gsap.from(el, { y: 34, autoAlpha: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 93%', once: true } }))

  /* счётчики */
  $$('[data-count]').forEach((el) => {
    const n = { v: 0 }, to = +el.dataset.count
    gsap.to(n, { v: to, duration: 1.6, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(n.v)), scrollTrigger: { trigger: el, start: 'top 92%', once: true } })
  })

  /* параллакс фонов */
  ;[['.about__img', '.about'], ['.contact__img', '.contact']].forEach(([img, sec]) => gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } }))

  /* направления */
  const scenes = $$('[data-scene]')
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: areas, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true, onUpdate: (st) => { const o = st.progress * tl.duration() > 0.85; if (o !== areasOpen) { areasOpen = o; tone() } } },
  })
  scenes.forEach((s, i) => {
    const img = $('.scene__img', s), t = i * 2
    const parts = [$('.scene__top', s), $('.scene__meta', s)]
    if (i) tl.set(s, { visibility: 'visible' }, t)
    gsap.set([...parts, $('.scene__go', s)], { autoAlpha: 0 })
    // форма окна анимируется числами: строку clip-path браузер сокращает, и она интерполируется неверно
    // x: сдвиг фото, чтобы башня в сцене МФЦА была в центре узкого окна
    const wide = () => innerWidth > innerHeight
    const dx = () => (s.dataset.scene === 'aifc' && wide() ? -32 : 0)
    const w = { v: 50, h: 50, r: 300, x: 0 }, pic = $('img', img)
    const draw = () => { img.style.clipPath = `inset(${w.v}% ${w.h}% ${w.v}% ${w.h}% round ${w.r}px)`; pic.style.left = w.x + '%' }
    const win = { v: () => (wide() ? 17 : 30), h: () => (wide() ? 38 : 27), r: () => (wide() ? 300 : 200), x: dx }
    const open = { v: 0, h: 0, r: 0, x: 0 }
    if (i) tl.fromTo(w, { v: 50, h: 50, r: 300, x: dx }, { ...win, duration: 0.45, ease: 'power2.out', onUpdate: draw }, t)
    tl.fromTo(w, { ...win }, { ...open, duration: i ? 0.55 : 1, ease: i ? 'power2.in' : 'power2.inOut', immediateRender: !i, onUpdate: draw }, i ? t + 0.45 : t)
    draw()
    tl.fromTo($('img', img), { scale: 1.3 }, { scale: 1, duration: 2 }, t)
    tl.fromTo($('h3 span', s), { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: 'power3.out' }, t + 0.85)
    tl.fromTo(parts, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power2.out', stagger: 0.06 }, t + 0.9)
    tl.fromTo($('.scene__go', s), { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: 'power2.out' }, t + 1.05)
    if (i < scenes.length - 1) tl.to($('.scene__body', s), { autoAlpha: 0, y: -60, duration: 0.35 }, t + 2)
  })
  tl.to('.areas__intro', { autoAlpha: 0, duration: 0.2 }, 0.04)
  tl.to({}, { duration: 0.3 })
  ScrollTrigger.refresh()
}
