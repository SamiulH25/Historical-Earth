/** WW2 European polity side classification for mapimport clipping. */

const AXIS_CODES = new Set([
	'DE',
	'VFR',
	'RSI',
	'HR',
	'SK',
	'CZ',
	'HU',
	'RO',
	'BG',
	'FI',
	'GOF',
	'GOP'
]);

const NEUTRAL_CODES = new Set(['ES', 'PT', 'CH', 'SE', 'IE', 'IS']);

const LIBERATED_WESTERN_CODES = new Set(['FR', 'BE', 'NL', 'LU', 'DK', 'NO']);

export type PolitySide = 'axis' | 'allies' | 'neutral';

/** Classify a country code's belligerent side on a given ISO date. */
export function classifyWw2PolitySide(code: string, date: string): PolitySide | null {
	const upper = code.toUpperCase();
	if (!upper) return null;
	if (NEUTRAL_CODES.has(upper)) return 'neutral';

	if (date >= '1944-08-01' && LIBERATED_WESTERN_CODES.has(upper)) return 'allies';
	if (date >= '1943-09-08' && upper === 'ITK') return 'allies';
	if (date >= '1943-09-08' && upper === 'RSI') return 'axis';

	if (AXIS_CODES.has(upper)) return 'axis';
	if (upper === 'GB' || upper === 'RU' || upper === 'SOP') return 'allies';
	if (upper === 'IT' && date < '1943-09-08') return 'axis';
	if (upper === 'ITK') return 'allies';

	return 'neutral';
}

/** Whether a map region side can be assigned to a polity side. */
export function sidesCompatible(
	regionSide: string | undefined,
	politySide: PolitySide | null
): boolean {
	if (!regionSide || !politySide) return true;
	const normalized = regionSide.toLowerCase();
	if (normalized === 'ussr') return politySide === 'allies';
	if (normalized === politySide) return true;
	// Theater colors like axis-occupied share the axis bucket.
	if (normalized === 'axis' && politySide === 'axis') return true;
	if (normalized === 'allies' && politySide === 'allies') return true;
	if (normalized === 'neutral' && politySide === 'neutral') return true;
	return false;
}
