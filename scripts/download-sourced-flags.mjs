#!/usr/bin/env node
/**
 * Download authentic historical flag PNGs from Wikimedia Commons.
 * Writes static/flags/{id}.png and updates static/flags/sources.json.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FLAGS_DIR = join(__dirname, '../static/flags');
const SOURCES_PATH = join(FLAGS_DIR, 'sources.json');
const THUMB_WIDTH = 320;
const ACCESS_DATE = '2026-08-01';

/** @type {Array<{id:string, commonsFile:string, design:string, era:string, notes?:string}>} */
const SOURCED_FLAGS = [
  {
    id: "af-taliban-1996",
    commonsFile: "Flag of Taliban (original).svg",
    design: "White Shahada flag (Taliban 1996–2001)",
    era: "1996–2001"
  },
  {
    id: "eg-arab",
    commonsFile: "Flag of the United Arab Republic (1958–1971), Flag of Syria (1980–2024).svg",
    design: "UAR red-white-black tricolor with two green stars",
    era: "1958–1971"
  },
  {
    id: "eg-kingdom",
    commonsFile: "Flag of Egypt (1922-1958).svg",
    design: "Green field with white crescent and three stars",
    era: "1922–1952"
  },
  {
    id: "et-derg",
    commonsFile: "Flag of Ethiopia (1975–1987, with emblem).svg",
    design: "Ethiopian tricolor with Derg emblem",
    era: "1974–1991"
  },
  {
    id: "et-empire",
    commonsFile: "Flag of Ethiopia (1897–1974).svg",
    design: "Green-yellow-red with Lion of Judah",
    era: "1897–1974"
  },
  {
    id: "gr-junta",
    commonsFile: "Flag of Greece (1970–1975).svg",
    design: "Greek national nine-stripe flag",
    era: "1967–1974"
  },
  {
    id: "gr-kingdom",
    commonsFile: "State Flag of Greece (1863-1924 and 1935-1973).svg",
    design: "Greek state flag with crown on cross",
    era: "1832–1973"
  },
  {
    id: "hu-1956",
    commonsFile: "Flag of Hungary (1949-1956).svg",
    design: "Hungarian People's Republic with Rákosi coat of arms",
    era: "1949–1956"
  },
  {
    id: "hu-ppr",
    commonsFile: "Flag of Hungary (1957-1989).svg",
    design: "Hungarian People's Republic with Kádár-era emblem",
    era: "1957–1989"
  },
  {
    id: "hu-kingdom",
    commonsFile: "Flag of Hungary with arms (state).svg",
    design: "Hungarian national colors with coat of arms",
    era: "1867–1945"
  },
  {
    id: "ir-pahlavi",
    commonsFile: "State flag of Iran (1964–1980).svg",
    design: "Green-white-red with lion-and-sun emblem",
    era: "1925–1978"
  },
  {
    id: "ro-communist",
    commonsFile: "Flag of Romania (1965-1989).svg",
    design: "Tricolor with socialist republic emblem",
    era: "1965–1989"
  },
  {
    id: "ro-ppr",
    commonsFile: "Flag of Romania (1948-1952).svg",
    design: "Tricolor with 1948 People's Republic emblem",
    era: "1947–1964"
  },
  {
    id: "ro-kingdom",
    commonsFile: "Flag of Romania (with coat of arms).svg",
    design: "Tricolor with royal coat of arms",
    era: "1881–1947"
  },
  {
    id: "tx",
    commonsFile: "Flag of Texas.svg",
    design: "Lone Star flag (Republic of Texas)",
    era: "1836–1845"
  },
  {
    id: "de-east",
    commonsFile: "Flag of East Germany (1949–1959).png",
    design: "Plain black-red-gold tricolor",
    era: "1946–1948"
  },
  {
    id: "de-ddr",
    commonsFile: "Flag of East Germany.svg",
    design: "GDR black-red-gold with hammer and compass",
    era: "1949–1990"
  },
  {
    id: "aceh",
    commonsFile: "Flag of Aceh Sultanate.svg",
    design: "Aceh Sultanate red-yellow-green banner",
    era: "1496–1903"
  },
  {
    id: "ashanti",
    commonsFile: "Flag of Ashanti.svg",
    design: "Ashanti golden stool banner",
    era: "1701–1902"
  },
  {
    id: "at-austria-hungary",
    commonsFile: "Flag of Austria-Hungary (1869-1918).svg",
    design: "Austro-Hungarian red-white-red and green-white-red",
    era: "1867–1918"
  },
  {
    id: "bahawalpur",
    commonsFile: "Flag of Bahawalpur.svg",
    design: "Bahawalpur state flag",
    era: "1802–1955"
  },
  {
    id: "bali",
    commonsFile: "Flag of Bali.svg",
    design: "Bali rajadhiraja banner",
    era: "914–1908"
  },
  {
    id: "banten",
    commonsFile: "Flag of Banten.svg",
    design: "Banten Sultanate colors",
    era: "1526–1813"
  },
  {
    id: "bavaria",
    commonsFile: "Flag of Bavaria (striped).svg",
    design: "Bavarian blue-white lozenges/stripes",
    era: "1806–1918"
  },
  {
    id: "brunei",
    commonsFile: "Flag of Brunei 1906.svg",
    design: "Brunei historical yellow flag with emblem",
    era: "1368–1959"
  },
  {
    id: "buganda",
    commonsFile: "Flag of Buganda.svg",
    design: "Buganda kingdom banner",
    era: "1300–"
  },
  {
    id: "bukhara",
    commonsFile: "Flag of the Emirate of Bukhara.svg",
    design: "Bukhara Emirate flag",
    era: "1785–1920"
  },
  {
    id: "champasak",
    commonsFile: "Flag of the Kingdom of Champasak.svg",
    design: "Champasak kingdom flag",
    era: "1713–1946"
  },
  {
    id: "cn-ming",
    commonsFile: "Seal of Ming dynasty.svg",
    design: "Ming dynasty seal on yellow field tradition",
    era: "1368–1644"
  },
  {
    id: "csa",
    commonsFile: "Naval jack of the Confederate States of America (2-3).svg",
    design: "Confederate battle flag (red field, blue saltire with white stars)",
    era: "1861–1865"
  },
  {
    id: "darfur",
    commonsFile: "Flag of Darfur.svg",
    design: "Darfur Sultanate banner",
    era: "1603–1916"
  },
  {
    id: "diriyah",
    commonsFile: "Flag of the First Saudi State.svg",
    design: "First Saudi State green banner",
    era: "1744–1818"
  },
  {
    id: "es-burgundy",
    commonsFile: "Flag of Cross of Burgundy.svg",
    design: "Spanish Burgundian cross saltire",
    era: "1506–1784"
  },
  {
    id: "fiji-kingdom",
    commonsFile: "Flag of the Kingdom of Fiji (1871-1874).svg",
    design: "Fijian kingdom white-blue vertical bicolor",
    era: "1871–1874"
  },
  {
    id: "fr-bourbon",
    commonsFile: "Pavillon royal de la France.svg",
    design: "White Bourbon royal ensign",
    era: "1000–1830"
  },
  {
    id: "fr-consulate",
    commonsFile: "Flag of France (1794-1815).svg",
    design: "French tricolor (Consulate period)",
    era: "1799–1803"
  },
  {
    id: "fr-empire",
    commonsFile: "Flag of France (1794-1815).svg",
    design: "French tricolor (Empire period)",
    era: "1804–1870"
  },
  {
    id: "fr-july",
    commonsFile: "Flag of France (1794-1815).svg",
    design: "French tricolor (July Monarchy)",
    era: "1830–1847"
  },
  {
    id: "fr-republic-2",
    commonsFile: "Flag of France (1794-1815).svg",
    design: "French tricolor (Second Republic)",
    era: "1848–1851"
  },
  {
    id: "fr-revolution",
    commonsFile: "Flag of France (1790-1794).svg",
    design: "Revolutionary tricolor with reversed order",
    era: "1790–1798"
  },
  {
    id: "gb-england",
    commonsFile: "Flag of England.svg",
    design: "St George's Cross",
    era: "1000–"
  },
  {
    id: "gb-scotland",
    commonsFile: "Flag of Scotland.svg",
    design: "St Andrew's Cross (Saltire)",
    era: "1000–"
  },
  {
    id: "gb-union-1707",
    commonsFile: "Flag of Great Britain (1707–1800).svg",
    design: "Union Jack without St Patrick's saltire",
    era: "1707–1800"
  },
  {
    id: "hanover",
    commonsFile: "Royal Standard of Hanover.svg",
    design: "Hanover royal standard",
    era: "1814–1866"
  },
  {
    id: "hawaii",
    commonsFile: "Flag of Hawaii.svg",
    design: "Hawaiian kingdom union jack canton",
    era: "1810–1893"
  },
  {
    id: "jambi",
    commonsFile: "Flag of Jambi.svg",
    design: "Jambi Sultanate flag",
    era: "1560–1906"
  },
  {
    id: "johor",
    commonsFile: "Flag of Johor.svg",
    design: "Johor Sultanate flag",
    era: "1528–"
  },
  {
    id: "kazakh-khanate",
    commonsFile: "Flag of the Kazakh Khanate.svg",
    design: "Kazakh Khanate blue banner",
    era: "1465–1848"
  },
  {
    id: "kedah",
    commonsFile: "Flag of Kedah.svg",
    design: "Kedah Sultanate flag",
    era: "1136–"
  },
  {
    id: "khiva",
    commonsFile: "Flag of the Khanate of Khiva.svg",
    design: "Khiva Khanate flag",
    era: "1511–1920"
  },
  {
    id: "kokand",
    commonsFile: "Flag of the Khanate of Kokand.svg",
    design: "Kokand Khanate flag",
    era: "1709–1876"
  },
  {
    id: "konbaung",
    commonsFile: "Flag of Burma.svg",
    design: "Konbaurg/Burmese peacock flag",
    era: "1752–1885"
  },
  {
    id: "lombardy",
    commonsFile: "Flag of the Kingdom of Lombardy–Venetia.svg",
    design: "Lombardy-Venetia green-white-red",
    era: "1815–1866"
  },
  {
    id: "lozi",
    commonsFile: "Flag of Barotseland.svg",
    design: "Barotseland/Lozi kingdom flag",
    era: "1830–1890"
  },
  {
    id: "malacca",
    commonsFile: "Flag of Malacca.svg",
    design: "Malacca Sultanate flag",
    era: "1400–1511"
  },
  {
    id: "maratha",
    commonsFile: "Flag of the Maratha Empire.svg",
    design: "Maratha bhagwa (saffron) banner",
    era: "1674–1818"
  },
  {
    id: "massina",
    commonsFile: "Flag of the Massina Empire.svg",
    design: "Massina Fulani jihad banner",
    era: "1818–1862"
  },
  {
    id: "merina",
    commonsFile: "Flag of the Merina Kingdom.svg",
    design: "Merina kingdom red-white banner",
    era: "1540–1897"
  },
  {
    id: "modena",
    commonsFile: "Flag of the Duchy of Modena.svg",
    design: "Modena ducal flag",
    era: "1452–1860"
  },
  {
    id: "moldavia",
    commonsFile: "Flag of Moldavia.svg",
    design: "Moldavian aurochs head banner",
    era: "1346–1859"
  },
  {
    id: "mx-empire",
    commonsFile: "Flag of Mexico (1821-1823).svg",
    design: "First Mexican Empire tricolor",
    era: "1821–1867"
  },
  {
    id: "mysore",
    commonsFile: "Flag of Mysore.svg",
    design: "Kingdom of Mysore flag",
    era: "1399–1947"
  },
  {
    id: "naples",
    commonsFile: "Flag of the Kingdom of Naples.svg",
    design: "Kingdom of Naples flag",
    era: "1282–1861"
  },
  {
    id: "nejd",
    commonsFile: "Flag of Nejd (1921).svg",
    design: "Nejd green banner",
    era: "1824–1891"
  },
  {
    id: "nl-batavian",
    commonsFile: "Flag of the Netherlands.svg",
    design: "Batavian Republic Dutch tricolor",
    era: "1795–1805"
  },
  {
    id: "nl-prince",
    commonsFile: "Prinsenvlag.svg",
    design: "Orange-white-blue Prince's Flag",
    era: "1572–1814"
  },
  {
    id: "pahang",
    commonsFile: "Flag of Pahang.svg",
    design: "Pahang Sultanate flag",
    era: "1470–"
  },
  {
    id: "papal-states",
    commonsFile: "Flag of the Papal States (pre 1808).svg",
    design: "Papal yellow-red vertical bicolor",
    era: "754–1870"
  },
  {
    id: "parma",
    commonsFile: "Flag of the Duchy of Parma.svg",
    design: "Parma ducal flag",
    era: "1545–1860"
  },
  {
    id: "perak",
    commonsFile: "Flag of Perak.svg",
    design: "Perak Sultanate flag",
    era: "1528–"
  },
  {
    id: "prussia",
    commonsFile: "Flag of Prussia (1892-1918).svg",
    design: "Prussian black-white horizontal bicolor",
    era: "1701–1918"
  },
  {
    id: "riau-lingga",
    commonsFile: "Flag of Riau-Lingga Sultanate.svg",
    design: "Riau-Lingga Sultanate flag",
    era: "1824–1911"
  },
  {
    id: "sarawak",
    commonsFile: "Flag of the Kingdom of Sarawak.svg",
    design: "Sarawak kingdom yellow-red-black cross",
    era: "1841–1946"
  },
  {
    id: "sardinia",
    commonsFile: "Flag of the Kingdom of Sardinia.svg",
    design: "Sardinia white cross on red",
    era: "1324–1861"
  },
  {
    id: "savoy",
    commonsFile: "Flag of the Kingdom of Sardinia.svg",
    design: "Savoy/Sardinia cross banner",
    era: "1416–1860"
  },
  {
    id: "saxony",
    commonsFile: "Flag of Saxony.svg",
    design: "Saxon white-green bicolor",
    era: "1815–1918"
  },
  {
    id: "selangor",
    commonsFile: "Flag of Selangor.svg",
    design: "Selangor Sultanate flag",
    era: "1766–"
  },
  {
    id: "sicily",
    commonsFile: "Flag of the Kingdom of the Two Sicilies (1816).svg",
    design: "Two Sicilies flag",
    era: "1130–1861"
  },
  {
    id: "sikh-empire",
    commonsFile: "Nishan Sahib.svg",
    design: "Sikh Nishan Sahib saffron flag",
    era: "1799–1849"
  },
  {
    id: "sokoto",
    commonsFile: "Flag of the Sokoto Caliphate.svg",
    design: "Sokoto Caliphate green banner",
    era: "1804–1903"
  },
  {
    id: "sulu",
    commonsFile: "Flag of Sulu.svg",
    design: "Sulu Sultanate flag",
    era: "1405–1915"
  },
  {
    id: "taiping",
    commonsFile: "Flag of Taiping Heavenly Kingdom.svg",
    design: "Taiping Heavenly Kingdom banner",
    era: "1851–1864"
  },
  {
    id: "terengganu",
    commonsFile: "Flag of Terengganu.svg",
    design: "Terengganu Sultanate flag",
    era: "1708–"
  },
  {
    id: "tibet",
    commonsFile: "Flag of Tibet.svg",
    design: "Snow Lion flag of Tibet",
    era: "1642–1951"
  },
  {
    id: "tripolitania",
    commonsFile: "Flag of Cyrenaica.svg",
    design: "Tripolitania/Cyrenaica crescent-star flag",
    era: "1551–1912"
  },
  {
    id: "tuscany",
    commonsFile: "Flag of the Grand Duchy of Tuscany.svg",
    design: "Tuscan grand ducal flag",
    era: "1569–1860"
  },
  {
    id: "two-sicilies",
    commonsFile: "Flag of the Kingdom of the Two Sicilies (1816).svg",
    design: "Two Sicilies kingdom flag",
    era: "1816–1861"
  },
  {
    id: "venice",
    commonsFile: "Flag of Most Serene Republic of Venice.svg",
    design: "Lion of St Mark Venetian banner",
    era: "697–1797"
  },
  {
    id: "vn-dai-viet",
    commonsFile: "Long tinh flag.svg",
    design: "Dai Viet Long tinh (dragon) flag",
    era: "1428–1802"
  },
  {
    id: "vn-nguyen",
    commonsFile: "Long tinh flag.svg",
    design: "Nguyen dynasty Long tinh flag",
    era: "1802–1945"
  },
  {
    id: "vn-north",
    commonsFile: "Flag of North Vietnam (1955-1976).svg",
    design: "North Vietnam red flag with yellow star",
    era: "1945–1975"
  },
  {
    id: "wallachia",
    commonsFile: "Flag of Wallachia.svg",
    design: "Wallachian eagle banner",
    era: "1330–1859"
  },
  {
    id: "warsaw",
    commonsFile: "Flag of the Duchy of Warsaw.svg",
    design: "Duchy of Warsaw Polish colors",
    era: "1807–1815"
  },
  {
    id: "wassoulou",
    commonsFile: "Flag of the Wassoulou Empire.svg",
    design: "Wassoulou Empire banner",
    era: "1878–1898"
  },
  {
    id: "westphalia",
    commonsFile: "Flag of the Kingdom of Westphalia.svg",
    design: "Westphalia Napoleonic kingdom flag",
    era: "1807–1813"
  },
  {
    id: "wurttemberg",
    commonsFile: "Flagge Königreich Württemberg.svg",
    design: "Württemberg black-gold deer flag",
    era: "1806–1918"
  },
  {
    id: "yemen-imamate",
    commonsFile: "Flag of the Mutawakkilite Kingdom of Yemen.svg",
    design: "Yemen imamate red-white-black",
    era: "897–1962"
  },
  {
    id: "zanzibar",
    commonsFile: "Flag of Zanzibar.svg",
    design: "Zanzibar Sultanate red flag",
    era: "1856–1964"
  },
  {
    id: "kelantan",
    commonsFile: "Flag of Kelantan.svg",
    design: "Kelantan Sultanate red-white flag",
    era: "1700–1911"
  },
  {
    id: "negeri-sembilan",
    commonsFile: "Flag of Negeri Sembilan.svg",
    design: "Negeri Sembilan state flag",
    era: "1773–"
  }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function metadataField(extmetadata, key) {
	const v = extmetadata?.[key]?.value;
	if (!v) return undefined;
	return v.replace(/<[^>]+>/g, '').trim();
}

async function fetchBatchInfo(files) {
	/** @type {Map<string, object>} */
	const byFile = new Map();
	const CHUNK = 15;
	for (let i = 0; i < files.length; i += CHUNK) {
		const chunk = files.slice(i, i + CHUNK);
		const titles = chunk.map((f) => `File:${f}`).join('|');
		const params = new URLSearchParams({
			action: 'query',
			format: 'json',
			titles,
			prop: 'imageinfo',
			iiprop: 'url|thumburl|extmetadata',
			iiurlwidth: String(THUMB_WIDTH)
		});
		const url = `https://commons.wikimedia.org/w/api.php?${params}`;
		const res = await fetch(url, {
			headers: { 'User-Agent': 'HistoricalEarth/1.0 (educational atlas; contact: local)' }
		});
		if (!res.ok) throw new Error(`API batch ${res.status}`);
		const data = await res.json();
		for (const page of Object.values(data.query?.pages ?? {})) {
			if (page.missing !== undefined) continue;
			const title = (page.title ?? '').replace(/^File:/, '');
			if (page.imageinfo?.[0]) byFile.set(title, page.imageinfo[0]);
		}
		if (i + CHUNK < files.length) await sleep(1200);
	}
	return byFile;
}

async function downloadPng(url, dest) {
	const res = await fetch(url, {
		headers: { 'User-Agent': 'HistoricalEarth/1.0 (educational atlas)' }
	});
	if (!res.ok) throw new Error(`Download ${res.status}: ${url}`);
	const buf = Buffer.from(await res.arrayBuffer());
	writeFileSync(dest, buf);
	if (buf[0] !== 0x89 || buf[1] !== 0x50) {
		throw new Error(`Not a PNG: ${dest}`);
	}
}

/** @type {Record<string, object>} */
const manifest = existsSync(SOURCES_PATH)
	? JSON.parse(readFileSync(SOURCES_PATH, 'utf8'))
	: {};

mkdirSync(FLAGS_DIR, { recursive: true });

const pending = SOURCED_FLAGS.filter((entry) => {
	const outPath = join(FLAGS_DIR, `${entry.id}.png`);
	return !(existsSync(outPath) && manifest[entry.id]?.type === 'sourced');
});

if (pending.length > 0) {
	console.log(`Fetching metadata for ${pending.length} flags (batch)...`);
	await sleep(3000);
	const infoMap = await fetchBatchInfo(pending.map((e) => e.commonsFile));

	for (const entry of pending) {
		const outPath = join(FLAGS_DIR, `${entry.id}.png`);
		const info = infoMap.get(entry.commonsFile);
		if (!info?.thumburl) {
			console.error(`SKIP (no thumburl): ${entry.id} — ${entry.commonsFile}`);
			continue;
		}
		console.log(`Sourcing ${entry.id}...`);
		await sleep(800);
		await downloadPng(info.thumburl, outPath);
		const meta = info.extmetadata ?? {};
		const sourcePage = `https://commons.wikimedia.org/wiki/File:${entry.commonsFile.replace(/ /g, '_')}`;
		manifest[entry.id] = {
			id: entry.id,
			design: entry.design,
			era: entry.era,
			notes: entry.notes,
			source: 'wikimedia-commons',
			sourcePage,
			commonsFile: entry.commonsFile,
			directSource: info.url,
			thumbnailUrl: info.thumburl,
			license: metadataField(meta, 'LicenseShortName') ?? 'See Commons file page',
			author: metadataField(meta, 'Artist'),
			modifications: `Resized to ${THUMB_WIDTH}px width PNG thumbnail via Wikimedia thumb service`,
			accessDate: ACCESS_DATE,
			type: 'sourced'
		};
		console.log(`  -> ${outPath} (${manifest[entry.id].license})`);
	}
}

// Ensure manifest entries for already-downloaded sourced PNGs
for (const entry of SOURCED_FLAGS) {
	const outPath = join(FLAGS_DIR, `${entry.id}.png`);
	if (!existsSync(outPath)) continue;
	if (manifest[entry.id]?.type === 'sourced') continue;
	console.log(`Backfilling manifest for ${entry.id}...`);
	await sleep(500);
	const infoMap = await fetchBatchInfo([entry.commonsFile]);
	const info = infoMap.get(entry.commonsFile);
	if (!info) continue;
	const meta = info.extmetadata ?? {};
	manifest[entry.id] = {
		id: entry.id,
		design: entry.design,
		era: entry.era,
		source: 'wikimedia-commons',
		sourcePage: `https://commons.wikimedia.org/wiki/File:${entry.commonsFile.replace(/ /g, '_')}`,
		commonsFile: entry.commonsFile,
		directSource: info.url,
		thumbnailUrl: info.thumburl,
		license: metadataField(meta, 'LicenseShortName') ?? 'See Commons file page',
		author: metadataField(meta, 'Artist'),
		modifications: `Resized to ${THUMB_WIDTH}px width PNG thumbnail via Wikimedia thumb service`,
		accessDate: ACCESS_DATE,
		type: 'sourced'
	};
}

writeFileSync(SOURCES_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`\nWrote manifest: ${SOURCES_PATH} (${Object.keys(manifest).length} entries)`);
