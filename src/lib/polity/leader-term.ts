/** Head-of-state / head-of-government term for a polity snapshot year. */
export interface LeaderTerm {
	leaderName: string;
	leaderTitle: string;
	/** Calendar year inclusive (snapshot dates are YYYY-01-01). */
	fromYear: number;
	/** Calendar year inclusive; omit when still in office at latest snapshot. */
	toYear?: number;
}
