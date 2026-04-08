import { existsSync, writeFileSync } from 'node:fs'
import { buildSnapshotEntries, loadSnapshotEntries, printDiff, snapshotFilePath } from './processor-snapshot-core'

function main() {
  const next = buildSnapshotEntries()
  const previous = existsSync(snapshotFilePath()) ? loadSnapshotEntries() : []

  printDiff(previous, next)

  writeFileSync(snapshotFilePath(), `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  console.log(`Wrote ${next.length} snapshot entries to ${snapshotFilePath()}`)
}

main()
