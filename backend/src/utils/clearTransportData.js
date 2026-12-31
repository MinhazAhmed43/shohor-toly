import 'dotenv/config';
import mongoose from 'mongoose';
import {
  TransportRoute,
  TransportStop,
  TransportSchedule,
  TransportFare
} from '../models/TransportModels.js';

// ONE-TIME CLEANUP (Phase 9)
// Deletes ALL old transport routes, stops, schedules and fares
// (they were demo data in the old format), then rebuilds indexes
// for the new Phase 9 structure.
//
// Run from the backend folder:  node src/utils/clearTransportData.js

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is missing in environment variables.');
  }

  await mongoose.connect(uri);
  console.log(`Connected to database: ${mongoose.connection.name}`);

  const models = [
    ['TransportFare', TransportFare],
    ['TransportSchedule', TransportSchedule],
    ['TransportStop', TransportStop],
    ['TransportRoute', TransportRoute]
  ];

  for (const [label, Model] of models) {
    const result = await Model.deleteMany({});
    console.log(`${label}: deleted ${result.deletedCount} old record(s)`);
    await Model.syncIndexes();
    console.log(`${label}: indexes rebuilt`);
  }

  console.log('Done. Old transport data cleared.');
}

run()
  .catch((error) => {
    console.error('Cleanup failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });