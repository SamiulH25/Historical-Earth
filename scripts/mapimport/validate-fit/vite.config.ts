import { defineConfig, type Plugin } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, createReadStream } from 'node:fs';
import type { ServerResponse } from 'node:http';

// Serve the repo fixtures (scripts/mapimport/fixtures) under /fixtures and the
// app data (static/data) under /data so the page can load both the extracted
// GeoJSON and the real border snapshots.
const CONFIG_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(CONFIG_DIR, '..', 'fixtures');
const DATA_DIR = join(CONFIG_DIR, '..', '..', '..', 'static', 'data');

function dataStaticPlugin(): Plugin {
	return {
		name: 'data-static',
		configureServer(server) {
			server.middlewares.use((req, res: ServerResponse, next) => {
				if (req.url?.startsWith('/data/')) {
					const rel = req.url.slice('/data/'.length).split('?')[0]!;
					const filePath = join(DATA_DIR, rel);
					if (!rel.includes('..') && existsSync(filePath)) {
						res.setHeader('Content-Type', 'application/json');
						createReadStream(filePath).pipe(res);
						return;
					}
				}
				next();
			});
		}
	};
}

export default defineConfig({
	root: CONFIG_DIR,
	publicDir: FIXTURES_DIR,
	plugins: [dataStaticPlugin()],
	server: {
		fs: { allow: ['../..', DATA_DIR] }
	}
});
