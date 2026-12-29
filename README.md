# Knihovna

Online katalog domácích knížek a deskových her. Nahoře se vybírá domácnost (Doma, Chalupa…) a vpravo Knížky nebo Deskové hry.
Statická stránka pro GitHub Pages, bez serveru a bez sestavování. Vznikla spojením repozitářů `knizky` a `deskovky`, ty už jen přesměrovávají sem.

- **Knížky:** police, karty, seznam, přání, přepínač knihoven, filtry, výběr knížky ke čtení, doplnění podle ISBN.
- **Deskové hry:** police, mapa večera (čas × náročnost), karty, seznam, přání, filtry a losování.

## Soubory
- `knihy.json`, `hry.json` – data katalogu, jediné soubory, které se běžně mění
- `fotky/` – fotky vlastních obálek a krabic
- `ukazka-knihy.json`, `ukazka-hry.json` – ukázková data pro `?ukazka`
- `app.js` společný základ, `knihy.js` a `hry.js` to, v čem se liší (pohledy, filtry, podrobnosti, formulář), `sprava.js` úpravy na stránce, `style.css` vzhled (hry mají vlastní barvy a písmo v `[data-typ=hry]`)

Po změně `.js` nebo `style.css` zvýšit `?v=` v `index.html`.

## Adresy
`#knihy`, `#hry` otevřou rovnou daný katalog, `#knihy/prani`, `#hry/prani` seznam přání a `#hry/id-hry` podrobnosti.

## Společná pole
Povinné: `id` (malá písmena, číslice, pomlčky, neměnit – je v odkazech), `nazev`.

Nepovinné: `original`, `autor`, `vydavatel`, `rok`, `jazyk`, `vek`, `hodnoceni` 1–10, `velikost` (`mala`, `stredni`, `velka`),
`domacnost` („Doma“, „Chalupa“, další se v přepínači objeví samy; pevné pořadí je v `DOMACNOSTI` v `app.js`),
`popis`, `poznamka`, `odkaz` (https), `foto` (`fotky/…jpg`), `barva` 1–10 (bez fotky), `pujceno` true,
`prani` true (na seznamu přání, zatím ji nemáme, nepočítá se mezi vlastní a nemá domácnost), `pridano` RRRR-MM-DD.

## Jen knížky
`autor` je „Jméno Příjmení“, víc oddělit čárkou; řadí se podle posledního slova prvního autora.
`serie`, `dil`, `zanr` [texty], `stran` (počítá se z nich šířka hřbetu), `ilustrator`, `isbn` (jen číslice), `stav` (`prectena`, `rozectena`, `chci`),
`umisteni` (knihovna, police, místo, oddělené čárkou: „Pracovna, vyšší police, 5. zleva: Romány a povídky“; první část je v přepínači knihoven, druhá ve filtru Police).
Knížku bez `vek` filtr podle věku neukáže.

## Jen hry
`hraciOd`, `hraciDo` (99 = bez horní hranice), `nejlepsi` [čísla], `casOd`, `casDo` (minuty), `narocnost` 1–5, `kategorie` [texty],
`rozsireni` [texty], `pravidla` (https), `misto` (kde hra leží, např. „Velká police, 2. sloupec zleva, 1. odspodu“).

Všechno v repozitáři je veřejné: nepsat, komu je věc půjčená ani kde bydlí. Domácnosti pojmenovat obecně, bez obce a adresy.

## Úpravy
- **Na stránce:** Správa katalogu a klíč z GitHubu (fine-grained token, jen tento repozitář, Contents: Read and write). Jeden klíč platí pro knížky i hry.
  Doplnit údaje u knížky hledá podle ISBN v Open Library, české knihy zná jen některé.
- **V souboru:** upravit `knihy.json` nebo `hry.json`, commit, push. Před úpravou `git pull`, stránka mohla mezitím něco uložit.
