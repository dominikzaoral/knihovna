'use strict';
// Deskové hry: pohledy, filtry, podrobnosti a pole formuláře.
{
  const VEL = {mala: [172, 34], stredni: [206, 42], velka: [240, 54]};   // výška a nejmenší šířka krabice na polici
  const CASY = [['Do 15 minut', 15], ['Do půl hodiny', 30], ['Do hodiny', 60], ['Na celý večer', Infinity]];
  const NAROKY = [['Úplná pohoda', 1, 1], ['Lehká', 2, 2], ['Chce to přemýšlet', 3, 3], ['Pořádná výzva', 4, 5]];
  const rozsah = (a, b) => !a && !b ? '' : !b || a === b ? `${a || b}` : !a ? `do ${b}` : `${a}–${b}`;
  const hraci = h => h.hraciDo >= 99 ? `${h.hraciOd || 1}+` : rozsah(h.hraciOd, h.hraciDo);   // 99 = bez horní hranice
  const cas = h => rozsah(h.casOd, h.casDo);
  const lidi = h => { const t = hraci(h), n = h.hraciDo || h.hraciOd; return t && `${t} ${n === 1 ? 'hráč' : n < 5 ? 'hráči' : 'hráčů'}`; };
  const pipy = n => n ? `<span class="pips" role="img" aria-label="${+n} z 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>` : '';
  const kdo = h => h.pujceno ? 'půjčeno' : esc(hraci(h));
  const strucne = h => [lidi(h), cas(h) && cas(h) + ' min', h.vek && `od ${+h.vek} let`].filter(Boolean).map(esc).join(', ');

  TYPY.hry = {
    nazev: 'Deskové hry',
    pocet: n => pocet(n, 'hra', 'hry', 'her'),
    slova: {pridat: 'Přidat hru', nova: 'Nová hra', jedna: 'hra', smazat: 'Smazat hru', smazal: 'Hru mezitím někdo smazal.', kam: 've sbírce', slug: 'hra',
      pujceno: 'Hra je teď půjčená', foto: 'Fotka krabice', odkaz: 'Odkaz na hru', pranoPrazdno: 'Až nás nějaká hra zaujme, objeví se tady.', zadna: 'zatím žádná hra',
      prida: 'Hry se přidávají', prvni: 'Police zatím čeká na první hru', uvolni: 'Zkus uvolnit počet hráčů nebo čas, případně zrušit filtry.'},
    barvy: [['#d8322a', '#fff'], ['#1f5fa8', '#fff'], ['#f2b01e', '#2b1220'], ['#2c7a5b', '#fff'], ['#6b2f7d', '#fff'],
      ['#ef7f3a', '#2b1220'], ['#177e89', '#fff'], ['#f4ead9', '#2b1220'], ['#33354f', '#fff'], ['#e58fb0', '#2b1220']],
    motivy: [
      '<path d="M50 8a16 16 0 0 1 14 24c16 3 30 10 30 18 0 6-9 8-18 8 5 12 14 22 14 32H58L50 74 42 90H10c0-10 9-20 14-32-9 0-18-2-18-8 0-8 14-15 30-18A16 16 0 0 1 50 8Z"/>',
      '<path fill-rule="evenodd" d="M20 8h60a12 12 0 0 1 12 12v60a12 12 0 0 1-12 12H20A12 12 0 0 1 8 80V20A12 12 0 0 1 20 8Zm10 14a8 8 0 1 0 .1 0Zm40 0a8 8 0 1 0 .1 0ZM50 42a8 8 0 1 0 .1 0ZM30 62a8 8 0 1 0 .1 0Zm40 0a8 8 0 1 0 .1 0Z"/>',
      '<path fill-rule="evenodd" d="M50 4 90 27v46L50 96 10 73V27Zm0 16L24 35v30l26 15 26-15V35Z"/>',
      '<path d="M50 6a19 19 0 0 1 11 34h9v9H61c1 16 8 27 17 35v10H22V84c9-8 16-19 17-35H30v-9h9A19 19 0 0 1 50 6Z"/>',
      '<path d="m14 24 34-12 26 70-34 12Z"/><path d="M58 10h30a5 5 0 0 1 5 5v62a5 5 0 0 1-5 5h-6Z"/>'],
    strucne,

    razeni: {
      nazev: () => 0, hodnoceni: (a, b) => (b.hodnoceni || 0) - (a.hodnoceni || 0),
      cas: (a, b) => (a.casDo || a.casOd || 999) - (b.casDo || b.casOd || 999),
      narocnost: (a, b) => (a.narocnost || 9) - (b.narocnost || 9),
      hraci: (a, b) => (b.hraciDo || 0) - (a.hraciDo || 0),
      pridano: (a, b) => cs(b.pridano, a.pridano)},
    hledat: h => [h.nazev, h.original, h.autor, h.vydavatel, ...(h.kategorie || []), ...(h.rozsireni || [])],
    filtr(f) {
      const n = +f.hraci.value, t = +f.cas.value, v = +f.vek.value, k = f.kategorie.value;
      return {zapnuty: n || t || v || k, sedi: h => {
        const od = h.hraciOd || h.hraciDo, dO = h.hraciDo || h.hraciOd;
        return (!n || (od && (n === 8 ? dO >= 8 : od <= n && dO >= n))) && (!t || (h.casDo || h.casOd || Infinity) <= t)
          && (!v || (h.vek || 0) <= v) && (!k || (h.kategorie || []).includes(k));
      }};
    },
    moznosti: (f, v) => moznosti(f.kategorie, 'Všechny', v.flatMap(h => h.kategorie || [])),
    losuj: videt => [videt.filter(h => !h.pujceno), videt],
    textem: h => `${h.nazev}${hraci(h) ? ` (${lidi(h)}${cas(h) ? `, ${cas(h)} min` : ''})` : ''}`,

    pohledy: [['police', 'Police'], ['mapa', 'Mapa večera'], ['karty', 'Karty'], ['seznam', 'Seznam']],
    zobraz: {
      police: videt => `<div class="regal">${videt.map(h => {
        const [v, s] = VEL[h.velikost] || VEL.stredni;
        return `<button class="${h.pujceno ? 'off' : ''}" data-id="${esc(h.id)}" style="${barvy(h)};--v:${v}px;--s:${s}px"><b>${esc(h.nazev)}</b><span>${kdo(h)}</span></button>`;
      }).join('')}</div>`,
      mapa(videt) {
        const cas = h => h.casDo || h.casOd, stitky = r => r.map(h => `<button data-id="${esc(h.id)}" style="${barvy(h)}"><b>${esc(h.nazev)}</b><span>${kdo(h)}</span></button>`).join('');
        const radky = NAROKY.map(([nazev, od, dO]) => {
          const r = videt.filter(h => cas(h) && h.narocnost >= od && h.narocnost <= dO);
          return r.length ? `<h3>${nazev}</h3>` + CASY.map(([t, m], i) => `<div class="pole"><h4>${t}</h4>${stitky(r.filter(h => cas(h) <= m && (!i || cas(h) > CASY[i - 1][1])))}</div>`).join('') : '';
        }).join('');
        const zbytek = videt.filter(h => !cas(h) || !h.narocnost);   // bez času nebo náročnosti je nejde zařadit
        return `<div class="mapa"><span></span>${CASY.map(c => `<h2>${c[0]}</h2>`).join('')}${radky}${zbytek.length ? `<h3>Chybí čas nebo náročnost</h3><div class="pole bez">${stitky(zbytek)}</div>` : ''}</div>`;
      },
      karty: videt => `<div class="cards">${videt.map(h => `<button class="card" data-id="${esc(h.id)}">${obal(h)}<h3>${esc(h.nazev)}</h3>
        <p>${strucne(h)}</p>${h.pujceno ? '<span class="tag">Půjčeno</span>' : ''}</button>`).join('')}</div>`,
      seznam: videt => `<table><thead><tr><th>Hra</th><th>Hráči</th><th>Minut</th><th class="opt">Věk</th><th class="opt">Náročnost</th><th class="opt">Kategorie</th></tr></thead>
        <tbody>${videt.map(h => `<tr data-id="${esc(h.id)}"><td><button data-id="${esc(h.id)}">${esc(h.nazev)}</button>${h.pujceno ? ' <span class="tag">Půjčeno</span>' : ''}</td><td class="num">${esc(hraci(h))}</td><td class="num">${esc(cas(h))}</td>
        <td class="opt">${h.vek ? +h.vek + '+' : ''}</td><td class="opt">${pipy(h.narocnost)}</td><td class="opt">${esc((h.kategorie || []).join(', '))}</td></tr>`).join('')}</tbody></table>`},

    detail(h) {
      const max = h.hraciDo >= 99 ? 8 : Math.max(6, Math.min(12, h.hraciDo || 0));
      const odkazy = [['Pravidla', web(h.pravidla)], ['Víc o hře', web(h.odkaz)]].filter(o => o[1]);
      return {
        nadpis: h.original && h.original !== h.nazev ? `<p class="sub">${esc(h.original)}</p>` : '',
        telo: `${h.hraciOd || h.hraciDo ? `<div><h3>Počet hráčů</h3><div class="players">${Array.from({length: max}, (_, k) => k + 1).map(k => `<i class="${(h.nejlepsi || []).includes(k) ? 'best' : k >= (h.hraciOd || h.hraciDo) && k <= (h.hraciDo || h.hraciOd) ? 'on' : ''}">${k}</i>`).join('')}</div>${h.hraciDo >= 99 ? '<p class="sub">I ve větším počtu</p>' : ''}${(h.nejlepsi || []).length ? `<p class="sub">Nejlepší v ${esc(h.nejlepsi.join(', '))}</p>` : ''}</div>` : ''}
          ${h.narocnost ? `<div><h3>Náročnost</h3>${pipy(h.narocnost)}</div>` : ''}`,
        radky: [['Délka hry', cas(h) && cas(h) + ' minut'], ['Věk', h.vek && `od ${h.vek} let`], ['Domácnost', h.domacnost], ['Kde je', h.misto], ['Naše hodnocení', h.hodnoceni && `${h.hodnoceni} z 10`],
          ['Autor', h.autor], ['Vydavatel', h.vydavatel], ['Rok vydání', h.rok], ['Jazyk', h.jazyk], ['Kategorie', (h.kategorie || []).join(', ')]],
        konec: `${(h.rozsireni || []).length ? `<div><h3>Rozšíření</h3><ul>${h.rozsireni.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>` : ''}
          ${h.poznamka ? `<div><h3>Poznámka</h3><p class="pre">${esc(h.poznamka)}</p></div>` : ''}
          ${odkazy.length ? `<p>${odkazy.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`).join(' &nbsp; ')}</p>` : ''}`};
    },

    formular: h => `<div class="grid">${pole('nazev', 'Název', h, 'text', 'required')}${pole('original', 'Původní název', h)}</div>
      <div class="grid">${cislo('hraciOd', 'Hráčů od', h, 1, 99)}${cislo('hraciDo', 'Hráčů do (99 = a víc)', h, 1, 99)}${pole('nejlepsi', 'Nejlepší v (např. 3, 4)', h)}${cislo('casOd', 'Minut od', h, 1, 9999)}${cislo('casDo', 'Minut do', h, 1, 9999)}${cislo('vek', 'Věk od', h, 1, 99)}</div>
      <div class="grid">${volba('narocnost', 'Náročnost', [['', 'Neuvedeno'], ...['Velmi snadná', 'Snadná', 'Střední', 'Náročná', 'Velmi náročná'].map((t, i) => [i + 1, t])], h.narocnost || '')}
      ${cislo('hodnoceni', 'Hodnocení 1–10', h, 1, 10)}${volba('velikost', 'Velikost krabice', [['mala', 'Malá'], ['stredni', 'Střední'], ['velka', 'Velká']], h.velikost || 'stredni')}${cislo('rok', 'Rok vydání', h, 0, 2100)}</div>
      <div class="grid">${pole('kategorie', 'Kategorie (oddělené čárkou)', h)}${pole('autor', 'Autor', h)}${pole('vydavatel', 'Vydavatel', h)}${pole('jazyk', 'Jazyk', h)}${poleDomacnost(h)}${pole('misto', 'Kde je (police, sloupec)', h)}</div>
      <label>Popis<textarea id="u-popis" rows="4">${esc(h.popis)}</textarea></label>
      <label>Rozšíření (každé na řádek)<textarea id="u-rozsireni" rows="2">${esc((h.rozsireni || []).join('\n'))}</textarea></label>
      <label>Poznámka (uvidí ji každý)<textarea id="u-poznamka" rows="2">${esc(h.poznamka)}</textarea></label>
      <div class="grid">${pole('pravidla', 'Odkaz na pravidla', h, 'url', 'placeholder="https://" pattern="https://.*"')}${pole('odkaz', 'Odkaz na stránku hry', h, 'url', 'placeholder="https://" pattern="https://.*"')}${poleFoto()}</div>`,
    texty: ['nazev', 'original', 'velikost', 'autor', 'vydavatel', 'jazyk', 'domacnost', 'misto', 'popis', 'poznamka', 'pravidla', 'odkaz'],
    cisla: ['hraciOd', 'hraciDo', 'casOd', 'casDo', 'vek', 'narocnost', 'hodnoceni', 'rok'],
    dopln(z, v) {
      if (z.hraciOd && z.hraciDo && z.hraciOd > z.hraciDo) throw new Error('Hráčů od je víc než hráčů do.');
      if (z.casOd && z.casDo && z.casOd > z.casDo) throw new Error('Minut od je víc než minut do.');
      z.nejlepsi = (v('nejlepsi').match(/\d+/g) || []).map(Number);
      z.kategorie = seznamem(v('kategorie'), ',');
      z.rozsireni = seznamem(v('rozsireni'), '\n');
    }
  };
}
