'use strict';
// Společný základ stránky. Co je jiné pro knížky a pro hry, je v knihy.js a hry.js.
// Data jsou v knihy.json a hry.json (popis polí je v README.md).
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const bez = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cs = (a, b) => String(a || '').localeCompare(String(b || ''), 'cs', {numeric: true});
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7);
const web = u => /^https:\/\//.test(u || '') ? u : '';
const pocet = (n, jedna, dve, pet) => `${n} ${n === 1 ? jedna : n > 1 && n < 5 ? dve : pet}`;
const DEMO = new URLSearchParams(location.search).has('ukazka');
const DOMACNOSTI = ['Doma', 'Chalupa'];   // nabízejí se i prázdné, další se přidají samy podle dat
const NEZARAZENE = 'Nezařazené';
const pref = {get(k) { try { return localStorage.getItem('knihovna.' + k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('knihovna.' + k) : localStorage.setItem('knihovna.' + k, v); } catch {} }};

const TYPY = {};      // knihy a hry: popis z knihy.js a hry.js, k tomu data a stav pohledu
const nahledy = {};   // čerstvě nahrané fotky, než je GitHub Pages zveřejní
let typ = document.documentElement.dataset.typ;
let dom = pref.get('domacnost') ?? DOMACNOSTI[0];   // prázdné = všude
const T = () => TYPY[typ];

const barvy = k => { const b = T().barvy, [c, f] = b[k.barva ? (k.barva - 1) % b.length : hash(k.id) % b.length] || b[0]; return `--c:${c};--f:${f}`; };
function obal(k) {
  const f = nahledy[k.foto] || (k.foto && /^fotky\/[\w.-]+$/.test(k.foto) ? k.foto : ''), m = T().motivy;
  return `<span class="cover" style="${barvy(k)}">${f ? `<img src="${esc(f)}" alt="" loading="lazy">`
    : `<svg viewBox="0 0 100 100" aria-hidden="true">${m[hash(k.id + 'm') % m.length]}</svg><b>${esc(k.nazev)}</b>${T().podpis?.(k) || ''}`}</span>`;
}
const knihovnaK = k => (k.umisteni || '').split(', ')[0] || NEZARAZENE;   // „Pracovna, vyšší police, …“
const domacnosti = () => [...new Set([...DOMACNOSTI, ...Object.values(TYPY).flatMap(t => t.data.map(k => k.domacnost)).filter(Boolean).sort(cs)])];
const prepinac = (co, je, h) => h.map(([v, t, n]) => `<button data-${co}="${esc(v)}" aria-pressed="${v === je}">${esc(t)}${n === undefined ? '' : ` <small>${n}</small>`}</button>`).join('');

function filtruj() {
  const t = T(), f = t.form.elements, slova = bez(f.text.value).split(/\s+/).filter(Boolean), r = t.razeni[f.razeni.value] || (() => 0);
  const {sedi, misto = () => true, zapnuty} = t.filtr(f, t.pohled === 'prani');
  const odpovida = k => { const text = bez(t.hledat(k).join(' ')); return slova.every(s => text.includes(s)) && sedi(k); };
  t.videt = t.vyber.filter(k => odpovida(k) && misto(k)).sort((a, b) => r(a, b) || cs(a.nazev, b.nazev));
  t.jinde = slova.length && t.pohled !== 'prani' ? t.data.filter(k => !k.prani && !t.videt.includes(k) && odpovida(k)).length : 0;
  t.form.querySelector('[type=reset]').hidden = !(slova.length || zapnuty);
}

// Přání: odkaz a poznámka jsou vidět rovnou, ať se podle seznamu dá vybírat dárek.
const prani = t => `<div class="prani">${t.videt.map(k => `<article data-id="${esc(k.id)}">${obal(k)}<div><button data-id="${esc(k.id)}"><h3>${esc(k.nazev)}</h3></button>
  <p>${t.strucne(k)}</p>${k.poznamka || k.popis ? `<p class="pre">${esc(k.poznamka || k.popis)}</p>` : ''}
  ${web(k.odkaz) ? `<a href="${esc(web(k.odkaz))}" target="_blank" rel="noopener">${t.slova.odkaz}</a>` : ''}</div></article>`).join('')}</div>`;
const hledejVsude = t => t.jinde ? `<p class="jinde">Jinde odpovídá ještě ${t.pocet(t.jinde)}. <button data-vsude>Hledat všude</button></p>` : '';
const prazdno = (h, p) => `<div class="empty"><h2>${esc(h)}</h2><p>${p}</p></div>`;

function kresli() {
  const t = T(), jePrani = t.pohled === 'prani', s = t.slova, losuj = t.form.querySelector('.losuj');
  filtruj();
  $('views').innerHTML = [...t.pohledy, ['prani', 'Přání']].map(([p, n]) => `<button data-view="${p}" aria-pressed="${p === t.pohled}">${n}</button>`).join('');
  $('pocet').textContent = t.chyba ? '' : t.videt.length !== t.vyber.length ? `${t.videt.length} z ${t.vyber.length}` : jePrani ? `${t.vyber.length} přání` : t.pocet(t.vyber.length);
  losuj.disabled = !t.videt.length; losuj.hidden = jePrani;
  t.form.querySelectorAll('[data-ne-prani]').forEach(x => { x.hidden = jePrani; });
  $('nova').textContent = jePrani ? 'Přidat přání' : s.pridat;
  $('obsah').innerHTML = t.chyba ? prazdno('Katalog se nenačetl', esc(t.chyba))
    : !t.vyber.length && jePrani ? prazdno('Zatím si nic nepřejeme', `${s.pranoPrazdno}${window.sprava?.zapnuta ? ' Přidáš ji tlačítkem Přidat přání dole na stránce.' : ''}`)
    : !t.vyber.length && t.data.some(k => !k.prani) ? hledejVsude(t) + prazdno(`${dom}: ${s.zadna}`, `${s.prida} ve Správě katalogu dole na stránce.`)
    : !t.vyber.length ? prazdno(s.prvni, `${s.prida} ve Správě katalogu dole na stránce. Jak bude katalog vypadat plný, ukazuje <a href="?ukazka#${typ}">ukázka</a>.`)
    : !t.videt.length ? hledejVsude(t) + prazdno('Tomuhle nic neodpovídá', s.uvolni)
    : hledejVsude(t) + (jePrani ? prani(t) : t.zobraz[t.pohled](t.videt));
}
function moznosti(select, vse, hodnoty) {
  const byla = select.value, h = [...new Set(hodnoty.filter(Boolean))].sort(cs);
  select.innerHTML = `<option value="">${vse}</option>` + h.map(x => `<option>${esc(x)}</option>`).join('');
  select.value = h.includes(byla) ? byla : '';
  select.closest('label').hidden = !h.length;
}
function nastav(ktery, data) {
  Object.assign(TYPY[ktery], {data: data.filter(k => k && k.id && k.nazev), chyba: ''});
  prepni(T().pohled);
}
function prepni(pohled) {
  const t = T(), jePrani = pohled === 'prani', d = domacnosti();
  t.pohled = pohled;
  if (dom && !d.includes(dom)) dom = DOMACNOSTI[0];
  const tady = t.data.filter(k => !k.prani && (!dom || k.domacnost === dom));
  const mista = dom && t.knihovny ? [...new Set(tady.map(knihovnaK))].sort((a, b) => (a === NEZARAZENE) - (b === NEZARAZENE) || cs(a, b)) : [];
  if (!mista.includes(t.knihovna)) t.knihovna = '';
  // Přání jsou společná pro všechny domácnosti, žádná proto není vybraná.
  $('domacnosti').innerHTML = prepinac('dom', jePrani ? null : dom, [...d.map(x => [x, x]), ['', 'Všude']]);
  $('typy').innerHTML = prepinac('typ', typ, Object.entries(TYPY).map(([k, x]) => [k, x.nazev]));
  $('knihovny').hidden = jePrani || !mista.some(x => x !== NEZARAZENE);
  $('knihovny').innerHTML = prepinac('knihovna', t.knihovna, [['', 'Všechny knihovny', tady.length], ...mista.map(x => [x, x, tady.filter(k => knihovnaK(k) === x).length])]);
  t.vyber = jePrani ? t.data.filter(k => k.prani) : tady.filter(k => !t.knihovna || knihovnaK(k) === t.knihovna);
  t.moznosti(t.form.elements, t.vyber, jePrani);
  kresli();
}
function zapamatuj(pohled) { T().pohled = pohled; pref.set('pohled.' + typ, pohled); }
// Adresa po zavření detailu nebo přepnutí ukazuje jen na knížky nebo hry, ať jde poslat dál.
const adresa = () => { if (location.hash) history.replaceState(null, '', `${location.pathname}${location.search}#${typ}`); };
function vyberTyp(ktery) {
  typ = document.documentElement.dataset.typ = ktery; pref.set('typ', typ);
  document.title = `Knihovna: ${T().nazev}`;
  for (const k in TYPY) TYPY[k].form.hidden = k !== typ;
  prepni(T().pohled);
}
function vyberMisto(d, k = '') {
  dom = d; T().knihovna = k; pref.set('domacnost', dom); if (T().knihovny) pref.set('knihovna', k);
  if (T().pohled === 'prani') zapamatuj(T().pohledy[0][0]);
  adresa(); prepni(T().pohled);
}

function detail(id) {
  const d = $('detail'), t = T(), k = t.data.find(x => x.id === id);
  if (!k) { if (d.open) d.close(); return; }
  const i = t.videt.indexOf(k), {nadpis = '', telo = '', radky, konec = ''} = t.detail(k);
  d.dataset.id = id;
  d.innerHTML = `<div class="bar"><button data-jdi="${esc(t.videt[i - 1]?.id)}" ${i > 0 ? '' : 'disabled'}>Předchozí</button><button data-jdi="${esc(t.videt[i + 1]?.id)}" ${i >= 0 && i < t.videt.length - 1 ? '' : 'disabled'}>Další</button>
    ${window.sprava?.zapnuta ? `${k.prani ? `<button class="main" data-mame="${esc(k.id)}">Už ji máme</button>` : ''}<button data-uprav="${esc(k.id)}">Upravit</button>` : ''}<button class="end" data-zavri>Zavřít</button></div>
  <div class="det"><div>${obal(k)}</div><div>
    <div><h2 id="d-nazev">${esc(k.nazev)}</h2>${nadpis}${k.prani ? '<p class="sub"><span class="tag">Na seznamu přání</span></p>' : k.pujceno ? '<p class="sub"><span class="tag">Teď je půjčená</span></p>' : ''}</div>
    ${k.popis ? `<p class="pre">${esc(k.popis)}</p>` : ''}${telo}
    <dl>${radky.filter(r => r[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    ${konec}
  </div></div>`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
// Adresy: #hry, #hry/prani, #hry/id-hry a stejně pro knihy.
function zHashe() {
  let [ktery, id] = location.hash.slice(1).split('/');
  if (!TYPY[ktery]) { id = ktery; ktery = Object.keys(TYPY).find(x => TYPY[x].data.some(k => k.id === id)) || typ; }
  if (ktery !== typ) vyberTyp(ktery);
  if (id && location.hash !== `#${typ}/${id}`) history.replaceState(null, '', `#${typ}/${id}`);
  if (id === 'prani') prepni('prani');
  detail(id);
}
const jdi = id => { location.hash = `${typ}/${id}`; };

$('views').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  zapamatuj(b.dataset.view); adresa(); prepni(T().pohled); $('views').querySelector('[aria-pressed=true]').focus();
};
// Po překreslení se tlačítko vrátí do fokusu, aby šlo přepínat i klávesnicí.
for (const [i, klic, akce] of [['domacnosti', 'dom', v => vyberMisto(v)], ['knihovny', 'knihovna', v => vyberMisto(dom, v)],
  ['typy', 'typ', v => { if (v !== typ) { vyberTyp(v); history.pushState(null, '', `${location.pathname}${location.search}#${v}`); } }]]) $(i).onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  akce(b.dataset[klic]); $(i).querySelector('[aria-pressed=true]')?.focus();
};
$('obsah').addEventListener('click', e => {
  if (e.target.closest('a')) return;
  if (e.target.closest('[data-vsude]')) return vyberMisto('');
  const x = e.target.closest('[data-id]'); if (x) jdi(x.dataset.id);
});
$('detail').addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset || {};
  if (e.target === $('detail') || 'zavri' in d) $('detail').close();
  else if (d.jdi) jdi(d.jdi);
  else if (d.mame) { $('detail').close(); window.sprava.mame(d.mame); }
  else if (d.uprav) { $('detail').close(); window.sprava.formular(d.uprav); }
});
$('detail').addEventListener('close', () => { if (location.hash === `#${typ}/${$('detail').dataset.id}`) adresa(); });
$('detail').addEventListener('keydown', e => { const i = {ArrowLeft: 0, ArrowRight: 1}[e.key]; if (i !== undefined) $('detail').querySelectorAll('[data-jdi]')[i].click(); });
$('kopie').onclick = async () => {
  const t = T();
  try { await navigator.clipboard.writeText(t.videt.map(t.textem).join('\n')); $('stav').textContent = `Zkopírováno: ${t.pocet(t.videt.length)}`; }
  catch { $('stav').textContent = 'Kopírování prohlížeč nepovolil.'; }
};

// Spustí se až po načtení knihy.js, hry.js a sprava.js.
addEventListener('DOMContentLoaded', async () => {
  $('ukazka').hidden = !DEMO; $('sprava').hidden = DEMO;
  for (const [k, t] of Object.entries(TYPY)) {
    const p = pref.get('pohled.' + k);
    Object.assign(t, {data: [], vyber: [], videt: [], jinde: 0, chyba: '', form: $('f-' + k), knihovna: t.knihovny && pref.get('knihovna') || '',
      pohled: p === 'prani' || t.zobraz[p] ? p : t.pohledy[0][0]});
    t.form.addEventListener('input', kresli);
    t.form.addEventListener('reset', () => setTimeout(kresli));
    t.form.addEventListener('submit', e => e.preventDefault());
    t.form.querySelector('.losuj').onclick = () => { const z = t.losuj(t.videt).find(x => x.length); jdi(z[Math.floor(Math.random() * z.length)].id); };
  }
  if (!TYPY[typ]) typ = 'knihy';
  await Promise.all(Object.entries(TYPY).map(async ([k, t]) => {
    try {
      const r = await fetch(`${DEMO ? 'ukazka-' : ''}${k}.json`, {cache: 'no-cache'});
      if (!r.ok) throw new Error(`Server odpověděl ${r.status}.`);
      t.data = (await r.json()).filter(x => x && x.id && x.nazev);
    } catch (e) { t.chyba = `Zkus stránku načíst znovu. ${e.message}`; }
  }));
  vyberTyp(typ);
  if (location.hash) zHashe();
  addEventListener('hashchange', zHashe);
  window.sprava.start();
});
