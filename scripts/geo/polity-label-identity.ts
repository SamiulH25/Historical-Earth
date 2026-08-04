/** ISO codes that may show multiple contemporaneous polities sharing one label anchor. */
export const CODES_WITH_DISTINCT_POLITIES = new Set([
	'CA',
	'CN',
	'DE',
	'GB',
	'IN',
	'IT',
	'MX',
	'US'
]);

/**
 * Polity names that should use the shared country-level label anchor for a code.
 * All other explicitly curated names under these codes use geometry centroids.
 */
export const UMBRELLA_POLITY_NAMES: Record<string, ReadonlySet<string>> = {
	IN: new Set([
		'IN',
		'India',
		'Mughal Empire',
		'Vijayanagara Empire',
		'Vijayanagara',
		'Maratha Empire',
		'Maratha',
		'Sikh Empire',
		'Sikh Confederacy',
		'Sikhs',
		'British Raj',
		'British India',
		'Indian Empire',
		'Dominion of India',
		'Union of India',
		'Republic of India'
	]),
	CN: new Set([
		'CN',
		'China',
		"People's Republic of China",
		'PRC',
		'Qing Empire',
		'Qing Dynasty',
		'Qing China',
		'Manchu Empire',
		'Ming Dynasty',
		'Ming Chinese Empire',
		'Ming China',
		'Yuan Dynasty',
		'Great Yuan',
		'Han Dynasty',
		'Republic of China',
		'Empire of China',
		'Communist Party of China'
	]),
	DE: new Set([
		'DE',
		'Germany',
		'German Empire',
		'Weimar Republic',
		'Third Reich',
		'Nazi Germany',
		'West Germany',
		'Federal Republic of Germany',
		'Holy Roman Empire',
		'North German Confederation',
		'German Confederation',
		'Germany (France)',
		'Germany (Soviet)',
		'Germany (UK)',
		'Germany (USA)',
		'Saar Protectorate'
	]),
	GB: new Set([
		'GB',
		'UK',
		'Britain',
		'Great Britain',
		'United Kingdom',
		'United Kingdom of Great Britain and Ireland',
		'Kingdom of Great Britain',
		'Kingdom of England',
		'(Kingdom of England)',
		'England and Ireland',
		'UK+Ireland',
		'Commonwealth of England',
		'Norman England',
		'Anglo-Saxon England',
		'(Anglo-Saxon England)',
		'British Protectorate',
		'Northern Ireland',
		'Denmark-England',
		'England',
		'Wales',
		'Principality of Wales'
	]),
	IT: new Set(['IT', 'Italy', 'Kingdom of Italy', 'Kingfom of Italy', 'Italian Republic']),
	US: new Set([
		'US',
		'United States',
		'United States of America',
		'United States (Union)'
	]),
	CA: new Set([
		'CA',
		'Canada',
		'British North America',
		'British American colonies',
		"Rupert's Land"
	]),
	MX: new Set([
		'MX',
		'Mexico',
		'New Spain',
		'Vice-Royalty of New Spain',
		'Vice Royalty of New Spain',
		'Centralist Mexico',
		'Federated Republic of Mexico',
		'First Mexican Empire'
	])
};

export function slugPolityId(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/** Whether a curated polity should use the shared country-level label anchor. */
export function shouldUseCountryLabelAnchor(
	rawName: string,
	countryCode: string | undefined
): boolean {
	if (!countryCode) return false;
	const code = countryCode.toUpperCase();
	if (!CODES_WITH_DISTINCT_POLITIES.has(code)) return true;
	if (rawName.toUpperCase() === code) return true;
	return UMBRELLA_POLITY_NAMES[code]?.has(rawName) ?? false;
}

const PICK_ID_PREFIX = 'polity:';

/** Stable pick id for curated polities; umbrella nations keep legacy ids. */
export function resolveCuratedPickId(
	countryCode: string | undefined,
	rawName: string,
	prefix = PICK_ID_PREFIX
): string {
	if (!countryCode) return `${prefix}hb:${slugPolityId(rawName)}`;
	if (shouldUseCountryLabelAnchor(rawName, countryCode)) {
		return `${prefix}${countryCode}`;
	}
	return `${prefix}${countryCode}:${slugPolityId(rawName)}`;
}
