import type { GranularityRule, MapEntity } from '../../src/lib/types/data.js';

/**
 * Derive timeline granularity rules from war entities that carry theater metadata.
 * Gated by `card.war?.theater` so non-theater conflict catalogs (e.g. WarAtlas)
 * don't flood the era navigator with thousands of entries.
 */
export function deriveWarGranularityRules(wars: MapEntity[]): GranularityRule[] {
	const rules: GranularityRule[] = [];

	for (const war of wars) {
		const warMeta = war.card.war;
		if (!warMeta?.theater) continue;
		if (!war.validFrom || !war.validTo) continue;
		if (war.validFrom > war.validTo) continue;

		rules.push({
			regionId: `war:${war.id}`,
			from: war.validFrom,
			to: war.validTo,
			stepDays: warMeta.stepDays,
			reason: war.name
		});
	}

	return rules;
}
