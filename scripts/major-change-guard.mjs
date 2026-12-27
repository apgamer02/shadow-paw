// Blocks merging a pull request that makes a "major" change until the owner adds the owner-approved label.
// See "Small changes vs major changes" in AGENTS.md.
import { execSync } from 'node:child_process';

const MAJOR = [
  /^package(-lock)?\.json$/,
  /^vite\.config\.ts$/,
  /^tsconfig\.json$/,
  /^\.github\//,
  /^scripts\//,
  /^AGENTS\.md$/,
  /^CLAUDE\.md$/,
  /^docs\/STORY\.md$/,
  /^docs\/ART_STYLE\.md$/,
  /^src\/game\/progress\.ts$/,
  /^src\/game\/style\.ts$/,
];

const labels = JSON.parse(process.env.LABELS || '[]');
const files = execSync(`git diff --name-only ${process.env.BASE_SHA}...${process.env.HEAD_SHA}`, { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);
const majorFiles = files.filter((f) => MAJOR.some((re) => re.test(f)));
const flagged = labels.includes('needs-owner-review');

if (!majorFiles.length && !flagged) {
  console.log('Small change: no owner review needed.');
  process.exit(0);
}
console.log('This is a major change.');
if (majorFiles.length) console.log('Files that need owner review:\n  ' + majorFiles.join('\n  '));
if (flagged) console.log('The pull request is labeled needs-owner-review.');
if (labels.includes('owner-approved')) {
  console.log('The owner approved it (owner-approved label). OK to merge.');
  process.exit(0);
}
console.log('\nWaiting for the owner: add the label "owner-approved" to allow merging.');
process.exit(1);
