/**
 * Flag identifiers for MapLibre sprites and static assets.
 * ISO-like codes use flagcdn; custom polities use /flags/{id}.png.
 */
export const FLAG_IDS = {
	US: 'us',
	CA: 'ca',
	MX: 'mx',
	CU: 'cu',
	GL: 'gl',
	CSA: 'csa',
	TX: 'tx'
} as const;

export type FlagId = string;

export function flagIdForCountryCode(countryCode: string | undefined): FlagId | undefined {
	if (!countryCode) return undefined;
	const code = countryCode.trim().toUpperCase();
	if (code === 'CSA') return FLAG_IDS.CSA;
	if (code === 'TX') return FLAG_IDS.TX;
	if (code.length === 2 && code !== '-99') return code.toLowerCase();
	return undefined;
}

/** flagcdn.com path segment (32×24). */
export function flagCdnUrl(flagId: string): string {
	return `https://flagcdn.com/32x24/${flagId}.png`;
}

export function flagAssetPath(flagId: string): string {
	return `/flags/${flagId}.png`;
}

export function isCustomFlagAsset(flagId: string): boolean {
	return flagId === FLAG_IDS.CSA;
}

export function resolveFlagUrl(flagId: string): string {
	return isCustomFlagAsset(flagId) ? flagAssetPath(flagId) : flagCdnUrl(flagId);
}

/** Larger flag for RichCard hero and detail views. */
export function resolveFlagHeroUrl(flagId: string): string {
	if (isCustomFlagAsset(flagId)) return flagAssetPath(flagId);
	return `https://flagcdn.com/w320/${flagId}.png`;
}

export function flagHeroUrlForCountryCode(countryCode: string | undefined): string | undefined {
	const flagId = flagIdForCountryCode(countryCode);
	return flagId ? resolveFlagHeroUrl(flagId) : undefined;
}
