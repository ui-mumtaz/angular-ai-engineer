/** Writes a snapshot for each new prompt version. It never overwrites one: published versions don't change. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { snapshots, SNAPSHOT_DIR } from '../src/prompts/snapshot.js';

for (const { file, text } of snapshots()) {
  const path = new URL(file, SNAPSHOT_DIR);
  if (!existsSync(path)) { writeFileSync(path, text); console.log(`created   ${file}`); }
  else if (readFileSync(path, 'utf8').replaceAll('\r\n', '\n') === text) console.log(`unchanged ${file}`);
  else { console.error(`REFUSED   ${file}: published text was edited. Add a new version instead.`); process.exitCode = 1; }
}
