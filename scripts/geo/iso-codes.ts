/** Resolve ISO 3166-1 alpha-2 from Natural Earth admin-0 properties. */
export function readNaturalEarthIso2(properties: Record<string, unknown> | null): string {
	if (!properties) return '';

	const primary = String(properties.ISO_A2 ?? properties.iso_a2 ?? '')
		.trim()
		.toUpperCase();
	const eh = String(properties.ISO_A2_EH ?? properties.iso_a2_eh ?? '')
		.trim()
		.toUpperCase();

	const candidate = primary && primary !== '-99' ? primary : eh;
	return candidate && candidate !== '-99' ? candidate : '';
}
