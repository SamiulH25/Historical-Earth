import { createMap, frameEurope, setBasemapVisible } from './map';
import { loadBorders, removeBorders, addBorderLabels, removeBorderLabels, setBordersVisible, setLabelsVisible } from './layers/borders';
import { loadImport, removeImport, setImportVisible } from './layers/import';
import { loadReference, removeReference, setReferenceVisible } from './layers/reference';
import { createPanel, defaultPanelState, type PanelStatus } from './ui/panel';
import { clearImageView, loadImageView } from './views/image-view';
import { loadFixtureQuality, loadGeorefResidual } from './lib/quality';
import { formatSampleLine } from './lib/sample-color';

const mapEl = document.getElementById('map')!;
const imageWrap = document.getElementById('image-view')!;
const imageCanvas = document.getElementById('image-canvas') as HTMLCanvasElement;
const map = createMap(mapEl);
const panelRoot = document.getElementById('panel')!;
let state = defaultPanelState();
let reloadToken = 0;
let lastStatus: PanelStatus = { warnings: [] };
let disposeImage: (() => void) | undefined;

function publish(partial: PanelStatus): void {
	lastStatus = { ...lastStatus, ...partial, warnings: partial.warnings ?? lastStatus.warnings };
	panel.setStatus(lastStatus);
}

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
			disposeImage?.();
			clearImageView(imageCanvas);
			const [imageView, quality] = await Promise.all([
				loadImageView(imageCanvas, state.fixture, ({ hex, regionId, snippet }) => {
					publish({
						sampleLine: formatSampleLine(hex, regionId),
						sampleSnippet: snippet,
						warnings: lastStatus.warnings
					});
				}),
				loadFixtureQuality(state.fixture)
			]);
			if (token !== reloadToken) return;
			disposeImage = imageView.dispose;
			publish({
				importCount: imageView.featureCount,
				colorRegionCount: quality?.colorRegions,
				georefMaxKm: quality?.georefMaxKm ?? undefined,
				maxEdgeKm: quality?.maxEdgeKm,
				qualityWarnings: quality?.warnings,
				scenarioCountries: quality?.scenarioCountries,
				sampleLine: undefined,
				sampleSnippet: undefined,
				warnings: []
			});
			return;
		}

		disposeImage?.();
		disposeImage = undefined;

		removeBorders(map);
		removeImport(map);
		removeReference(map);
		removeBorderLabels(map);

		const warnings: string[] = [];
		let featureCount: number | undefined;
		let mapimportCount: number | undefined;
		let importCount: number | undefined;
		let colorRegionCount: number | undefined;
		let georefMaxKm: number | undefined;
		let maxEdgeKm: number | undefined;
		let qualityWarnings: string[] | undefined;
		let labelData: import('./layers/borders').BorderLayerHandles['labels'] | undefined;

		const qualityPromise = loadFixtureQuality(state.fixture);

		if (state.showBorders) {
			const borders = await loadBorders(map, state.snapshotDate);
			if (token !== reloadToken) return;
			featureCount = borders.validation.featureCount;
			mapimportCount = borders.validation.mapimportCount;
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
				georefMaxKm = ref.validation.maxResidualKm;
				warnings.unshift(
					`Georef residual ${ref.validation.maxResidualKm.toFixed(1)} km (${ref.validation.projection ?? 'equirectangular'})`
				);
			}
		}

		const quality = await qualityPromise;
		if (token !== reloadToken) return;
		let scenarioCountries: string[] | undefined;
		if (quality) {
			colorRegionCount = quality.colorRegions;
			maxEdgeKm = quality.maxEdgeKm;
			qualityWarnings = quality.warnings;
			scenarioCountries = quality.scenarioCountries;
			if (georefMaxKm == null && quality.georefMaxKm != null) {
				georefMaxKm = quality.georefMaxKm;
			}
		} else {
			const residual = await loadGeorefResidual(state.fixture);
			if (residual != null) georefMaxKm = residual;
		}

		if (state.showLabels && labelData) {
			addBorderLabels(map, labelData);
		}

		applyGeoVisibility();
		frameEurope(map);

		panel.setStatus({
			featureCount,
			mapimportCount,
			importCount,
			colorRegionCount,
			georefMaxKm,
			maxEdgeKm,
			qualityWarnings,
			scenarioCountries,
			warnings
		});
	} catch (err) {
		if (token !== reloadToken) return;
		const message = err instanceof Error ? err.message : String(err);
		panel.setStatus({ warnings: [], error: message });
	}
}

void reloadLayers();
