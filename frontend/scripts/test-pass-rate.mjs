import fs from 'node:fs';
import path from 'node:path';

const resultsPath = path.resolve(process.cwd(), 'test-results/vitest.json');

if (!fs.existsSync(resultsPath)) {
  console.error('No test results found at test-results/vitest.json');
  process.exit(1);
}

const raw = fs.readFileSync(resultsPath, 'utf-8');
const parsed = JSON.parse(raw);

const numPassed = parsed.numPassedTests ?? parsed.numPassed ?? 0;
const numFailed = parsed.numFailedTests ?? parsed.numFailed ?? 0;
const numTotal = parsed.numTotalTests ?? parsed.numTotal ?? (numPassed + numFailed);
const numSkipped = parsed.numPendingTests ?? parsed.numSkippedTests ?? parsed.numSkipped ?? 0;

const executed = Math.max(numPassed + numFailed, 0);
const passRateExecuted = executed > 0 ? (numPassed / executed) * 100 : 0;
const passRateTotal = numTotal > 0 ? (numPassed / numTotal) * 100 : 0;

console.log('--- Test Pass Summary ---');
console.log(`Total tests: ${numTotal}`);
console.log(`Passed: ${numPassed}`);
console.log(`Failed: ${numFailed}`);
console.log(`Skipped: ${numSkipped}`);
console.log(`Pass rate (executed): ${passRateExecuted.toFixed(2)}%`);
console.log(`Pass rate (total): ${passRateTotal.toFixed(2)}%`);
