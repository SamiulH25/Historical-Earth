/**
 * Polities that must not receive a modern ISO code — doing so forces republic flags,
 * wrong leaders, and anachronistic government types (e.g. Wadai → CF).
 */
export const HISTORICAL_POLITY_NO_ISO = new Set([
	// West Africa
	'Wadai',
	'Wadai Empire',
	'Lunda',
	'Darfur',
	'Hausa States',
	'Mossi States',
	'Songhai',
	'Songhai Empire',
	'Akan',
	'Asante',
	'Asante Empire',
	'Fante',
	'Senegal',
	'Senegal (FR)',
	'Kingdom of Benin',
	'Oyo',
	'Oyo Empire',
	'Bornu-Kanem',
	'Kanem-Bornu',
	'Sokoto Caliphate',
	'Fulani Empire',
	'Borgu States',
	'Mali Empire',
	'Segu',
	'Kaarta',
	'Dendi Kingdom',
	'Wassoulou Empire',
	'First Samori Empire',
	'Second Samori Empire',
	'Futa Jalon',
	'Futa Toro',
	'Tekrur',
	'Ato trading confederacy',
	// Central / Southern Africa
	'Mwenemutapa',
	'Rozwi',
	'Kong Empire',
	'Kuba',
	'Luba',
	'Bagirmi',
	'Zulu Kingdom',
	'Zululand',
	'Nguni',
	'Ndebele',
	'Kong',
	// Global / other
	'Islamic city-states',
	'Patagonian shellfish and marine mammal hunters',
	'Burmese kingdoms',
	'Aceh',
	'Hadramaut',
	'Malaysian Islamic states',
	'Madagascar',
	'Expansionist Kingdom of Merina',
	'Portuguese Ceylon',
	'Tibet',
	'Hispaniola (Spain)',
	'Belize',
	'Essequibo',
	'Mahra'
]);

/** Empires that keep ISO coding despite premodern name pattern (era flags/metadata apply). */
const EMPIRE_ISO_ALLOWLIST = new Set([
	'Mughal Empire',
	'Safavid Empire',
	'Ottoman Empire',
	'Ethiopian Empire',
	'Tsardom of Muscovy',
	'Russian Empire',
	'Qing Empire',
	'Manchu Empire'
]);

const PREMODERN_NAME_PATTERN =
	/\b(empire|kingdom|states|sultanate|caliphate|confederacy|confederation)\b/i;

export function shouldDenyModernIsoCode(polityName: string): boolean {
	const name = polityName.trim();
	if (HISTORICAL_POLITY_NO_ISO.has(name)) return true;
	if (EMPIRE_ISO_ALLOWLIST.has(name)) return false;
	if (PREMODERN_NAME_PATTERN.test(name)) return true;
	return false;
}
