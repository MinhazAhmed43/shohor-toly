// FILE: backend/src/utils/seedCivicDemo.js (NEW)
// Add demo data:    node src/utils/seedCivicDemo.js
// Remove demo data: node src/utils/seedCivicDemo.js --remove
import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { CommunityReport, Event, CityInformation } from '../models/index.js';

const DAY = 24 * 60 * 60 * 1000;
// Random placeholder photos (needs internet); they are not photos of Narayanganj
const photo = (key) => `https://picsum.photos/seed/${key}/800/450`;
const inDays = (n) => new Date(Date.now() + n * DAY);
const note = 'This is sample data for design testing only. It is not real information.';

const reports = [
  ['Broken road sample', 'road_damage', 'Chashara', 'pending'],
  ['Waterlogging sample', 'waterlogging', 'Khanpur', 'in_progress'],
  ['Street light sample', 'streetlight', 'Fatullah', 'resolved']
].map(([title, category, area, status]) => ({
  title: `[DEMO] ${title}`, description: note, category, area, status, images: [photo(`report-${category}`)], source: 'Sample Data'
}));

const events = [
  ['Cultural evening sample', 'cultural', 7],
  ['Football match sample', 'sports', 14],
  ['Skill workshop sample', 'education', 21]
].map(([title, category, days]) => ({
  title: `[DEMO] ${title}`, description: note, category, venue: 'Sample venue', area: 'Narayanganj',
  startDate: inDays(days), endDate: inDays(days + 1), isPublished: true, images: [photo(`event-${category}`)], source: 'Sample Data'
}));

const places = [
  ['Public park sample', 'public_place'],
  ['Government office sample', 'government_office'],
  ['City guide sample', 'city_guide']
].map(([title, category]) => ({
  title: `[DEMO] ${title}`, description: note, category, area: 'Narayanganj', image: photo(`city-${category}`), isPublished: true
}));

async function run() {
  await connectDB();
  const isDemo = { title: /^\[DEMO\]/ };
  for (const [Model, items] of [[CommunityReport, reports], [Event, events], [CityInformation, places]]) {
    await Model.deleteMany(isDemo);
    if (!process.argv.includes('--remove')) await Model.create(items);
  }
  console.log(process.argv.includes('--remove') ? 'Demo data removed.' : 'Demo data added.');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});