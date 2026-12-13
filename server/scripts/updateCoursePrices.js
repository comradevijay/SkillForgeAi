import 'dotenv/config';
import mongoose from 'mongoose';
import Course from '../models/Course.js';
import { planCoursePriceUpdates, buildCoursePriceUpdates } from '../seed/coursePrices.js';

const args = process.argv.slice(2);
const apply = args.length === 1 && args[0] === '--apply';

try {
  if (args.length && !apply) throw new Error('Usage: npm run prices:update [-- --apply]');
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI in your server environment.');
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10_000 });

  const plan = await planCoursePriceUpdates(Course);
  console.log(`Database: ${mongoose.connection.name}`);
  console.table(plan.map(({ title, price, newPrice }) => ({ title, currentINR: price, newINR: newPrice })));

  if (!apply) {
    console.log('Dry run only. Run npm run prices:update -- --apply to save these prices.');
  } else {
    const updates = buildCoursePriceUpdates(plan);
    if (!updates.length) {
      console.log('Course prices are already up to date.');
    } else {
      const { matchedCount } = await Course.bulkWrite(updates);
      if (matchedCount !== updates.length) {
        throw new Error(`Updated ${matchedCount} of ${updates.length} courses. Recheck the current prices before retrying.`);
      }
      const verified = await planCoursePriceUpdates(Course);
      if (buildCoursePriceUpdates(verified).length) {
        throw new Error('Saved prices did not match the planned tiers on verification.');
      }
      console.log(`Verified all six prices. Updated ${matchedCount} course(s).`);
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
