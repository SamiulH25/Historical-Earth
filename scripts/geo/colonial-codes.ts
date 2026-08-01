/**
 * Map colonial / overseas basemap polity names to ISO codes.
 * Prevents "Martinique (France)" from stealing the FR code from metropolitan France.
 */

const TERRITORY_CODE_BY_FRAGMENT: [RegExp, string][] = [
	[/martinique/i, 'MQ'],
	[/cuba \(spain\)/i, 'ES'],
	[/hispaniola \(spain\)/i, 'ES'],
	[/florida \(spain\)/i, 'ES'],
	[/guadeloupe/i, 'GP'],
	[/réunion|reunion/i, 'RE'],
	[/french guiana|guiana \(france\)/i, 'GF'],
	[/new caledonia/i, 'NC'],
	[/french polynesia/i, 'PF'],
	[/mayotte/i, 'YT'],
	[/saint[- ]pierre|st\.? pierre/i, 'PM'],
	[/wallis|futuna/i, 'WF'],
	[/french somaliland|djibouti/i, 'DJ'],
	[/syria \(france\)|french syria|mandate.*syria/i, 'SY'],
	[/lebanon \(france\)|french lebanon/i, 'LB'],
	[/morocco \(france\)|french morocco/i, 'MA'],
	[/tunisia \(france\)|french tunisia/i, 'TN'],
	[/algeria \(france\)|french algeria/i, 'DZ'],
	[/indo-?china|cochinchina|tonkin|annam/i, 'VN'],
	[/congo \(france\)|french congo|middle congo/i, 'CG'],
	[/gabon \(france\)|french gabon/i, 'GA'],
	[/madagascar \(france\)|french madagascar/i, 'MG'],
	[/india \(britain\)|british india/i, 'IN'],
	[/burma \(britain\)|british burma/i, 'MM'],
	[/gold coast/i, 'GH'],
	[/nigeria \(britain\)|british nigeria/i, 'NG'],
	[/kenya \(britain\)|british kenya/i, 'KE'],
	[/rhodesia/i, 'ZW'],
	[/hong kong/i, 'HK'],
	[/macao|macau/i, 'MO']
];

/** True when the name is a colony/territory, not a metropolitan sovereign state. */
export function isColonialQualifierName(name: string): boolean {
	return /\((france|britain|british|spain|portugal|netherlands|belgium|germany|italy)\)/i.test(
		name
	);
}

export function inferColonialCountryCode(name: string): string | undefined {
	for (const [pattern, code] of TERRITORY_CODE_BY_FRAGMENT) {
		if (pattern.test(name)) return code;
	}
	return undefined;
}
