import {
	ATLAS_ERAS,
	decodeAtlasSnapshot,
	isBorderAtlasChunk,
	type BorderAtlasChunk
} from './borderAtlasSchema';

export type AtlasWorkerRequest = { type: 'load' };

export type AtlasWorkerChunkMessage = {
	type: 'chunk';
	era: string;
	chunk: BorderAtlasChunk;
	parseMs: number;
	transferBytes: number;
};

export type AtlasWorkerReadyMessage = {
	type: 'ready';
	totalParseMs: number;
	totalTransferBytes: number;
	snapshotCount: number;
};

export type AtlasWorkerErrorMessage = {
	type: 'error';
	message: string;
};

export type AtlasWorkerResponse =
	| AtlasWorkerChunkMessage
	| AtlasWorkerReadyMessage
	| AtlasWorkerErrorMessage;

self.onmessage = async (event: MessageEvent<AtlasWorkerRequest>) => {
	if (event.data.type !== 'load') return;

	const loadStart = performance.now();
	let totalTransferBytes = 0;
	let snapshotCount = 0;

	try {
		for (const era of ATLAS_ERAS) {
			const fetchStart = performance.now();
			const response = await fetch(`/data/borders-atlas/${era}.json`);
			if (!response.ok) {
				throw new Error(`Failed to load atlas chunk ${era}: ${response.status}`);
			}
			const buffer = await response.arrayBuffer();
			totalTransferBytes += buffer.byteLength;

			const parseStart = performance.now();
			const chunk = JSON.parse(new TextDecoder().decode(buffer)) as BorderAtlasChunk;
			if (!isBorderAtlasChunk(chunk)) {
				throw new Error(`Invalid atlas chunk ${era}`);
			}
			const parseMs = performance.now() - parseStart;

			snapshotCount += chunk.dates.length;

			const message: AtlasWorkerChunkMessage = {
				type: 'chunk',
				era,
				chunk,
				parseMs,
				transferBytes: buffer.byteLength
			};
			self.postMessage(message);
			// Yield between chunks
			await new Promise((resolve) => setTimeout(resolve, 0));
			void fetchStart;
		}

		const ready: AtlasWorkerReadyMessage = {
			type: 'ready',
			totalParseMs: performance.now() - loadStart,
			totalTransferBytes,
			snapshotCount
		};
		self.postMessage(ready);
	} catch (error) {
		const message: AtlasWorkerErrorMessage = {
			type: 'error',
			message: error instanceof Error ? error.message : String(error)
		};
		self.postMessage(message);
	}
};
