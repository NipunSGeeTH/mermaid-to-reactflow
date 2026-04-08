import { exit } from 'node:process'
import { buildSnapshotEntries, loadSnapshotEntries, printDiff } from './processor-snapshot-core'

function main() {
  const expected = loadSnapshotEntries()
  const actual = buildSnapshotEntries()
  const changed = printDiff(expected, actual)

  if (changed) {
    console.error('\nSnapshot drift detected. Run npm run snapshots:refresh to update fixtures intentionally.')
    exit(1)
  }

  console.log('Snapshot files are current.')
}

main()
