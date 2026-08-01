import { inferColonialCountryCode } from './colonial-codes.js';
import { shouldDenyModernIsoCode } from './historical-polity-denylist.js';

/**
 * Resolve an explicit ISO-like country code from a polity name.
 * Only returns codes from curated name maps or colonial territory patterns —
 * no generic name heuristics that cause anachronistic ISO assignments.
 */
export function resolveExplicitCountryCode(
	name: string,
	nameCountryCode: Record<string, string>
): string | undefined {
	if (nameCountryCode[name]) return nameCountryCode[name];
	if (shouldDenyModernIsoCode(name)) return undefined;
	return inferColonialCountryCode(name);
}
