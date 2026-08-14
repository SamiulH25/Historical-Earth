import {
	DEFAULT_FIXTURE,
	DEFAULT_SNAPSHOT_DATE,
	FIXTURES,
	SNAPSHOT_DATES,
	type FixtureName,
	type SnapshotDate
} from '../lib/paths';

export type ViewMode = 'image' | 'geographic';

export interface PanelState {
	viewMode: ViewMode;
	snapshotDate: SnapshotDate;
	fixture: FixtureName;
	showBorders: boolean;
	showImport: boolean;
	showReference: boolean;
	showLabels: boolean;
	showBasemap: boolean;
}

export interface PanelStatus {
	featureCount?: number;
	mapimportCount?: number;
	importCount?: number;
	colorRegionCount?: number;
	georefMaxKm?: number;
	maxEdgeKm?: number;
	qualityWarnings?: string[];
	sampleLine?: string;
	sampleSnippet?: string;
	scenarioCountries?: string[];
	warnings: string[];
	loading?: boolean;
	error?: string;
}

export function defaultPanelState(): PanelState {
	return {
		viewMode: 'image',
		snapshotDate: DEFAULT_SNAPSHOT_DATE,
		fixture: DEFAULT_FIXTURE,
		showBorders: false,
		showImport: true,
		showReference: false,
		showLabels: false,
		showBasemap: true
	};
}

type PanelChangeHandler = (state: PanelState) => void;

export function createPanel(
	root: HTMLElement,
	initial: PanelState,
	onChange: PanelChangeHandler
): { setStatus: (status: PanelStatus) => void } {
	let state = { ...initial };

	root.innerHTML = `
		<h1>MapLab</h1>
		<label class="field-label" for="view-mode">View</label>
		<select id="view-mode">
			<option value="image">Image (pixel-perfect)</option>
			<option value="geographic">Geographic (MapLibre)</option>
		</select>
		<label class="field-label" for="snapshot-date">Snapshot date</label>
		<select id="snapshot-date">
			${SNAPSHOT_DATES.map((d) => `<option value="${d}">${d}</option>`).join('')}
		</select>
		<label class="field-label" for="fixture">Fixture</label>
		<select id="fixture">
			${FIXTURES.map((f) => `<option value="${f}">${f}</option>`).join('')}
		</select>
		<div class="toggles" id="geo-toggles">
			<label><input type="checkbox" id="toggle-basemap" /> Basemap</label>
			<label><input type="checkbox" id="toggle-borders" /> Borders</label>
			<label><input type="checkbox" id="toggle-import" /> Import regions</label>
			<label><input type="checkbox" id="toggle-reference" /> Reference image</label>
			<label><input type="checkbox" id="toggle-labels" /> Labels</label>
		</div>
		<p class="help" id="help-text">
			<strong>Image view</strong> overlays extracted regions on the source map.
			Click the image to sample a pixel color and see the nearest palette region.
			Switch to <strong>Geographic</strong> to check alignment with the Esri satellite basemap.
		</p>
		<div id="status">Ready.</div>
	`;

	const viewSelect = root.querySelector<HTMLSelectElement>('#view-mode')!;
	const dateSelect = root.querySelector<HTMLSelectElement>('#snapshot-date')!;
	const fixtureSelect = root.querySelector<HTMLSelectElement>('#fixture')!;
	const geoToggles = root.querySelector<HTMLDivElement>('#geo-toggles')!;
	const statusEl = root.querySelector<HTMLDivElement>('#status')!;

	viewSelect.value = state.viewMode;
	dateSelect.value = state.snapshotDate;
	fixtureSelect.value = state.fixture;

	const basemapEl = root.querySelector<HTMLInputElement>('#toggle-basemap')!;
	const bordersEl = root.querySelector<HTMLInputElement>('#toggle-borders')!;
	const importEl = root.querySelector<HTMLInputElement>('#toggle-import')!;
	const referenceEl = root.querySelector<HTMLInputElement>('#toggle-reference')!;
	const labelsEl = root.querySelector<HTMLInputElement>('#toggle-labels')!;

	function syncToggleInputs(): void {
		basemapEl.checked = state.showBasemap;
		bordersEl.checked = state.showBorders;
		importEl.checked = state.showImport;
		referenceEl.checked = state.showReference;
		labelsEl.checked = state.showLabels;
		geoToggles.style.display = state.viewMode === 'geographic' ? 'grid' : 'none';
	}

	syncToggleInputs();

	function emit(): void {
		onChange({ ...state });
	}

	viewSelect.addEventListener('change', () => {
		state.viewMode = viewSelect.value as ViewMode;
		syncToggleInputs();
		emit();
	});

	dateSelect.addEventListener('change', () => {
		state.snapshotDate = dateSelect.value as SnapshotDate;
		emit();
	});

	fixtureSelect.addEventListener('change', () => {
		state.fixture = fixtureSelect.value as FixtureName;
		emit();
	});

	const bindToggle = (key: keyof PanelState, el: HTMLInputElement) => {
		el.addEventListener('change', () => {
			(state[key] as boolean) = el.checked;
			emit();
		});
	};

	bindToggle('showBasemap', basemapEl);
	bindToggle('showBorders', bordersEl);
	bindToggle('showImport', importEl);
	bindToggle('showReference', referenceEl);
	bindToggle('showLabels', labelsEl);

	function setStatus(status: PanelStatus): void {
		if (status.loading) {
			statusEl.textContent = 'Loading…';
			return;
		}
		if (status.error) {
			statusEl.innerHTML = `<span class="warn">Error: ${escapeHtml(status.error)}</span>`;
			return;
		}

		const parts: string[] = [];
		if (state.viewMode === 'image') {
			parts.push('Image view — pixel overlay');
		}
		if (status.featureCount != null) {
			const scan =
				status.mapimportCount != null
					? ` (${status.mapimportCount} from map scan)`
					: '';
			parts.push(`Snapshot: ${status.featureCount} features${scan}`);
		}
		if (status.importCount != null) {
			parts.push(`Import: ${status.importCount} countries`);
		}
		if (status.colorRegionCount != null) {
			parts.push(`${status.colorRegionCount} color regions`);
		}
		if (status.georefMaxKm != null) {
			parts.push(`Georef: ${status.georefMaxKm.toFixed(1)} km`);
		}
		if (status.maxEdgeKm != null) {
			parts.push(`Max edge: ${status.maxEdgeKm.toFixed(0)} km`);
		}
		if (status.sampleLine) {
			parts.push(escapeHtml(status.sampleLine));
		}
		if (status.scenarioCountries && status.scenarioCountries.length > 0) {
			parts.push(
				`<span class="warn">Scenario fallback: ${escapeHtml(status.scenarioCountries.join(', '))}</span>`
			);
		}
		if (status.qualityWarnings && status.qualityWarnings.length > 0) {
			parts.push(
				`<span class="warn">${status.qualityWarnings.map(escapeHtml).join(' · ')}</span>`
			);
		}
		if (status.warnings.length > 0) {
			parts.push(
				`<span class="warn">${status.warnings.map(escapeHtml).join(' · ')}</span>`
			);
		}
		statusEl.innerHTML = parts.length > 0 ? parts.join(' · ') : 'Ready.';
		if (status.sampleSnippet) {
			statusEl.innerHTML += `<pre class="snippet">${escapeHtml(status.sampleSnippet)}</pre>`;
		}
	}

	return { setStatus };
}

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}
