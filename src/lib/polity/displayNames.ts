/** Cliopatria regime labels → concise map/card display names. */
const CLIOPATRIA_DISPLAY_NAMES: Record<string, string> = {
	'Communist Cuba': 'Cuba',
	'United States of America': 'United States',
	'United States (Union)': 'United States (Union)',
	'Confederate States of America': 'Confederate States',
	'Centralist Mexico': 'Mexico',
	'Federated Republic of Mexico': 'Mexico',
	'Republic of Mexico': 'Mexico',
	'Republic of Texas': 'Republic of Texas',
	'British North America': 'British North America',
	'Vice-Royalty of New Spain': 'New Spain',
	'Vice Royalty of New Spain': 'New Spain',
	'Republic of Colombia': 'Colombia',
	'Republic of Costa Rica': 'Costa Rica',
	'Republic of El Salvador': 'El Salvador',
	'Republic of Haiti': 'Haiti',
	'Republic of Nicaragua': 'Nicaragua',
	'Republic of Panama': 'Panama',
	'Republic of Trinidad and Tobago': 'Trinidad and Tobago',
	'Commonwealth of The Bahamas': 'Bahamas',
	'Commonwealth of Dominica': 'Dominica',
	'Saint Vincent': 'Saint Vincent and the Grenadines',
	'Saint Kitts': 'Saint Kitts and Nevis',
	'Kongldom of Hawaii': 'United States'
};

export function formatPolityDisplayName(name: string): string {
	return CLIOPATRIA_DISPLAY_NAMES[name] ?? name;
}
