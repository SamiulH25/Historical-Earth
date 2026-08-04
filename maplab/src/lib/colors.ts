/** Deterministic hue from a string key (countryCode, side, regionId). */
export function hashColor(key: string, saturation = 55, lightness = 42): string {
	let hash = 0;
	for (let i = 0; i < key.length; i++) {
		hash = (hash << 5) - hash + key.charCodeAt(i);
		hash |= 0;
	}
	const hue = Math.abs(hash) % 360;
	return `hsl(${hue} ${saturation}% ${lightness}%)`;
}

const SIDE_COLORS: Record<string, string> = {
	axis: '#6484c8',
	allies: '#4a9e6e',
	neutral: '#8a8a8a',
	ussr: '#c44e4e',
	uk: '#3d7a5c'
};

export function colorForFeature(props: Record<string, unknown> | null | undefined): string {
	if (!props) return hashColor('unknown');

	const fillColor = props.fillColor;
	if (typeof fillColor === 'string' && fillColor.startsWith('#')) {
		return fillColor;
	}

	const side = props.side;
	if (typeof side === 'string' && SIDE_COLORS[side]) {
		return SIDE_COLORS[side]!;
	}

	const code = props.countryCode ?? props.regionId ?? props.id ?? props.name;
	if (typeof code === 'string' && code.length > 0) {
		return hashColor(code);
	}

	return hashColor('unknown');
}
