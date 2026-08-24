import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodeImageFile } from './image.js';
import { fitAffineRejectOutliers, fitAffineTransform } from './affine.js';
import { applyProjective, fitHomography } from './homography.js';
import { pixelToLonLatProjected } from './projection.js';
import { haversineKm } from '../war/v2/geometry.js';
import { controlPointsFileSchema, type ControlPoint } from './types.js';
const dir = join(import.meta.dirname, 'fixtures/ww2-europe-1942-colored');
const pipeline = JSON.parse(readFileSync(join(dir, 'pipeline.json'), 'utf8'));
const points = controlPointsFileSchema.parse(JSON.parse(readFileSync(join(dir, pipeline.points), 'utf8'))).points;
const image = decodeImageFile(join(dir, pipeline.image));
const affine = pipeline.gcpOutlierKm
	? fitAffineRejectOutliers(points, pipeline.gcpOutlierKm, (t, p) => {
			return haversineKm(p.lonlat, pixelToLonLatProjected(t, 'equirectangular', p.pixel[0], p.pixel[1]));
		})
	: fitAffineTransform(points);
const affErrors = points.map(p => haversineKm(p.lonlat, pixelToLonLatProjected(affine, 'equirectangular', p.pixel[0], p.pixel[1])));
const fitted = fitHomography(points.map(p => ({ from: p.pixel, to: p.lonlat })));
const projErrors = points.map(p => haversineKm(p.lonlat, applyProjective(fitted, p.pixel[0], p.pixel[1])));
console.log('affine per-point km:', affErrors.map(e => e.toFixed(1)).join(' '));
console.log('proj   per-point km:', projErrors.map(e => e.toFixed(1)).join(' '));
console.log('affine max', Math.max(...affErrors).toFixed(1), 'proj max', Math.max(...projErrors).toFixed(1));
