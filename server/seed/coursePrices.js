export const coursePrices = Object.freeze({
  'java-full-stack-development': 199,
  'python-development': 99,
  'ai-machine-learning': 299,
  'cloud-computing': 199,
  'ui-ux-design': 99,
  'data-science': 299,
});

export async function planCoursePriceUpdates(Course) {
  const slugs = Object.keys(coursePrices);
  const courses = await Course.find({ slug: { $in: slugs } })
    .select('_id slug title price originalPrice')
    .lean();
  const missing = slugs.filter((slug) => !courses.some((course) => course.slug === slug));
  if (missing.length || courses.length !== slugs.length) {
    throw new Error(`Expected exactly one course per slug. Missing: ${missing.join(', ') || 'none'}`);
  }
  return courses.map((course) => ({
    ...course,
    newPrice: coursePrices[course.slug],
  }));
}

export function buildCoursePriceUpdates(plan) {
  return plan
    .filter(({ price, originalPrice, newPrice }) => price !== newPrice || originalPrice !== 0)
    .map(({ _id, slug, price, originalPrice, newPrice }) => ({
      updateOne: {
        // Don't overwrite an edit made between reading and applying prices.
        filter: {
          _id,
          slug,
          price: price === undefined ? { $exists: false } : price,
          originalPrice: originalPrice === undefined ? { $exists: false } : originalPrice,
        },
        update: { $set: { price: newPrice, originalPrice: 0 } },
        upsert: false,
      },
    }));
}
