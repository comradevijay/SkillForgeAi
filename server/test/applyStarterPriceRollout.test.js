import assert from 'node:assert/strict';
import test from 'node:test';
import { coursePrices } from '../seed/coursePrices.js';
import { applyStarterPriceRollout, applyRegularPriceRollout, applyMinimumPriceRollout, applyMernPrice, applyTwoRegularPrices } from '../scripts/applyStarterPriceRollout.js';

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

test('sets only the confirmed comparison prices without changing what buyers pay', async () => {
  const { model, rows } = makeCourseModel();
  await applyStarterPriceRollout(model);
  const amounts = rows.map(({price}) => price);
  assert.equal(await applyRegularPriceRollout(model), 6);
  assert.deepEqual(rows.map(({price}) => price), amounts);
  assert.deepEqual(rows.map(({originalPrice}) => originalPrice), [699, 299, 999, 699, 299, 999, 0]);
  assert.equal(await applyRegularPriceRollout(model), 0);
});
test('does not overwrite live price edits or existing regular-price edits', async () => {
  const { model, rows } = makeCourseModel();
  await applyStarterPriceRollout(model);
  rows[1].price = 101;
  await assert.rejects(applyRegularPriceRollout(model), /Unexpected/);
  rows[1].price = 99;
  rows[3].originalPrice = 899;
  await assert.rejects(applyRegularPriceRollout(model), /Unexpected/);
  assert.equal(model.writes, 1);
});

test('sets Data Analytics and MERN Stack to 99 without editing other courses', async () => {
  const {model, rows} = makeCourseModel();
  rows.push({slug: 'mern-stack', _id: 11, price: 0, originalPrice: 0});
  assert.equal(await applyMinimumPriceRollout(model), 2);
  assert.deepEqual(rows.map(r => r.price), [...oldPrices, 99, 99]);
  assert.equal(rows.at(-1).originalPrice, 0);
  assert.equal(await applyMinimumPriceRollout(model), 0);
});
test('skips the two-course update when a record is missing or repriced', async () => {
  const {model, rows} = makeCourseModel();
  await assert.rejects(applyMinimumPriceRollout(model), /expected two courses/);
  rows.push({slug: 'mern-stack', _id: 11, price: 299, originalPrice: 0});
  await assert.rejects(applyMinimumPriceRollout(model), /expected two courses/);
  assert.equal(model.writes, 0);
});

test('sets only MERN Stack to 199 without creating a comparison price', async () => {
  const {model, rows} = makeCourseModel();
  rows.at(-1).price = 99;
  rows.push({slug: 'mern-stack', _id: 11, price: 99, originalPrice: 0});
  await applyMernPrice(model);
  await applyMernPrice(model);
  assert.equal(model.writes, 1);
  assert.deepEqual(rows.map(r => r.price), [...oldPrices, 99, 199]);
  assert.equal(rows.at(-1).originalPrice, 0);
  rows.at(-1).originalPrice = 999;
  await assert.rejects(applyMernPrice(model), /Unexpected/);
});

test('adds the two regular prices without changing charge amounts or other courses', async () => {
  const {model, rows} = makeCourseModel();
  rows.at(-1).price = 99;
  rows.push({slug: 'mern-stack', _id: 11, price: 199, originalPrice: 0});
  await applyTwoRegularPrices(model);
  await applyTwoRegularPrices(model);
  assert.equal(model.writes, 1);
  assert.deepEqual(rows.slice(-2).map(r => [r.price, r.originalPrice]), [[99,399],[199,699]]);
  assert.ok(rows.slice(0,-2).every(r => r.originalPrice === 0));
  rows.at(-1).originalPrice = 999;
  await assert.rejects(applyTwoRegularPrices(model), /Unexpected/);
  assert.equal(model.writes, 1);
});
