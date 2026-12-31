const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
})

/** 400000 becomes ₹4,00,000. */
export const formatInr = (amount: number) => inr.format(amount)
