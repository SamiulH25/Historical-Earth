<script lang="ts">
	import GlobeViewer from '$lib/components/GlobeViewer.svelte';
	import DateDisplay from '$lib/components/DateDisplay.svelte';
	import EraNavigator from '$lib/components/EraNavigator.svelte';
	import TimelineUI from '$lib/components/TimelineUI.svelte';
	import RichCard from '$lib/components/RichCard.svelte';
	import WarTheaterPanel from '$lib/components/WarTheaterPanel.svelte';
	import WarPrompt from '$lib/components/WarPrompt.svelte';
</script>

<main class="app-shell">
	<GlobeViewer />
	<EraNavigator />
	<DateDisplay />
	<WarPrompt />
	<TimelineUI />
	<RichCard />
	<WarTheaterPanel />
</main>

<style>
	.app-shell {
		position: relative;
		width: 100vw;
		height: 100vh;
		overflow: hidden;
		/* Reserve bottom space so the globe canvas matches the visible map area */
		--chrome-bottom: 10.5rem;
	}
</style>
