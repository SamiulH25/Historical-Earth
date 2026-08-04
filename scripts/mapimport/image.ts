import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

export interface DecodedImage {
	width: number;
	height: number;
	/** RGBA bytes, length = width * height * 4 */
	data: Uint8Array;
}

export function decodeImageFile(path: string): DecodedImage {
	const buffer = readFileSync(path);
	const ext = extname(path).toLowerCase();

	if (ext === '.png') {
		const png = PNG.sync.read(buffer);
		return { width: png.width, height: png.height, data: png.data };
	}

	if (ext === '.jpg' || ext === '.jpeg') {
		const decoded = jpeg.decode(buffer, { useTArray: true });
		const { width, height, data } = decoded;
		const rgba = new Uint8Array(width * height * 4);
		for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
			rgba[j] = data[i]!;
			rgba[j + 1] = data[i + 1]!;
			rgba[j + 2] = data[i + 2]!;
			rgba[j + 3] = 255;
		}
		return { width, height, data: rgba };
	}

	throw new Error(`Unsupported image format: ${ext} (use .png or .jpg)`);
}

export function getPixelRgb(image: DecodedImage, x: number, y: number): [number, number, number] {
	const idx = (y * image.width + x) * 4;
	return [image.data[idx]!, image.data[idx + 1]!, image.data[idx + 2]!];
}
