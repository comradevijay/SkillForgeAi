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
