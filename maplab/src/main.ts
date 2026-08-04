import { createMap, frameEurope, setBasemapVisible } from './map';
import { loadBorders, removeBorders, addBorderLabels, removeBorderLabels, setBordersVisible, setLabelsVisible } from './layers/borders';
import { loadImport, removeImport, setImportVisible } from './layers/import';
import { loadReference, removeReference, setReferenceVisible } from './layers/reference';
import { createPanel, defaultPanelState, type PanelState } from './ui/panel';
import { clearImageView, loadImageView } from './views/image-view';

const mapEl = document.getElementById('map')!;
const imageWrap = document.getElementById('image-view')!;
const imageCanvas = document.getElementById('image-canvas') as HTMLCanvasElement;
const map = createMap(mapEl);
const panelRoot = document.getElementById('panel')!;
let state = defaultPanelState();
let reloadToken = 0;

const panel = createPanel(panelRoot, state, (next) => {
	const fixtureChanged = next.fixture !== state.fixture;
	const viewChanged = next.viewMode !== state.viewMode;
	const dateChanged = next.snapshotDate !== state.snapshotDate;
	const basemapOnly =
		!fixtureChanged &&
		!viewChanged &&
		!dateChanged &&
		next.showBasemap !== state.showBasemap &&
		next.showBorders === state.showBorders &&
		next.showImport === state.showImport &&
		next.showReference === state.showReference &&
		next.showLabels === state.showLabels;

	state = next;
	updateViewVisibility();

	if (basemapOnly && state.viewMode === 'geographic') {
		applyGeoVisibility();
		return;
	}

	void reloadLayers();
});

map.on('load', () => {
	if (state.viewMode === 'geographic') {
		void reloadLayers();
	}
});

function updateViewVisibility(): void {
	const imageMode = state.viewMode === 'image';
	imageWrap.style.display = imageMode ? 'block' : 'none';
	mapEl.style.display = imageMode ? 'none' : 'block';
}

updateViewVisibility();

function applyGeoVisibility(): void {
	setBasemapVisible(map, state.showBasemap);
	setBordersVisible(map, state.showBorders);
	setImportVisible(map, state.showImport);
	setReferenceVisible(map, state.showReference);
	setLabelsVisible(map, state.showLabels && state.showBorders);
}

async function reloadLayers(): Promise<void> {
	const token = ++reloadToken;
	panel.setStatus({ warnings: [], loading: true });

	try {
		if (state.viewMode === 'image') {
			clearImageView(imageCanvas);
			const imageView = await loadImageView(imageCanvas, state.fixture);
			if (token !== reloadToken) return;
			panel.setStatus({ importCount: imageView.featureCount, warnings: [] });
			return;
		}

		removeBorders(map);
		removeImport(map);
		removeReference(map);
		removeBorderLabels(map);

		const warnings: string[] = [];
		let featureCount: number | undefined;
		let importCount: number | undefined;
		let labelData: import('./layers/borders').BorderLayerHandles['labels'] | undefined;

		if (state.showBorders) {
			const borders = await loadBorders(map, state.snapshotDate);
			if (token !== reloadToken) return;
			featureCount = borders.validation.featureCount;
			warnings.push(...borders.validation.warnings);
			labelData = borders.labels;
		}

		if (state.showImport) {
			try {
				const imported = await loadImport(map, state.fixture);
				if (token !== reloadToken) return;
				importCount = imported.validation.featureCount;
				warnings.push(...imported.validation.warnings);
			} catch (importErr) {
				const msg = importErr instanceof Error ? importErr.message : String(importErr);
				warnings.push(`Import failed: ${msg}`);
			}
		}

		if (state.showReference) {
			const ref = await loadReference(map, state.fixture);
			if (token !== reloadToken) return;
			warnings.push(...ref.validation.warnings);
			if (ref.validation.maxResidualKm != null) {
				warnings.unshift(`Projection: webMercator · residual ${ref.validation.maxResidualKm.toFixed(1)} km`);
			}
		}

		if (state.showLabels && labelData) {
			addBorderLabels(map, labelData);
		}

		applyGeoVisibility();
		frameEurope(map);

		panel.setStatus({ featureCount, importCount, warnings });
	} catch (err) {
		if (token !== reloadToken) return;
		const message = err instanceof Error ? err.message : String(err);
		panel.setStatus({ warnings: [], error: message });
	}
}

void reloadLayers();
