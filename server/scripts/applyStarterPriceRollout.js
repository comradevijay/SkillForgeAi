import { planCoursePriceUpdates, buildCoursePriceUpdates } from '../seed/coursePrices.js';

// Compare with the exact public catalog values reviewed for this rollout.
const previousPrices = Object.freeze({
  'java-full-stack-development': 0,
  'python-development': 9,
  'ai-machine-learning': 80,
  'cloud-computing': 1,
  'ui-ux-design': 3,
  'data-science': 2,
});

export async function applyStarterPriceRollout(Course) {
  const plan = await planCoursePriceUpdates(Course);
  if (plan.some(({ slug, price, originalPrice, newPrice }) =>
    originalPrice !== 0 || (price !== previousPrices[slug] && price !== newPrice))) {
    throw new Error('A course price changed after the rollout was planned.');
  }

  const updates = buildCoursePriceUpdates(plan);
  if (updates.length) await Course.bulkWrite(updates);
  if (buildCoursePriceUpdates(await planCoursePriceUpdates(Course)).length) {
    throw new Error('The final course prices did not verify.');
  }

  return updates.length;
}

const regularPrices = Object.freeze({99: 299, 199: 699, 299: 999});

export async function applyRegularPriceRollout(Course) {
  const plan = await planCoursePriceUpdates(Course);
  if (plan.some(({price, newPrice, originalPrice}) =>
    price !== newPrice || (originalPrice !== 0 && originalPrice !== regularPrices[newPrice]))) {
    throw new Error('Unexpected current or regular price; no discounts applied.');
  }

  const updates = plan.filter(({originalPrice}) => originalPrice === 0)
    .map(({_id, slug, price}) => ({
      updateOne: {
        filter: {_id, slug, price, originalPrice: 0},
        update: {$set: {originalPrice: regularPrices[price]}},
        upsert: false,
      },
    }));
  if (updates.length) await Course.bulkWrite(updates);

  const verified = await planCoursePriceUpdates(Course);
  if (verified.some(({price, newPrice, originalPrice}) =>
    price !== newPrice || originalPrice !== regularPrices[newPrice])) {
    throw new Error('The displayed discounts did not verify.');
  }
  return updates.length;
}

const minimumPriceCourses = Object.freeze({'data-analytics': 20, 'mern-stack': 0});

export async function applyMinimumPriceRollout(Course) {
  const minPrice = 99;
  const slugs = Object.keys(minimumPriceCourses);
  const readCourses = () => Course.find({slug: {$in: slugs}})
    .select('_id slug price').lean();

  const courses = await readCourses();
  if (courses.length !== slugs.length || new Set(courses.map(c => c.slug)).size !== slugs.length ||
    courses.some(({slug, price}) => price !== minimumPriceCourses[slug] && price !== minPrice)) {
    throw new Error('Minimum pricing rollout did not match the expected two courses.');
  }

  const updates = courses.filter(({price}) => price !== minPrice).map(({_id, slug, price}) => ({
    updateOne: {
      filter: {_id, slug, price},
      update: {$set: {price: minPrice}},
      upsert: false,
    },
  }));
  if (updates.length) await Course.bulkWrite(updates);
  const verified = await readCourses();
  if (verified.length !== slugs.length || verified.some(({price}) => price !== minPrice)) {
    throw new Error('Minimum course prices did not verify.');
  }
  return updates.length;
}

export async function applyMernPrice(Course) {
  const slug = 'mern-stack';
  const read = () => Course.find({slug: {$in: [slug]}}).select('_id slug price originalPrice').lean();
  const rows = await read();
  if (rows.length !== 1 || ![99, 199].includes(rows[0].price) || rows[0].originalPrice !== 0) {
    throw new Error('Unexpected MERN Stack price or price history.');
  }
  if (rows[0].price === 199) return;
  await Course.bulkWrite([{updateOne: {
    filter: {_id: rows[0]._id, slug, price: 99, originalPrice: 0},
    update: {$set: {price: 199}},
    upsert: false,
  }}]);
  const verified = await read();
  if (verified.length !== 1 || verified[0].price !== 199 || verified[0].originalPrice !== 0) {
    throw new Error('MERN Stack price did not verify.');
  }
}

export async function applyTwoRegularPrices(Course) {
  const expected = {'data-analytics': [99, 399], 'mern-stack': [199, 699]};
  const slugs = Object.keys(expected);
  const read = () => Course.find({slug: {$in: slugs}}).select('_id slug price originalPrice').lean();
  const matches = (rows, allowUnset) =>
    rows.length === slugs.length && slugs.every(slug => {
      const [price, regular] = expected[slug];
      const row = rows.find(course => course.slug === slug);
      return row?.price === price && (row.originalPrice === regular
        || (allowUnset && row.originalPrice === 0));
    });
  const rows = await read();
  if (!matches(rows, true)) throw new Error('Unexpected live course pricing.');
  const updates = rows.filter(row => row.originalPrice === 0).map(({_id, slug, price}) => ({
    updateOne: {
      filter: {_id, slug, price, originalPrice: 0},
      update: {$set: {originalPrice: expected[slug][1]}},
      upsert: false,
    },
  }));
  if (updates.length) await Course.bulkWrite(updates);
  if (!matches(await read(), false)) throw new Error('Did not verify both regular prices.');
}
