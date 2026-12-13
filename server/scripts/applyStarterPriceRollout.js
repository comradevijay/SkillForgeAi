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
