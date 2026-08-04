export interface CliArgs {
	[key: string]: string | boolean | undefined;
}

/** Minimal `--key value` / `--flag` parser for mapimport CLIs. */
export function parseCliArgs(argv: string[]): CliArgs {
	const args: CliArgs = {};
	for (let i = 0; i < argv.length; i++) {
		const token = argv[i]!;
		if (!token.startsWith('--')) continue;
		const key = token.slice(2);
		const next = argv[i + 1];
		if (!next || next.startsWith('--')) {
			args[key] = true;
		} else {
			args[key] = next;
			i++;
		}
	}
	return args;
}

export function requireArg(args: CliArgs, key: string): string {
	const value = args[key];
	if (typeof value !== 'string' || value.length === 0) {
		throw new Error(`Missing required argument: --${key}`);
	}
	return value;
}
