import React from 'react';

const formatINR = (amount) => `₹${amount.toLocaleString('en-IN')}`;

const CoursePrice = ({ price, originalPrice, amountClass, freeClass }) => {
  if (!Number.isFinite(price) || price <= 0) {
    return <span className={freeClass}>Free</span>;
  }

  const percentOff = Number.isFinite(originalPrice) && originalPrice > price
    ? Math.floor((100 * (originalPrice - price)) / originalPrice)
    : 0;

  return (
    <>
      <span className={amountClass}>{formatINR(price)}</span>
      {percentOff > 0 && (
        <>
          <s className="course-price-original" aria-label={`Regular price: ${formatINR(originalPrice)}`}>
            {formatINR(originalPrice)}
          </s>
          <span className="course-price-discount">{percentOff}% off</span>
        </>
      )}
    </>
  );
};

export default CoursePrice;
