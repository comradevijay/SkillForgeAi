import assert from 'node:assert/strict';
import test from 'node:test';
import { coursePrices } from '../seed/coursePrices.js';
import { applyStarterPriceRollout } from '../scripts/applyStarterPriceRollout.js';

const oldPrices = [0, 9, 80, 1, 3, 2];

function makeCourseModel() {
  const rows = Object.keys(coursePrices).map((slug, _id) => ({
    slug, _id, price: oldPrices[_id], originalPrice: 0, status: 'published',
  }));
  rows.push({ slug: 'data-analytics', _id: 10, price: 20, originalPrice: 0 });
  const model = {
    writes: 0,
    find({ slug: { $in: slugs } }) {
      return { select: () => ({ lean: async () => rows.filter(({ slug }) => slugs.includes(slug)).map((r) => ({ ...r })) }) };
    },
    async bulkWrite(ops) {
      this.writes++;
      for (const { updateOne } of ops) {
        assert.equal(updateOne.upsert, false);
        const row = rows.find((r) => Object.entries(updateOne.filter).every(([key, val]) => r[key] === val));
        if (row) Object.assign(row, updateOne.update.$set);
      }
    },
  };
  return { model, rows };
}

test('updates exactly the six known prices and does not change unrelated fields', async () => {
  const { model, rows } = makeCourseModel();
  assert.equal(await applyStarterPriceRollout(model), 6);
  assert.deepEqual(rows.map((r) => r.price), [199, 99, 299, 199, 99, 299, 20]);
  assert.equal(rows[0].status, 'published');
  assert.equal(await applyStarterPriceRollout(model), 0);
  assert.equal(model.writes, 1);
});

test('refuses to overwrite a price or discount edited since review', async () => {
  const { model, rows } = makeCourseModel();
  rows[2].price = 123;
  await assert.rejects(applyStarterPriceRollout(model), /price changed/);
  rows[2].price = 80;
  rows[0].originalPrice = 399;
  await assert.rejects(applyStarterPriceRollout(model), /price changed/);
  assert.equal(model.writes, 0);
});

test('reports a failure if any intended price was not saved', async () => {
  const { model } = makeCourseModel();
  model.bulkWrite = async () => {};
  await assert.rejects(applyStarterPriceRollout(model), /did not verify/);
});
