/**
 * Flag identifiers for MapLibre sprites and static assets.
 * ISO-like codes use flagcdn; custom polities use /flags/{id}.png.
 */
import {
	CUSTOM_FLAG_IDS,
	flagIdForCountryCodeAndYear,
	resolveFlagId,
	type FlagResolveInput
} from './flag-eras.js';

export { CUSTOM_FLAG_IDS, resolveFlagId, type FlagResolveInput };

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
	year?: number,
	name?: string
): FlagId | undefined {
	return flagIdForCountryCodeAndYear(countryCode, year, name);
}

export function flagIdForPolity(input: FlagResolveInput): FlagId | undefined {
	return resolveFlagId(input);
}

/** flagcdn.com path segment (32×24). */
export function flagCdnUrl(flagId: string): string {
	return `https://flagcdn.com/32x24/${flagId}.png`;
}

export function flagAssetPath(flagId: string): string {
	return `/flags/${flagId}.png`;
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
	year?: number,
	name?: string
): string | undefined {
	const flagId = flagIdForCountryCode(countryCode, year, name);
	return flagId ? resolveFlagHeroUrl(flagId) : undefined;
}

export function flagHeroUrlForPolity(input: FlagResolveInput): string | undefined {
	const flagId = resolveFlagId(input);
	return flagId ? resolveFlagHeroUrl(flagId) : undefined;
}
