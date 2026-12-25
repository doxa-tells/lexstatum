import { site, areas, compare, steps, faq } from './content.js'
const pad = (n) => String(n).padStart(2, '0')
const total = areas.reduce((n, a) => n + a.services.length, 0)
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c)

const pic = (name, alt, cls = '', eager = false) =>
  `<picture><source media="(max-aspect-ratio: 5/8)" srcset="/img/${name}-m.webp"><img class="${cls}" src="/img/${name}.webp" srcset="/img/${name}-s.webp 1280w, /img/${name}.webp 2880w" sizes="(max-aspect-ratio: 16/9) 178vh, 100vw" width="2880" height="1607" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`

const scenes = areas.map((a, i) => `
  <article class="scene" data-scene="${a.id}">
    <div class="scene__img">${pic(a.img, a.alt)}</div>
    <div class="scene__body">
      <div class="scene__top"><span class="scene__n">${pad(i + 1)}<i>/ ${pad(areas.length)}</i></span><p>${a.lead}</p></div>
      <dl class="scene__meta">
        <div><dt>Право</dt><dd>${a.law}</dd></div>
        <div><dt>${plural(a.services.length, 'Услуга', 'Услуги', 'Услуг')}</dt><dd>${a.services.length}</dd></div>
        <div><dt>Кому</dt><dd>${a.who}</dd></div>
      </dl>
      <div class="scene__name"><h3><span>${a.name}</span></h3><a class="scene__go" href="#services" data-open="${a.id}" aria-label="Услуги: ${a.name}">${arrow}</a></div>
    </div>
  </article>`).join('')

const tabs = areas.map((a, i) => `<button class="chip" role="tab" id="tab-${a.id}" aria-controls="panel-${a.id}" aria-selected="${!i}" ${i ? 'tabindex="-1"' : ''} data-tab="${a.id}">${a.name}</button>`).join('')

const acc = ([t, d], i) => `<details class="row"><summary><span class="row__n">${pad(i + 1)}</span><span class="row__t">${t}</span><span class="row__i" aria-hidden="true"></span></summary><div class="row__b"><p>${d}</p></div></details>`

const panels = areas.map((a, i) => `<div class="panel" role="tabpanel" id="panel-${a.id}" aria-labelledby="tab-${a.id}" ${i ? 'data-off' : ''}><h3 class="panel__h">${a.name}</h3>${a.services.map(acc).join('')}</div>`).join('')

const contacts = [
  site.phone && `<a href="tel:${site.phone.replace(/[^+\d]/g, '')}">${site.phone}</a>`,
  site.email && `<a href="mailto:${site.email}">${site.email}</a>`,
  site.address && `<span>${site.address}</span>`,
].filter(Boolean).join('')

const strip = (s) => s.replace(/\u00a0/g, ' ')
const ld = [
  { '@context': 'https://schema.org', '@type': 'LegalService', name: 'LexStatum', legalName: 'ТОО «LexStatum»', url: site.url, image: site.url + '/img/og.jpg',
    description: 'Юридический консалтинг в Казахстане: ТОО, МФЦА, сопровождение бизнеса и проектов, миграционные вопросы.', areaServed: 'KZ',
    ...(site.phone && { telephone: site.phone }), ...(site.email && { email: site.email }), ...(site.address && { address: site.address }),
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Услуги', itemListElement: areas.flatMap((a) => a.services.map(([t, d]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: strip(t), category: a.name, description: strip(d) } }))) } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) },
]

const slots = {
  url: site.url, scenes, tabs, panels, contacts, total, arrow,
  totalWord: plural(total, 'услуга', 'услуги', 'услуг'),
  heroImg: pic('adp', 'Абу-Даби Плаза в Астане на закате', '', true),
  aboutImg: pic('talan', 'Фасад Talan Towers в Астане, вид снизу'),
  skyImg: pic('sky', ''),
  compare: compare.map(([k, a, b]) => `<tr><th scope="row">${k}</th><td data-l="ТОО">${a}</td><td data-l="МФЦА">${b}</td></tr>`).join(''),
  steps: steps.map(([t, d], i) => `<li><span>${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join(''),
  faq: faq.map(acc).join(''),
  topics: areas.map((a, i) => `<label class="chip chip--radio"><input type="radio" name="topic" value="${a.name}" ${i ? '' : 'checked'}><span>${a.name}</span></label>`).join(''),
  send: site.whatsapp ? 'Отправить в WhatsApp' : 'Скопировать запрос',
  wa: site.whatsapp,
  ld: `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
}
export const render = (html) => html.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in slots)) throw new Error('Нет слота ' + k); return slots[k] })
