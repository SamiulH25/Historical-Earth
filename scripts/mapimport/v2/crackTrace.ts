/**
 * Crack-boundary tracing on binary masks.
 *
 * Boundaries run along the "cracks" between pixel cells on the integer lattice,
 * with the mask interior kept on a consistent side. Guarantees that adjacent
 * regions traced from complementary masks share identical boundary geometry —
 * output polygons tile perfectly with no gaps or overlaps (before simplification),
 * unlike per-mask Moore contour tracing which erodes/dilates each mask independently.
 */

export interface CrackComponent {
	outer: [number, number][];
	holes: [number, number][][];
}

export interface TraceOptions {
	/** Drop connected components smaller than this many pixels. */
	minPixels: number;
	/** Drop holes smaller than this many pixels (area units). */
	minHolePixels?: number;
}

// Directions: E=0, S=1, W=2, N=3 (screen coords, +y down).
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

export function signedShoelace(ring: [number, number][]): number {
	let sum = 0;
	for (let i = 0; i < ring.length; i++) {
		const a = ring[i]!;
		const b = ring[(i + 1) % ring.length]!;
		sum += a[0] * b[1] - b[0] * a[1];
	}
	return sum / 2;
}

function edgeKey(vx: number, vy: number, dir: number, w1: number): number {
	// Vertex id packs as y*(w+1)+x; edge id appends the 2-bit direction.
	return ((vy * w1 + vx) << 2) | dir;
}

export function labelComponents(
	mask: Uint8Array,
	w: number,
	h: number
): { ids: Int32Array; sizes: Int32Array } {
	const ids = new Int32Array(w * h).fill(-1);
	const sizes: number[] = [];
	const stack: number[] = [];
	for (let start = 0; start < mask.length; start++) {
		if (mask[start] === 0 || ids[start] !== -1) continue;
		const id = sizes.length;
		let size = 0;
		stack.push(start);
		ids[start] = id;
		while (stack.length > 0) {
			const idx = stack.pop()!;
			size++;
			const x = idx % w;
			const y = (idx / w) | 0;
			if (x > 0 && mask[idx - 1] === 1 && ids[idx - 1] === -1) {
				ids[idx - 1] = id;
				stack.push(idx - 1);
			}
			if (x < w - 1 && mask[idx + 1] === 1 && ids[idx + 1] === -1) {
				ids[idx + 1] = id;
				stack.push(idx + 1);
			}
			if (y > 0 && mask[idx - w] === 1 && ids[idx - w] === -1) {
				ids[idx - w] = id;
				stack.push(idx - w);
			}
			if (y < h - 1 && mask[idx + w] === 1 && ids[idx + w] === -1) {
				ids[idx + w] = id;
				stack.push(idx + w);
			}
		}
		sizes.push(size);
	}
	return { ids, sizes: Int32Array.from(sizes) };
}

function pointInRingInt(pt: [number, number], ring: [number, number][]): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const xi = ring[i]![0];
		const yi = ring[i]![1];
		const xj = ring[j]![0];
		const yj = ring[j]![1];
		if (
			yi! > pt[1] !== yj! > pt[1] &&
			pt[0]! < ((xj! - xi!) * (pt[1]! - yi!)) / (yj! - yi!) + xi!
		) {
			inside = !inside;
		}
	}
	return inside;
}

/**
 * Trace every connected component of the mask into closed lattice polygons.
 * Outer rings have positive signed area (interior-on-left convention);
 * enclosed holes come back negative and attached to their containing outer.
 */
export function traceMaskComponents(
	mask: Uint8Array,
	w: number,
	h: number,
	opts: TraceOptions
): CrackComponent[] {
	if (mask.length !== w * h) throw new Error('mask size mismatch');

	// Drop small components up front so we never trace them.
	if (opts.minPixels > 1) {
		const { ids, sizes } = labelComponents(mask, w, h);
		for (let i = 0; i < ids.length; i++) {
			if (ids[i] !== -1 && sizes[ids[i]!] < opts.minPixels) mask[i] = 0;
		}
	}

	const w1 = w + 1;
	const edges = new Set<number>();
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			if (mask[y * w + x] === 0) continue;
			if (y === 0 || mask[(y - 1) * w + x] === 0) edges.add(edgeKey(x, y, 0, w1)); // N crack → walk E
			if (y === h - 1 || mask[(y + 1) * w + x] === 0) edges.add(edgeKey(x + 1, y + 1, 2, w1)); // S crack → walk W
			if (x === 0 || mask[y * w + x - 1] === 0) edges.add(edgeKey(x, y + 1, 3, w1)); // W crack → walk N
			if (x === w - 1 || mask[y * w + x + 1] === 0) edges.add(edgeKey(x + 1, y, 1, w1)); // E crack → walk S
		}
	}

	const rings: [number, number][][] = [];
	while (edges.size > 0) {
		const first = edges.values().next().value!;
		edges.delete(first);
		const startDir = first & 3;
		const startV = first >>> 2;
		let vx = startV % w1;
		let vy = (startV / w1) | 0;
		let dir = startDir;
		const ring: [number, number][] = [[vx, vy]];
		const startX = startV % w1;
		const startY = (startV / w1) | 0;
		for (;;) {
			vx += DX[dir]!;
			vy += DY[dir]!;
			ring.push([vx, vy]);
			// Positional return to the start vertex closes the cycle: the start edge
			// is already consumed, so continuing would steal another ring's edges
			// (checkerboard-corner rings share vertices but never edges).
			if (vx === startX && vy === startY) break;
			// Prefer the sharpest left turn to hug the interior (handles diagonal touches).
			let next = -1;
			for (const cand of [(dir + 1) & 3, dir & 3, (dir + 3) & 3]) {
				const key = edgeKey(vx, vy, cand, w1);
				if (edges.has(key)) {
					next = key;
					break;
				}
			}
			if (next === -1) throw new Error('crack trace: dangling edge');
			edges.delete(next);
			dir = next & 3;
		}
		ring.pop(); // closing vertex equals start
		rings.push(ring);
	}

	// Split outers (positive) and holes (negative); attach holes to containers.
	const outers: { ring: [number, number][]; area: number }[] = [];
	const holes: { ring: [number, number][]; area: number }[] = [];
	for (const ring of rings) {
		const area = signedShoelace(ring);
		if (area >= 0) outers.push({ ring, area });
		else holes.push({ ring, area });
	}

	const components: CrackComponent[] = outers.map(({ ring }) => ({ outer: ring, holes: [] }));
	for (const hole of holes) {
		if (hole.area > -((opts.minHolePixels ?? 0) + 1e-9)) continue;
		let cx = 0;
		let cy = 0;
		for (const p of hole.ring) {
			cx += p[0];
			cy += p[1];
		}
		const rep: [number, number] = [cx / hole.ring.length, cy / hole.ring.length];
		const host =
			components.find((c) => pointInRingInt(rep, c.outer)) ??
			components.find((c) => hole.ring.some((p) => pointInRingInt(p, c.outer)));
		if (host) host.holes.push(hole.ring);
	}

	components.sort((a, b) => signedShoelace(b.outer) - signedShoelace(a.outer));
	return components;
}
