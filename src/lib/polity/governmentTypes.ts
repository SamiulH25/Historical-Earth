/** Form of government — mirrors scripts/geo/government-types.ts for runtime display. */
export type GovernmentType =
	| 'federal_republic'
	| 'republic'
	| 'constitutional_monarchy'
	| 'monarchy'
	| 'federation'
	| 'commune';

export type PolityType =
	| 'nation'
	| 'empire'
	| 'kingdom'
	| 'duchy'
	| 'colony'
	| 'territory'
	| 'dependency'
	| 'constituent_country'
	| 'overseas_collectivity'
	| 'overseas_region'
	| 'confederacy';

export const GOVERNMENT_TYPE_LABELS: Record<GovernmentType, string> = {
	federal_republic: 'Federal Republic',
	republic: 'Republic',
	constitutional_monarchy: 'Constitutional Monarchy',
	monarchy: 'Monarchy',
	federation: 'Federation',
	commune: 'Commune'
};

export const POLITY_TYPE_LABELS: Record<PolityType, string> = {
	nation: 'Nation',
	empire: 'Empire',
	kingdom: 'Kingdom',
	duchy: 'Duchy',
	colony: 'Colony',
	territory: 'Territory',
	dependency: 'Dependency',
	constituent_country: 'Constituent Country',
	overseas_collectivity: 'Overseas Collectivity',
	overseas_region: 'Overseas Region',
	confederacy: 'Confederacy'
};

export function formatGovernmentType(value: string | undefined): string {
	if (!value) return 'Unknown';
	return GOVERNMENT_TYPE_LABELS[value as GovernmentType] ?? value.replace(/_/g, ' ');
}

export function formatPolityType(value: string | undefined): string {
	if (!value) return 'Polity';
	return POLITY_TYPE_LABELS[value as PolityType] ?? value.replace(/_/g, ' ');
}

/** Government label plus optional leader for map labels and RichCard subtext. */
export function formatPolitySubtext(
	governmentType: string | undefined,
	leaderTitle?: string,
	leaderName?: string
): string {
	const govLabel = formatGovernmentType(governmentType);
	if (leaderName) {
		const title = leaderTitle?.trim() || 'Leader';
		return `${govLabel} · ${title} ${leaderName}`;
	}
	return govLabel;
}
