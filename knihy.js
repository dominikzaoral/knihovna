'use strict';
// Knížky: pohledy, filtry, podrobnosti a pole formuláře.
{
  const VYSKA = {mala: 166, stredni: 190, velka: 216};
  const STAV = {prectena: 'Přečtená', rozectena: 'Rozečtená', chci: 'Chceme přečíst'};
  const prijmeni = k => String(k.autor || '').split(',')[0].trim().split(/\s+/).pop();
  const dilu = k => k.serie ? `${k.serie}${k.dil ? `, ${k.dil}. díl` : ''}` : '';
  const stitky = k => `${k.pujceno ? '<span class="tag">Půjčená</span>' : ''}${k.stav === 'rozectena' ? '<span class="tag plain">Rozečtená</span>' : ''}`;
  const podleAutora = (a, b) => !a.autor - !b.autor || cs(prijmeni(a), prijmeni(b)) || cs(a.autor, b.autor)
    || cs(a.serie || a.nazev, b.serie || b.nazev) || (a.dil || 0) - (b.dil || 0);
  const strucne = k => `${esc(k.autor)}${k.serie ? `<br>${esc(dilu(k))}` : ''}`;

  // Open Library: volně dostupná databáze, české knihy zná jen některé.
  async function podleIsbn(isbn) {
    if (!/^(\d{9}[\dXx]|\d{13})$/.test(isbn)) throw new Error('ISBN má 10 nebo 13 číslic.');
    let d;
    try { d = await (await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`)).json(); }
    catch { throw new Error('Databáze knih neodpovídá, vyplň údaje ručně.'); }
    const k = d[`ISBN:${isbn}`];
    if (!k) throw new Error('Tuhle knížku databáze nezná, vyplň údaje ručně.');
    return {nazev: k.title, autor: (k.authors || []).map(a => a.name.replace(/\.(?=\p{L})/gu, '. ')).join(', '), vydavatel: (k.publishers || []).map(p => p.name).join(', '),
      rok: (k.publish_date || '').match(/\d{4}/)?.[0], stran: k.number_of_pages || (k.pagination || '').match(/\d+/)?.[0]};
  }
  const cisteIsbn = () => $('u-isbn').value.replace(/[\s-]/g, '').toUpperCase();

  TYPY.knihy = {
    nazev: 'Knížky', knihovny: true,
    pocet: n => pocet(n, 'knížka', 'knížky', 'knížek'),
    slova: {pridat: 'Přidat knížku', nova: 'Nová knížka', jedna: 'knížka', smazat: 'Smazat knížku', smazal: 'Knížku mezitím někdo smazal.', kam: 'v knihovně', slug: 'kniha',
      pujceno: 'Knížka je teď půjčená', foto: 'Fotka obálky', odkaz: 'Odkaz na knížku', pranoPrazdno: 'Až nás nějaká knížka zaujme, objeví se tady.', zadna: 'zatím žádná knížka',
      prida: 'Knížky se přidávají', prvni: 'Knihovna zatím čeká na první knížku', uvolni: 'Zkus jiný žánr nebo kratší hledaný text, případně zrušit filtry.'},
    barvy: [['#1d4e6b', '#fff'], ['#a63a50', '#fff'], ['#f0b429', '#12303f'], ['#2f6b4f', '#fff'], ['#e8e1cf', '#12303f'],
      ['#5b3f8c', '#fff'], ['#d9653b', '#12303f'], ['#22303a', '#fff'], ['#7fb7be', '#12303f'], ['#7a4a2b', '#fff']],
    motivy: [
      '<circle cx="66" cy="34" r="20"/><path d="M0 100 34 50l18 24 14-16 34 42Z"/>',
      '<path fill-rule="evenodd" d="M50 6a44 44 0 1 0 .1 0Zm16 8a34 34 0 1 1-.1 0Z"/><path d="m24 20 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>',
      '<path d="M50 96C10 76 8 36 50 4c42 32 40 72 0 92Zm-2-74v66h4V22Z" fill-rule="evenodd"/>',
      '<path d="M0 46q12-14 25 0t25 0 25 0 25 0v12q-12 14-25 0t-25 0-25 0-25 0Zm0 28q12-14 25 0t25 0 25 0 25 0v26H0Z"/>',
      '<path d="m50 4 12 32 34 2-27 21 9 33-28-19-28 19 9-33L4 38l34-2Z"/>',
      '<path d="M12 100V44h10V32h8v12h12V24l8-14 8 14v20h12V32h8v12h10v56H60V76a10 10 0 0 0-20 0v24Z"/>'],
    podpis: k => `<i>${esc(k.autor)}</i>`,
    strucne,

    razeni: {
      autor: podleAutora, nazev: () => 0,
      misto: (a, b) => !a.umisteni - !b.umisteni || cs(a.umisteni, b.umisteni) || podleAutora(a, b),
      hodnoceni: (a, b) => (b.hodnoceni || 0) - (a.hodnoceni || 0),
      stran: (a, b) => (a.stran || 99999) - (b.stran || 99999),
      rok: (a, b) => (b.rok || 0) - (a.rok || 0),
      pridano: (a, b) => cs(b.pridano, a.pridano)},
    hledat: k => [k.nazev, k.original, k.autor, k.ilustrator, k.serie, k.vydavatel, k.isbn, ...(k.zanr || [])],
    filtr(f, jePrani) {
      const z = f.zanr.value, v = +f.vek.value, c = jePrani ? '' : f.stav.value, m = f.police.value;
      return {zapnuty: z || v || c || m, misto: k => !m || (k.umisteni || '').split(', ')[1] === m,
        sedi: k => (!z || (k.zanr || []).includes(z)) && (!v || k.vek <= v) && (!c || (c === 'ne' ? k.stav !== 'prectena' : k.stav === c))};
    },
    moznosti(f, v, jePrani) {
      moznosti(f.zanr, 'Všechny', v.flatMap(k => k.zanr || []));
      moznosti(f.police, 'Všechny', this.knihovna && !jePrani ? v.map(k => (k.umisteni || '').split(', ')[1]) : []);
    },
    // Přednost mají knížky, které jsou doma a ještě nejsou přečtené.
    losuj: videt => { const doma = videt.filter(k => !k.pujceno); return [doma.filter(k => k.stav !== 'prectena'), doma, videt]; },
    textem: k => `${k.autor ? k.autor + ': ' : ''}${k.nazev}${k.serie ? ` (${dilu(k)})` : ''}`,

    pohledy: [['police', 'Police'], ['karty', 'Karty'], ['seznam', 'Seznam']],
    zobraz: {
      police: videt => `<div class="shelf">${videt.map(k => {
        const v = (VYSKA[k.velikost] || VYSKA.stredni) + hash(k.id) % 14, t = Math.round(Math.min(74, 28 + (k.stran || 200) / 18));
        return `<button class="spine s${hash(k.id + 's') % 4}${k.pujceno ? ' off' : ''}" data-id="${esc(k.id)}" title="${esc(k.nazev)}" style="${barvy(k)};--v:${v}px;--t:${t}px"><span><b>${esc(k.nazev)}</b><small>${k.pujceno ? 'půjčená' : esc(prijmeni(k))}</small></span></button>`;
      }).join('')}</div>`,
      karty: videt => `<div class="cards">${videt.map(k => `<button class="card" data-id="${esc(k.id)}">${obal(k)}<h3>${esc(k.nazev)}</h3>
        <p>${strucne(k)}</p>${stitky(k)}</button>`).join('')}</div>`,
      seznam: videt => `<table><thead><tr><th>Knížka</th><th>Autor</th><th class="opt">Série</th><th class="opt">Žánr</th><th class="opt">Stran</th><th class="opt">Čtení</th></tr></thead>
        <tbody>${videt.map(k => `<tr data-id="${esc(k.id)}"><td><button data-id="${esc(k.id)}">${esc(k.nazev)}</button>${k.pujceno ? ' <span class="tag">Půjčená</span>' : ''}</td><td>${esc(k.autor)}</td>
        <td class="opt">${esc(dilu(k))}</td><td class="opt">${esc((k.zanr || []).join(', '))}</td><td class="opt num">${k.stran ? +k.stran : ''}</td><td class="opt">${STAV[k.stav] || ''}</td></tr>`).join('')}</tbody></table>`},

    detail(k) {
      const serie = k.serie ? this.data.filter(x => x.serie === k.serie).sort((a, b) => (a.dil || 0) - (b.dil || 0)) : [];
      return {
        nadpis: `${k.autor ? `<p class="aut">${esc(k.autor)}</p>` : ''}${k.original && k.original !== k.nazev ? `<p class="sub">V originále ${esc(k.original)}</p>` : ''}`,
        radky: [['Domácnost', k.domacnost], ['Kde stojí', k.umisteni], ['Čtení', STAV[k.stav]], ['Naše hodnocení', k.hodnoceni && `${k.hodnoceni} z 10`], ['Žánr', (k.zanr || []).join(', ')], ['Věk', k.vek && `od ${k.vek} let`],
          ['Počet stran', k.stran], ['Ilustrace', k.ilustrator], ['Vydavatel', k.vydavatel], ['Rok vydání', k.rok], ['Jazyk', k.jazyk], ['ISBN', k.isbn]],
        konec: `${serie.length ? `<div><h3>${esc(k.serie)}</h3><ul class="serie">${serie.map(x => `<li>${x === k ? `<b>${x.dil ? +x.dil + '. ' : ''}${esc(x.nazev)}</b>` : `<a href="#knihy/${esc(x.id)}">${x.dil ? +x.dil + '. ' : ''}${esc(x.nazev)}</a>`}${x.prani ? ' (přejeme si)' : x.domacnost && x.domacnost !== k.domacnost ? ` (${esc(x.domacnost)})` : ''}</li>`).join('')}</ul></div>` : ''}
          ${k.poznamka ? `<div><h3>Poznámka</h3><p class="pre">${esc(k.poznamka)}</p></div>` : ''}
          ${web(k.odkaz) ? `<p><a href="${esc(web(k.odkaz))}" target="_blank" rel="noopener">Víc o knížce</a></p>` : ''}`};
    },

    formular: k => `<div class="isbn">${pole('isbn', 'ISBN (číslo u čárového kódu)', k, 'text', 'inputmode="numeric"')}<button type="button" id="u-nacti">Doplnit údaje</button></div>
      <p id="u-info" role="status"></p>
      <div class="grid">${pole('nazev', 'Název', k, 'text', 'required')}${pole('autor', 'Autor (víc oddělit čárkou)', k)}${pole('original', 'Původní název', k)}</div>
      <div class="grid">${pole('serie', 'Série', k)}${cislo('dil', 'Díl', k, 1, 999)}${pole('zanr', 'Žánr (oddělené čárkou)', k)}${cislo('vek', 'Věk od', k, 1, 99)}</div>
      <div class="grid">${pole('vydavatel', 'Vydavatel', k)}${cislo('rok', 'Rok vydání', k, 0, 2100)}${cislo('stran', 'Počet stran', k, 1, 9999)}${pole('jazyk', 'Jazyk', k)}${pole('ilustrator', 'Ilustrace', k)}</div>
      <div class="grid">${volba('stav', 'Čtení', [['', 'Neuvedeno'], ...Object.entries(STAV)], k.stav || '')}${cislo('hodnoceni', 'Hodnocení 1–10', k, 1, 10)}
      ${volba('velikost', 'Výška knížky', [['mala', 'Malá'], ['stredni', 'Střední'], ['velka', 'Velká']], k.velikost || 'stredni')}${poleDomacnost(k)}${pole('umisteni', 'Knihovna, police', k, 'text', 'list="u-mista" placeholder="Pracovna, vyšší police"')}${naseptavac('u-mista', [...new Set(TYPY.knihy.data.map(x => x.umisteni).filter(Boolean))].sort(cs))}</div>
      <label>Popis<textarea id="u-popis" rows="4">${esc(k.popis)}</textarea></label>
      <label>Poznámka (uvidí ji každý)<textarea id="u-poznamka" rows="2">${esc(k.poznamka)}</textarea></label>
      <div class="grid">${pole('odkaz', 'Odkaz na stránku knížky', k, 'url', 'placeholder="https://" pattern="https://.*"')}${poleFoto()}</div>`,
    poOtevreni() {
      $('u-nacti').onclick = async e => {
        const b = e.target; b.disabled = true; $('u-info').textContent = 'Hledám…';
        try {
          const d = await podleIsbn(cisteIsbn()); let n = 0;
          for (const i in d) if (d[i] && !$('u-' + i).value) { $('u-' + i).value = d[i]; n++; }
          $('u-info').textContent = n ? 'Prázdná pole jsou doplněná, zkontroluj je.' : 'Nic nového k doplnění.';
        } catch (x) { $('u-info').textContent = x.message; }
        b.disabled = false;
      };
    },
    texty: ['nazev', 'autor', 'original', 'serie', 'vydavatel', 'jazyk', 'ilustrator', 'stav', 'velikost', 'domacnost', 'umisteni', 'popis', 'poznamka', 'odkaz'],
    cisla: ['dil', 'vek', 'rok', 'stran', 'hodnoceni'],
    dopln(z, v) { z.isbn = cisteIsbn(); z.zanr = seznamem(v('zanr'), ','); }
  };
}
