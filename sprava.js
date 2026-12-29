'use strict';
// Úpravy přímo na stránce: ukládají se jako commit do repozitáře přes GitHub API.
// Klíč zadává správce ve svém prohlížeči, v kódu ani v repozitáři není.
const pole = (id, popis, h, typPole = 'text', dalsi = '') => `<label>${popis}<input id="u-${id}" type="${typPole}" value="${esc(Array.isArray(h[id]) ? h[id].join(', ') : h[id])}" ${dalsi}></label>`;
const cislo = (id, popis, h, min, max) => pole(id, popis, h, 'number', `min="${min}" max="${max}" inputmode="numeric"`);
const volba = (id, popis, moznosti, je) => `<label>${popis}<select id="u-${id}">${moznosti.map(([v, t]) => `<option value="${v}" ${je === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const naseptavac = (id, hodnoty) => `<datalist id="${id}">${hodnoty.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
const poleDomacnost = k => pole('domacnost', 'Domácnost', k.id ? k : {domacnost: dom || DOMACNOSTI[0]}, 'text', 'list="u-domy"') + naseptavac('u-domy', domacnosti());
const poleFoto = () => `<label>${T().slova.foto}<input id="u-soubor" type="file" accept="image/*"></label>`;
const seznamem = (text, cim) => text.split(cim).map(x => x.trim()).filter(Boolean);
{
  const REPO = 'dominikzaoral/knihovna', API = `https://api.github.com/repos/${REPO}/contents/`;
  // Bez tohoto by GitHub k úpravě veřejně připsal skutečný e-mail z účtu.
  const KDO = {name: 'dominikzaoral', email: '277665516+dominikzaoral@users.noreply.github.com'}, PODPIS = {author: KDO, committer: KDO};
  // Klíč uložený na stránkách původních katalogů platí dál, když se mu na GitHubu přidá repozitář knihovna.
  const STARE = ['deskovky.klic', 'knizky.klic'], stary = () => { try { return STARE.map(k => localStorage.getItem(k)).find(Boolean); } catch { return ''; } };
  let klic = pref.get('klic') || stary() || '', docasny = '';
  const zapomen = () => { klic = docasny = ''; pref.set('klic', null); try { STARE.forEach(k => localStorage.removeItem(k)); } catch {} };
  const u = $('uprava');
  const s = window.sprava = {zapnuta: false, formular, start};

  async function api(cesta, volby = {}) {
    let r;
    try { r = await fetch(API + cesta, {cache: 'no-store', ...volby, headers: {Accept: 'application/vnd.github+json', Authorization: `Bearer ${docasny || klic}`}}); }
    catch { throw new Error('Nejde se spojit s GitHubem. Zkontroluj připojení.'); }
    if (r.ok) return r.json();
    const e = new Error({401: 'Klíč neplatí nebo vypršel.', 403: `Klíč nemá právo zapisovat do repozitáře ${REPO.split('/')[1]}.`, 404: `Klíč nevidí repozitář ${REPO.split('/')[1]}. Přidej mu ho na GitHubu.`}[r.status] || `GitHub odpověděl chybou ${r.status}.`);
    e.status = r.status; throw e;
  }
  const doB64 = t => { let x = ''; for (const c of new TextEncoder().encode(t)) x += String.fromCharCode(c); return btoa(x); };
  const zB64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)));
  async function cti(ktery) { const f = await api(`${ktery}.json?ref=main`); return {sha: f.sha, data: JSON.parse(zB64(f.content))}; }
  const ctiVse = () => Promise.all(Object.keys(TYPY).map(async k => [k, (await cti(k)).data]));

  // Změna se vždy aplikuje na čerstvý stav, aby nepřepsala úpravu z jiného zařízení.
  async function uloz(ktery, zmena, zprava) {
    for (let pokus = 0; ; pokus++) {
      const {sha, data} = await cti(ktery), nova = zmena(data);
      try {
        await api(`${ktery}.json`, {method: 'PUT', body: JSON.stringify({message: zprava, sha, branch: 'main', ...PODPIS, content: doB64(JSON.stringify(nova, null, 1) + '\n')})});
        return nastav(ktery, nova);
      } catch (e) { if (e.status !== 409 || pokus) throw e; }
    }
  }

  function zapni(vse) { s.zapnuta = true; $('nova').hidden = false; $('sprava').textContent = 'Ukončit správu'; vse.forEach(([k, data]) => nastav(k, data)); }
  function vypni() { s.zapnuta = false; zapomen(); $('nova').hidden = true; $('sprava').textContent = 'Správa katalogu'; $('stav').textContent = 'Klíč je z prohlížeče smazaný.'; }

  function prihlaseni() {
    u.innerHTML = `<form class="form" id="p-form"><h2 id="u-nadpis">Správa katalogu</h2>
      <p>Upravovat může jen ten, kdo má klíč k repozitáři na GitHubu. Jeden klíč platí pro knížky i hry.</p>
      <ol><li>Na GitHubu otevři <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">nový fine-grained token</a>.</li>
      <li>Repository access: Only select repositories, vyber ${REPO.split('/')[1]}.</li><li>Permissions: Contents, Read and write.</li><li>Token zkopíruj sem.</li></ol>
      <label>Klíč (token)<input id="p-klic" type="password" autocomplete="off" required></label>
      <label class="check"><input id="p-pamatuj" type="checkbox"> Zapamatovat na tomto zařízení</label>
      <p class="err" role="alert"></p>
      <div class="foot"><button class="main">Zapnout správu</button><button type="button" data-zrus>Zrušit</button></div></form>`;
    if (!u.open) u.showModal();
    $('p-form').onsubmit = async e => {
      e.preventDefault();
      const b = e.submitter || u.querySelector('.main'), pamatuj = $('p-pamatuj').checked;
      docasny = $('p-klic').value.trim(); b.disabled = true;
      try { const vse = await ctiVse(), novy = docasny; zapomen(); klic = novy; pref.set('klic', pamatuj ? klic : null); u.close(); zapni(vse); $('stav').textContent = 'Správa je zapnutá.'; }
      catch (x) { docasny = ''; u.querySelector('.err').textContent = x.message; b.disabled = false; }
    };
  }

  const dnes = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

  function formular(id) {
    const ktery = typ, t = T(), k = t.data.find(x => x.id === id) || {}, nova = !k.id;
    const slug = x => bez(x).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || t.slova.slug;
    u.innerHTML = `<form class="form" id="u-form"><h2 id="u-nadpis">${nova ? t.slova.nova : esc(k.nazev)}</h2>
      ${t.formular(k)}
      <label class="check"><input id="u-prani" type="checkbox" ${(nova ? t.pohled === 'prani' : k.prani) ? 'checked' : ''}> Je na seznamu přání, zatím ji nemáme</label>
      <label class="check"><input id="u-pujceno" type="checkbox" ${k.pujceno ? 'checked' : ''}> ${t.slova.pujceno}</label>
      <p class="err" role="alert"></p>
      <div class="foot"><button class="main">Uložit</button><button type="button" data-zrus>Zrušit</button>${nova ? '' : `<button type="button" class="del" id="u-smaz">${t.slova.smazat}</button>`}</div></form>`;
    if (!u.open) u.showModal();
    u.scrollTop = 0;
    t.poOtevreni?.();
    const tlacitka = v => u.querySelectorAll('button').forEach(b => { b.disabled = v; });
    const proved = async akce => {
      const err = u.querySelector('.err'); err.textContent = ''; tlacitka(true); $('stav').textContent = 'Ukládám…';
      try { await akce(); u.close(); $('stav').textContent = 'Uloženo. Ostatním se změna ukáže asi za minutu.'; }
      catch (x) { err.textContent = `Neuloženo. ${x.message}`; $('stav').textContent = ''; tlacitka(false); }
    };
    $('u-form').onsubmit = e => { e.preventDefault(); proved(async () => {
      const v = i => $('u-' + i).value.trim(), z = {};
      for (const i of t.texty) z[i] = v(i);
      for (const i of t.cisla) z[i] = v(i) ? +v(i) : '';
      t.dopln(z, v);
      z.prani = $('u-prani').checked;
      z.pujceno = !z.prani && $('u-pujceno').checked;
      if (z.prani) for (const i of ['domacnost', 'umisteni', 'misto']) z[i] = ''; else z.domacnost ||= DOMACNOSTI[0];
      const soubor = $('u-soubor').files[0];
      if (soubor) z.foto = await nahrajFotku(soubor, slug(z.nazev));
      await uloz(ktery, data => {
        const i = nova ? -1 : data.findIndex(x => x.id === k.id);
        if (!nova && i < 0) throw new Error(t.slova.smazal);
        let cil = nova ? {id: slug(z.nazev), pridano: dnes()} : {...data[i]};
        for (let n = 2; nova && data.some(x => x.id === cil.id); n++) cil.id = `${slug(z.nazev)}-${n}`;
        if (cil.prani && !z.prani) cil.pridano = dnes();
        Object.assign(cil, z);
        for (const p in cil) if (cil[p] === '' || cil[p] === false || (Array.isArray(cil[p]) && !cil[p].length)) delete cil[p];
        return nova ? [...data, cil] : data.map((x, j) => j === i ? cil : x);
      }, `${nova ? 'Přidána' : 'Upravena'} ${t.slova.jedna}: ${z.nazev}`);
      // Nová položka má být po uložení vidět, i když patří jinam, než je zrovna vybráno.
      if (nova && z.prani) prepni('prani');
      else if (nova) vyberMisto(dom && z.domacnost, t.knihovna === knihovnaK(z) ? t.knihovna : '');
    }); };
    if (!nova) $('u-smaz').onclick = e => {
      if (!e.target.dataset.jiste) { e.target.dataset.jiste = 1; e.target.textContent = 'Opravdu smazat?'; return; }
      proved(() => uloz(ktery, data => data.filter(x => x.id !== k.id), `Smazána ${t.slova.jedna}: ${k.nazev}`));
    };
  }

  // Z přání mezi vlastní na jedno kliknutí.
  s.mame = async id => {
    const t = T(), nazev = t.data.find(k => k.id === id)?.nazev; $('stav').textContent = 'Ukládám…';
    try {
      await uloz(typ, data => data.map(k => { if (k.id !== id) return k; const {prani, ...x} = k; return {...x, domacnost: dom || DOMACNOSTI[0], pridano: dnes()}; }), `Už máme (${t.slova.jedna}): ${nazev}`);
      $('stav').textContent = `${nazev} je ${t.slova.kam}. Ostatním se změna ukáže asi za minutu.`;
    } catch (x) { $('stav').textContent = `Neuloženo. ${x.message}`; }
  };

  // Zmenšení přes canvas zároveň odstraní údaje o místě a přístroji z fotky.
  async function nahrajFotku(soubor, jmeno) {
    let o;
    try { o = await createImageBitmap(soubor); } catch { throw new Error('Fotku nejde přečíst, zkus JPG nebo PNG.'); }
    const m = Math.min(1, 900 / Math.max(o.width, o.height)), c = document.createElement('canvas');
    c.width = Math.round(o.width * m); c.height = Math.round(o.height * m);
    c.getContext('2d').drawImage(o, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', .82), cesta = `fotky/${jmeno}-${Date.now().toString(36)}.jpg`;
    await api(cesta, {method: 'PUT', body: JSON.stringify({message: `Fotka: ${jmeno}`, branch: 'main', ...PODPIS, content: data.split(',')[1]})});
    nahledy[cesta] = data;
    return cesta;
  }

  u.addEventListener('click', e => { if (e.target.closest('[data-zrus]')) u.close(); });
  $('sprava').onclick = () => s.zapnuta ? vypni() : prihlaseni();
  $('nova').onclick = () => formular();
  function start() {
    if (klic && !DEMO) ctiVse().then(vse => { pref.set('klic', klic); zapni(vse); })
      .catch(e => { if (e.status === 401) zapomen(); $('stav').textContent = `Správa se nezapnula. ${e.message}`; });
  }
}
