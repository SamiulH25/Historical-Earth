/** Normalize polity names for flag rule lookup (dataset + display aliases). */
export function normalizePolityName(name: string): string {
	return name
		.replace(/[đĐ]/g, 'd')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[''`]/g, "'")
		.replace(/[\u2013\u2014–—]/g, '-')
		.replace(/\s+/g, ' ')
		.trim();
}

/** Rank/title prefixes stripped when matching name rules (longest first). */
const RANK_PREFIXES = [
	'united kingdom of',
	'grand duchy of',
	'kingdom of',
	'sultanate of',
	'sultinate of',
	'principality of',
	'emirate of',
	'khanate of',
	'republic of',
	'empire of',
	'duchy of',
	'electorate of'
] as const;

/** Irregular name aliases → normalized rule key (after normalizePolityName). */
export const POLITY_NAME_ALIASES: Record<string, string> = {
	segu: 'segou',
	zanzibar: 'sultinate of zanzibar',
	'majeerteen sultanate': 'majerteen sultanate',
	'sweden-norway': 'sweden-norway',
	'sweden–norway': 'sweden-norway',
	'habsburg monarchy': 'austrian empire',
	'confederation of the rhine': 'confederation of the rhine',
	'sovereign principality of the united netherlands': 'sovereign principality of the united netherlands'
};

export function stripParenthetical(normalized: string): string {
	return normalized.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

export function stripRankPrefix(normalized: string): string | undefined {
	for (const prefix of RANK_PREFIXES) {
		if (normalized.startsWith(`${prefix} `)) {
			return normalized.slice(prefix.length + 1).trim();
		}
	}
	return undefined;
}

/** All normalized keys to try when resolving a polity name against NAME_FLAG_ERA_RULES. */
export function polityNameLookupKeys(name: string): string[] {
	const normalized = normalizePolityName(name);
	const keys = new Set<string>();

	const add = (key: string | undefined) => {
		if (key) keys.add(key);
	};

	add(normalized);
	add(POLITY_NAME_ALIASES[normalized]);
	add(stripParenthetical(normalized));
	add(stripRankPrefix(normalized));
	add(stripRankPrefix(stripParenthetical(normalized)));

	const aliasTarget = POLITY_NAME_ALIASES[normalized];
	if (aliasTarget) {
		add(stripRankPrefix(aliasTarget));
		add(stripParenthetical(aliasTarget));
	}

	return [...keys];
}
