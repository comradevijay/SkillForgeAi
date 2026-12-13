import test from 'node:test';
import assert from 'node:assert/strict';
import { coursePrices, planCoursePriceUpdates, buildCoursePriceUpdates } from '../seed/coursePrices.js';

const records = () => Object.keys(coursePrices).map((slug, i) => ({
  _id: String(i), slug, price: i === 0 ? 0 : 9, originalPrice: 4999,
}));

function fakeCourse(rows) {
  return {
    find({ slug: { $in: slugs } }) {
      return { select: () => ({ lean: async () => rows.filter(({ slug }) => slugs.includes(slug)) }) };
    },
  };
}

test('six courses use two prices in each tier and ignore unrelated courses', async () => {
  const plan = await planCoursePriceUpdates(fakeCourse([...records(), { slug: 'other' }]));
  assert.deepEqual(plan.map(({ newPrice }) => newPrice).sort((a, b) => a - b), [99, 99, 199, 199, 299, 299]);
  const updates = buildCoursePriceUpdates(plan);
  assert.equal(updates.length, 6);
  assert.deepEqual(updates[0], {
    updateOne: {
      filter: { _id: '0', slug: 'java-full-stack-development', price: 0, originalPrice: 4999 },
      update: { $set: { price: 199, originalPrice: 0 } },
      upsert: false,
    },
  });
});

test('fails before writing when a course is missing or duplicated', async () => {
  const rows = records();
  await assert.rejects(planCoursePriceUpdates(fakeCourse(rows.slice(1))), /java-full-stack-development/);
  await assert.rejects(planCoursePriceUpdates(fakeCourse([...rows, rows[0]])), /exactly one/);
});

test('reapplying the same prices produces no writes', async () => {
  const rows = records().map((course) => ({ ...course, price: coursePrices[course.slug], originalPrice: 0 }));
  assert.deepEqual(buildCoursePriceUpdates(await planCoursePriceUpdates(fakeCourse(rows))), []);
});
