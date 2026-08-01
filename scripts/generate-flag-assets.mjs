#!/usr/bin/env node
/**
 * Generates minimal SVG flag assets for historical regimes in static/flags/.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '../static/flags');

const flags = {
	su: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#CC0000"/><rect x="4" y="3" width="12" height="6" fill="#CC0000"/><circle cx="8" cy="6" r="2.2" fill="#FFD700"/><path d="M10.5 7.5 L9 9.5 L11.5 8.5 L8.5 8.5 L11 9.5 Z" fill="#FFD700"/></svg>`,
	'ru-empire': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="8" fill="#000"/><rect y="8" width="32" height="8" fill="#FFEB00"/><rect y="16" width="32" height="8" fill="#D52B1E"/></svg>`,
	'de-empire': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="8" fill="#000"/><rect y="8" width="32" height="8" fill="#FFF"/><rect y="16" width="32" height="8" fill="#DD0000"/></svg>`,
	'de-ww2': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="8" fill="#000"/><rect y="8" width="32" height="8" fill="#FFF"/><rect y="16" width="32" height="8" fill="#DD0000"/></svg>`,
	'de-west': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="8" fill="#000"/><rect y="8" width="32" height="8" fill="#DD0000"/><rect y="16" width="32" height="8" fill="#FFCE00"/></svg>`,
	'de-ddr': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="8" fill="#000"/><rect y="8" width="32" height="8" fill="#DD0000"/><rect y="16" width="32" height="8" fill="#FFCE00"/><circle cx="10" cy="12" r="3" fill="#FFEB00" stroke="#000" stroke-width="0.4"/></svg>`,
	'cn-roc': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#FE0000"/><rect width="16" height="12" fill="#000095"/><circle cx="5" cy="4" r="2" fill="#FFF"/><circle cx="8.5" cy="2.2" r="0.7" fill="#FFF"/><circle cx="9.5" cy="4.5" r="0.7" fill="#FFF"/><circle cx="8.5" cy="6.8" r="0.7" fill="#FFF"/><circle cx="6.5" cy="7.5" r="0.7" fill="#FFF"/></svg>`,
	yu: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="8" fill="#003893"/><rect y="8" width="32" height="8" fill="#FFF"/><rect y="16" width="32" height="8" fill="#DE2110"/><rect width="12" height="12" fill="#003893"/><circle cx="5" cy="5" r="2.5" fill="#DE2110" stroke="#FFEB00" stroke-width="0.5"/></svg>`,
	cs: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="12" fill="#FFF"/><rect y="12" width="32" height="12" fill="#D7141A"/><rect width="12" height="24" fill="#11457E"/></svg>`,
	csa: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#B22234"/><rect y="2.3" width="32" height="2.3" fill="#FFF"/><rect y="6.9" width="32" height="2.3" fill="#FFF"/><rect y="11.5" width="32" height="2.3" fill="#FFF"/><rect y="16.1" width="32" height="2.3" fill="#FFF"/><rect y="20.7" width="32" height="2.3" fill="#FFF"/><rect width="13" height="13" fill="#3C3B6E"/></svg>`,
	'at-empire': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="8" fill="#ED2939"/><rect y="8" width="32" height="8" fill="#FFF"/><rect y="16" width="32" height="8" fill="#ED2939"/></svg>`,
	'tr-ottoman': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#E30A17"/><circle cx="13" cy="12" r="5" fill="#FFF"/><circle cx="14.5" cy="12" r="4" fill="#E30A17"/><polygon points="20,12 22,11 21.2,13.2 22.8,14.5 20.5,14.5 20,16.5 19.5,14.5 17.2,14.5 18.8,13.2" fill="#FFF"/></svg>`,
	'it-fascist': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="11" height="24" fill="#009246"/><rect x="11" width="10" height="24" fill="#FFF"/><rect x="21" width="11" height="24" fill="#CE2B37"/></svg>`,
	'it-kingdom': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="11" height="24" fill="#009246"/><rect x="11" width="10" height="24" fill="#FFF"/><rect x="21" width="11" height="24" fill="#CE2B37"/></svg>`,
	'es-franco': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="6" fill="#AA151B"/><rect y="6" width="32" height="12" fill="#F1BF00"/><rect y="18" width="32" height="6" fill="#AA151B"/></svg>`,
	'es-republic': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="6" fill="#AA151B"/><rect y="6" width="32" height="12" fill="#F1BF00"/><rect y="18" width="32" height="6" fill="#AA151B"/><rect width="10" height="12" fill="#4B0082"/></svg>`,
	'pt-kingdom': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="13" height="24" fill="#006600"/><rect x="13" width="19" height="24" fill="#FF0000"/><circle cx="13" cy="12" r="4" fill="#FFEB00" stroke="#000" stroke-width="0.3"/></svg>`,
	'pl-ppr': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="12" fill="#FFF"/><rect y="12" width="32" height="12" fill="#DC143C"/></svg>`,
	'za-apartheid': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="18" fill="#001489"/><rect y="18" width="32" height="3" fill="#007749"/><rect y="21" width="32" height="3" fill="#000"/><rect width="10" height="12" fill="#E03C31"/><rect width="10" height="6" fill="#FFF"/><rect y="6" width="10" height="3" fill="#007A4D"/><rect y="9" width="10" height="3" fill="#000"/></svg>`,
	'in-mughal': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#006A4E"/><rect width="10" height="24" fill="#FF9933"/><circle cx="16" cy="12" r="4" fill="#FFF" stroke="#8B0000" stroke-width="0.5"/></svg>`,
	'ir-safavid': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#008000"/><rect width="32" height="8" fill="#FFF"/><rect y="16" width="32" height="8" fill="#C8102E"/></svg>`,
	'kr-joseon': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#FFF"/><circle cx="16" cy="12" r="5" fill="#C60C30"/><path d="M16 7 A5 5 0 0 1 16 17 A2.5 2.5 0 0 0 16 7" fill="#003478"/></svg>`,
	'th-kingdom': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="6" fill="#A51931"/><rect y="6" width="32" height="12" fill="#FFF"/><rect y="18" width="32" height="6" fill="#2D2A4A"/></svg>`,
	'jp-mon': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#FFF"/><circle cx="16" cy="12" r="6" fill="#BC002D"/></svg>`,
	'cn-qing': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#FFDE00"/><rect width="14" height="24" fill="#DE2910"/><circle cx="7" cy="6" r="2" fill="#FFDE00"/></svg>`,
	'fr-kingdom': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#FFF"/><rect x="1" y="1" width="30" height="22" fill="none" stroke="#002395" stroke-width="0.5"/><circle cx="16" cy="12" r="3" fill="#F1BF00"/><path d="M16 9.5 L16.8 11.5 L18.8 11.5 L17.2 12.8 L17.8 14.8 L16 13.5 L14.2 14.8 L14.8 12.8 L13.2 11.5 L15.2 11.5 Z" fill="#002395"/></svg>`,
	'br-empire': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><rect width="32" height="24" fill="#009B3A"/><polygon points="16,4 18.5,11 26,11 20,15.5 22.5,22.5 16,18 9.5,22.5 12,15.5 6,11 13.5,11" fill="#FFDF00"/><circle cx="16" cy="13" r="4" fill="#002776"/></svg>`
};

mkdirSync(OUT, { recursive: true });
for (const [id, svg] of Object.entries(flags)) {
	writeFileSync(join(OUT, `${id}.svg`), svg.trim() + '\n', 'utf8');
}
console.log(`Wrote ${Object.keys(flags).length} flag SVGs to ${OUT}`);
