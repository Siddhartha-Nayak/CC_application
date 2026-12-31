const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
})

/** 40000 becomes $40,000. */
export const formatUsd = (amount: number) => usd.format(amount)
