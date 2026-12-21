// migrate.js — one-off update for a database that already has Night Owl data
// (e.g. the existing Atlas database). Safe to run more than once; it deletes no users,
// walks or contacts.
//
//   cd server
//   npm run migrate
//
// What it does:
//   1. removes the stored phone number from live_tracks (partners could read it)
//   2. removes duplicate "overdue" alerts for the same walk (keeps the oldest), so the
//      new unique index can be built
//   3. builds the new indexes (chat messages, email links, rate limits, proposals, alerts)
//      without dropping any index that already exists
import mongoose from 'mongoose'
import { connectDatabase } from '../config/db.js'
import * as models from '../models/index.js'

async function main() {
  if (!(await connectDatabase())) process.exit(1)
  const { LiveTrack, Alert } = models

  // The raw collection: Mongoose would ignore a field the schema no longer has
  const phones = await LiveTrack.collection.updateMany({ ownerPhone: { $exists: true } }, { $unset: { ownerPhone: '' } })
  console.log(`  ✔ live_tracks: removed the phone number from ${phones.modifiedCount} document(s)`)

  const duplicates = await Alert.aggregate([
    { $match: { type: 'overdue', trackId: { $type: 'string' } } },
    { $sort: { createdAt: 1 } },
    { $group: { _id: '$trackId', ids: { $push: '$_id' }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ])
  const extra = duplicates.flatMap((d) => d.ids.slice(1))
  if (extra.length) await Alert.deleteMany({ _id: { $in: extra } })
  console.log(`  ✔ alerts: removed ${extra.length} duplicate overdue alert(s)`)

  for (const Model of Object.values(models)) {
    await Model.createIndexes() // adds missing indexes; never drops existing ones
    console.log(`  ✔ indexes ready: ${Model.collection.collectionName}`)
  }
  console.log('✔  Migration finished.\n')
}

main()
  .catch((err) => {
    console.error('✖  Migration failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
