// A tiny test harness: each test file registers cases, scripts/check-tracker.ts runs them.

export const tests: [string, () => void | Promise<void>][] = [];
export const test = (name: string, fn: () => void | Promise<void>) => tests.push([name, fn]);
