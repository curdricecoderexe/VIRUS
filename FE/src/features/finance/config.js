export const BUDGET_PERIODS = ['weekly', 'monthly', 'yearly']
export const RECUR_FREQ = ['daily', 'weekly', 'monthly', 'yearly']

export function money(n, currency = 'INR') {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : 2,
    }).format(n || 0)
  } catch {
    return `${(n || 0).toFixed(2)}`
  }
}

/** Fields for the add/edit transaction form — `categories` injected at render. */
export function txFields(kind, categories) {
  const partyField =
    kind === 'income'
      ? { name: 'source', label: 'Source', type: 'text', span: 2 }
      : { name: 'merchant', label: 'Merchant', type: 'text', span: 2 }
  return [
    { name: 'amount', label: 'Amount', type: 'number', required: true },
    { name: 'date', label: 'Date', type: 'date', default: new Date().toISOString().slice(0, 10) },
    partyField,
    {
      name: 'category',
      label: 'Category',
      type: 'select',
      options: [{ value: '', label: '— None —' }, ...categories.map((c) => ({ value: c.id, label: c.name }))],
    },
    ...(kind === 'expense'
      ? [{ name: 'paymentMethod', label: 'Payment method', type: 'text' }]
      : []),
    { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated', span: 2 },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ]
}
