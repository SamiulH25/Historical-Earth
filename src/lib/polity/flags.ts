/**
 * Flag identifiers for MapLibre sprites and static assets.
 * ISO-like codes use flagcdn; custom polities use /flags/{id}.png.
 */
import {
	CUSTOM_FLAG_IDS,
	flagIdForCountryCodeAndYear
} from './flag-eras.js';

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

export function flagIdForCountryCode(
	countryCode: string | undefined,
	year?: number
): FlagId | undefined {
	return flagIdForCountryCodeAndYear(countryCode, year);
}

/** flagcdn.com path segment (32×24). */
export function flagCdnUrl(flagId: string): string {
	return `https://flagcdn.com/32x24/${flagId}.png`;
}

export function flagAssetPath(flagId: string): string {
	return `/flags/${flagId}.svg`;
}

export function isCustomFlagAsset(flagId: string): boolean {
	return CUSTOM_FLAG_IDS.has(flagId);
}

export function resolveFlagUrl(flagId: string): string {
	return isCustomFlagAsset(flagId) ? flagAssetPath(flagId) : flagCdnUrl(flagId);
}

/** Larger flag for RichCard hero and detail views. */
export function resolveFlagHeroUrl(flagId: string): string {
	if (isCustomFlagAsset(flagId)) return flagAssetPath(flagId);
	return `https://flagcdn.com/w320/${flagId}.png`;
}

export function flagHeroUrlForCountryCode(
	countryCode: string | undefined,
	year?: number
): string | undefined {
	const flagId = flagIdForCountryCode(countryCode, year);
	return flagId ? resolveFlagHeroUrl(flagId) : undefined;
}
