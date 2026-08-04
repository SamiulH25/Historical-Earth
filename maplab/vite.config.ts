import { createReadStream, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Connect } from 'vite';
import { defineConfig } from 'vite';

const maplabRoot = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = resolve(maplabRoot, '..');

const MIME: Record<string, string> = {
	json: 'application/json',
	geojson: 'application/geo+json',
	png: 'image/png',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	webp: 'image/webp'
};

function mimeFor(path: string): string {
	const ext = path.split('.').pop()?.toLowerCase() ?? '';
	return MIME[ext] ?? 'application/octet-stream';
}

function serveRepoFile(res: Connect.ServerResponse, filePath: string): boolean {
	if (!existsSync(filePath)) return false;
	res.setHeader('Content-Type', mimeFor(filePath));
	createReadStream(filePath).pipe(res);
	return true;
}

function dataMiddleware(): Connect.NextHandleFunction {
	return (req, res, next) => {
		const url = req.url?.split('?')[0] ?? '';

		const borderMatch = url.match(/^\/data\/borders\/([^/]+\.json)$/);
		if (borderMatch) {
			const filePath = join(repoRoot, 'static/data/borders', borderMatch[1]!);
			if (serveRepoFile(res, filePath)) return;
			res.statusCode = 404;
			res.end('Border snapshot not found');
			return;
		}

		const fixtureMatch = url.match(/^\/fixtures\/([^/]+)\/(.+)$/);
		if (fixtureMatch) {
			const fixture = fixtureMatch[1]!;
			const rel = fixtureMatch[2]!;
			if (rel.includes('..')) {
				res.statusCode = 400;
				res.end('Invalid path');
				return;
			}
			const filePath = join(repoRoot, 'scripts/mapimport/fixtures', fixture, rel);
			if (serveRepoFile(res, filePath)) return;
			res.statusCode = 404;
			res.end('Fixture file not found');
			return;
		}

		next();
	};
}

export default defineConfig({
	root: maplabRoot,
	server: {
		port: 5174,
		fs: {
			allow: [repoRoot]
		}
	},
	plugins: [
		{
			name: 'maplab-data-server',
			configureServer(server) {
				server.middlewares.use(dataMiddleware());
			}
		}
	]
});
