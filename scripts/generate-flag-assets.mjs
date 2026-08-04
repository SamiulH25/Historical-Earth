#!/usr/bin/env node
/**
 * Convert legacy hand-drawn SVG flag assets to PNG for MapLibre.
 * Sourced authentic PNGs (listed in sources.json with type "sourced") are NEVER overwritten.
 */
import { mkdirSync, readdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FLAGS_DIR = join(__dirname, '../static/flags');
const SOURCES_PATH = join(FLAGS_DIR, 'sources.json');
const WIDTH = 320;
const ACCESS_DATE = '2026-08-01';

/** Stage-2 hand-drawn flags with documented historical designs. */
const HAND_DRAWN_META = {
	baden: { design: 'Yellow field with red-yellow diagonal stripe (Grand Duchy of Baden)', era: '1806–1918', reference: 'Grand Duchy of Baden state flag' },
	bamana: { design: 'Green field with white crescent and star (Bamana/Segou)', era: '1712–1861', reference: 'Bamana Empire Islamic banner tradition' },
	berg: { design: 'Green-white-green horizontal tricolor (Grand Duchy of Berg)', era: '1806–1813', reference: 'Napoleonic Grand Duchy of Berg' },
	bima: { design: 'Yellow field with red band (Sultanate of Bima)', era: '1620–1951', reference: 'Bima Sultanate heraldic colors' },
	bornu: { design: 'Green field with white crescent and star (Bornu Empire)', era: '1380–1893', reference: 'Kanem-Bornu Sultanate banner' },
	'california-bear': { design: 'White field, red star, grizzly bear, red stripe (Bear Flag Revolt)', era: '1846', reference: 'California Republic Bear Flag' },
	carnatic: { design: 'Yellow field with green border and crescent (Carnatic Sultanate)', era: '1690–1801', reference: 'Nawab of Carnatic banner' },
	'caucasus-imamate': { design: 'Green field with white crescent and three stars (Caucasian Imamate)', era: '1828–1859', reference: 'Caucasian Imamate flag' },
	'confederation-rhine': { design: 'Green field with white heraldic eagle (Confederation of the Rhine)', era: '1806–1813', reference: 'Rhenish Confederation Napoleonic banner' },
	damagaram: { design: 'Green field with yellow crescent (Sultanate of Damagaram)', era: '1731–1899', reference: 'Damagaram Sultanate colors' },
	funj: { design: 'Blue field with yellow crescent and star (Funj Sultanate)', era: '1504–1821', reference: 'Sennar/Funj Sultanate banner' },
	'futa-jalon': { design: 'Green field with white crescent and star (Imamate of Futa Jalon)', era: '1725–1896', reference: 'Futa Jalon theocratic banner' },
	'futa-toro': { design: 'Green field with white crescent (Imamate of Futa Toro)', era: '1776–1890', reference: 'Futa Toro Islamic banner' },
	hobyo: { design: 'Red field with white crescent and star (Sultanate of Hobyo)', era: '1878–1925', reference: 'Hobyo Sultanate banner' },
	imereti: { design: 'White-red-white horizontal tricolor (Kingdom of Imereti)', era: '1450–1810', reference: 'Georgian Imereti kingdom colors' },
	'in-british': { design: 'British Indian ensign: Union Jack canton on red-yellow striped field', era: '1858–1947', reference: 'Star of India / British Raj ensign tradition' },
	'jabal-shammar': { design: 'Green field with white crescent and sword (Emirate of Jabal Shammar)', era: '1836–1921', reference: "Ha'il Emirate banner" },
	kandy: { design: 'Yellow field with red border and lion (Kingdom of Kandy)', era: '1469–1815', reference: 'Sri Lankan Kandyan royal banner' },
	kazembe: { design: 'Red field with white crossed spears (Kazembe kingdom)', era: '1740–1890', reference: 'Kazembe Lunda kingdom banner' },
	khmer: { design: 'Red field with white Angkor temple silhouette (Khmer Empire)', era: '802–1431', reference: 'Historical Khmer royal colors' },
	kong: { design: 'White field with black diagonal cross (Kong Empire)', era: '1710–1898', reference: 'Kong Empire banner' },
	kuba: { design: 'Red field with yellow geometric Kuba textile pattern', era: '1625–1900', reference: 'Kuba Kingdom raffia cloth motifs' },
	kutai: { design: 'Yellow field with green band (Kutai Kartanegara)', era: '1300–1960', reference: 'Kutai Sultanate colors' },
	'luang-prabang': { design: 'Red field with white elephant (Kingdom of Luang Prabang)', era: '1707–1949', reference: 'Laotian royal elephant emblem' },
	luba: { design: 'Red field with white saltire cross (Luba Empire)', era: '1585–1889', reference: 'Luba kingdom heraldic cross' },
	lunda: { design: 'White field with red cross (Lunda Empire)', era: '1665–1884', reference: 'Lunda kingdom cross banner' },
	majerteen: { design: 'Red field with white crescent (Majeerteen Sultanate)', era: '1800–1927', reference: 'Somali Majeerteen banner' },
	mecklenburg: { design: 'Blue-yellow-red horizontal tricolor (Mecklenburg)', era: '1352–1918', reference: 'Mecklenburg state colors' },
	oman: { design: 'White-red-green horizontal tricolor with red canton (Muscat and Oman)', era: '1744–1970', reference: 'Historical Omani flag pre-1970' },
	oyo: { design: 'White field with brown double axe emblem (Oyo Empire)', era: '1300–1836', reference: 'Yoruba Oyo royal regalia' },
	palembang: { design: 'Yellow field with green crescent (Palembang Sultanate)', era: '1659–1823', reference: 'Palembang Sultanate colors' },
	'romania-1859': { design: 'Blue-yellow-red horizontal tricolor (United Principalities)', era: '1859–1866', reference: 'Romanian United Principalities flag' },
	sambas: { design: 'Yellow field with green stripe (Sambas Sultanate)', era: '1590–1950', reference: 'Sambas Sultanate banner' },
	'se-union': { design: 'Swedish flag with Norwegian cross offset (union mark 1844–1905)', era: '1814–1905', reference: 'Sweden-Norway union mark' },
	segou: { design: 'Green field with white crescent (Bamana Segou)', era: '1710–1861', reference: 'Segou Bamana Empire' },
	talpur: { design: 'Green field with white crescent (Talpur dynasty Sindh)', era: '1783–1843', reference: 'Talpur Amirs of Sindh' },
	vientiane: { design: 'Red field with white elephant (Kingdom of Vientiane)', era: '1707–1828', reference: 'Laotian Vientiane royal emblem' },
	vijayanagara: { design: 'Red-yellow horizontal bicolor with temple emblem', era: '1336–1646', reference: 'Vijayanagara Empire royal colors' },
	wadai: { design: 'Red field with green crescent and star (Wadai Empire)', era: '1635–1912', reference: 'Wadai Sultanate banner' },
	wurzburg: { design: 'White-red horizontal bicolor (Grand Duchy of Würzburg)', era: '1806–1814', reference: 'Napoleonic Würzburg state colors' },
	'yemen-qasimid': { design: 'Red field with white weapons emblem (Qasimid State)', era: '1597–1872', reference: 'Qasimid imamate of Yemen' },
	nassau: { design: 'Blue-yellow horizontal bicolor (Duchy of Nassau)', era: '1806–1866', reference: 'Duchy of Nassau state colors' },
	'natalia-republic': { design: 'Orange-white-blue horizontal with green vertical hoist stripe (Vierkleur)', era: '1839–1843', reference: 'Boer Natalia Republic vierkleur flag' }
};

function sourcedIds() {
	if (!existsSync(SOURCES_PATH)) return new Set();
	const manifest = JSON.parse(readFileSync(SOURCES_PATH, 'utf8'));
	return new Set(
		Object.entries(manifest)
			.filter(([, v]) => v.type === 'sourced')
			.map(([id]) => id)
	);
}

function convertSvgToPng(svgPath, pngPath) {
	execFileSync(
		'rsvg-convert',
		['-w', String(WIDTH), '-f', 'png', '-o', pngPath, svgPath],
		{ stdio: 'pipe' }
	);
	const buf = readFileSync(pngPath);
	if (buf[0] !== 0x89 || buf[1] !== 0x50) {
		throw new Error(`Conversion did not produce PNG: ${pngPath}`);
	}
}

function loadManifest() {
	if (!existsSync(SOURCES_PATH)) return {};
	return JSON.parse(readFileSync(SOURCES_PATH, 'utf8'));
}

mkdirSync(FLAGS_DIR, { recursive: true });
const protected_ = sourcedIds();
const manifest = loadManifest();

const svgs = readdirSync(FLAGS_DIR).filter((f) => f.endsWith('.svg'));
let converted = 0;
let skipped = 0;

for (const file of svgs) {
	const id = file.replace(/\.svg$/, '');
	const svgPath = join(FLAGS_DIR, file);
	const pngPath = join(FLAGS_DIR, `${id}.png`);

	if (protected_.has(id)) {
		console.log(`SKIP (sourced): ${id}.png`);
		skipped++;
		continue;
	}

	const doneTypes = new Set(['legacy-converted', 'hand-drawn']);
	if (existsSync(pngPath) && doneTypes.has(manifest[id]?.type)) {
		console.log(`SKIP (exists): ${id}.png`);
		skipped++;
		continue;
	}

	console.log(`CONVERT: ${file} -> ${id}.png`);
	convertSvgToPng(svgPath, pngPath);
	const handDrawn = HAND_DRAWN_META[id];
	if (handDrawn) {
		manifest[id] = {
			id,
			design: handDrawn.design,
			era: handDrawn.era,
			source: 'hand-drawn',
			sourcePage: `static/flags/${file}`,
			reference: handDrawn.reference,
			modifications: `Hand-drawn SVG converted via rsvg-convert at ${WIDTH}px width`,
			accessDate: ACCESS_DATE,
			type: 'hand-drawn'
		};
	} else {
		manifest[id] = {
			id,
			design: 'Legacy hand-drawn SVG converted to PNG',
			era: 'See flag-eras.ts',
			source: 'legacy-svg',
			sourcePage: `static/flags/${file}`,
			modifications: `Converted from local SVG via rsvg-convert at ${WIDTH}px width`,
			accessDate: ACCESS_DATE,
			type: 'legacy-converted'
		};
	}
	converted++;
}

writeFileSync(SOURCES_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(
	`\nDone: ${converted} converted, ${skipped} skipped, ${protected_.size} sourced protected`
);
