import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Plus, Wallet, Trash2, Play, Pencil } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { cn } from '../lib/cn'
import {
  useSummary,
  useTrends,
  useTransactions,
  useBudgets,
  useRecurring,
  useFinanceCategories,
} from '../features/finance/hooks'
import { money, txFields, BUDGET_PERIODS, RECUR_FREQ } from '../features/finance/config'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const TABS = ['Overview', 'Transactions', 'Budgets', 'Recurring']

export function Finance() {
  const [tab, setTab] = useState('Overview')
  return (
    <div className="space-y-5">
      <PageHero
        page="finance"
        eyebrow="Money"
        title="Money,"
        accent="mindfully"
        subtitle={<>Track income, spending and budgets.</>}
      />
      <div className="flex gap-1 overflow-x-auto border-b border-hairline">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
              tab === t ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 'Overview' && <Overview />}
      {tab === 'Transactions' && <Transactions />}
      {tab === 'Budgets' && <Budgets />}
      {tab === 'Recurring' && <Recurring />}
    </div>
  )
}

function Stat({ label, value, tone }) {
  return (
    <Card className="p-3.5">
      <div className={cn('text-lg font-semibold tabular-nums', tone === 'income' && 'text-success', tone === 'expense' && 'text-danger', !tone && 'text-ink')}>
        {value}
      </div>
      <div className="mt-0.5 text-[12px] text-muted">{label}</div>
    </Card>
  )
}

// ── Overview ─────────────────────────────────────────────
function Overview() {
  const { data: s, isLoading } = useSummary()
  const { data: trends = [] } = useTrends(6)
  if (isLoading || !s) return <div className="grid place-items-center py-16"><Spinner /></div>

  const maxExp = Math.max(1, ...s.byCategory.map((c) => c.expense))
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Income (MTD)" value={money(s.income, s.currency)} tone="income" />
        <Stat label="Expenses (MTD)" value={money(s.expense, s.currency)} tone="expense" />
        <Stat label="Net" value={money(s.net, s.currency)} />
      </div>

      <Card className="p-4">
        <div className="mb-3 text-[12px] font-semibold text-ink">Income vs expenses — 6 months</div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trends} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--hairline)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} width={48} />
              <Tooltip
                cursor={{ fill: 'var(--surface-hover)' }}
                contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--hairline-strong)', borderRadius: 8, fontSize: 12 }}
                formatter={(v, n) => [money(v, s.currency), n]}
              />
              <Bar dataKey="income" fill="#37c26b" radius={[3, 3, 0, 0]} maxBarSize={26} isAnimationActive={false} />
              <Bar dataKey="expense" fill="#ef6b6b" radius={[3, 3, 0, 0]} maxBarSize={26} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 text-[12px] font-semibold text-ink">Spending by category — this month</div>
          {s.byCategory.filter((c) => c.expense > 0).length === 0 ? (
            <p className="text-[13px] text-muted-soft">No expenses yet this month.</p>
          ) : (
            <div className="space-y-2">
              {s.byCategory.filter((c) => c.expense > 0).map((c) => (
                <div key={c.id || c.name} className="flex items-center gap-2 text-[12px]">
                  <span className="w-24 shrink-0 truncate text-muted">{c.name}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-strong">
                    <div className="h-full rounded-full" style={{ width: `${(c.expense / maxExp) * 100}%`, background: c.color }} />
                  </div>
                  <span className="w-16 shrink-0 text-right tabular-nums text-muted-soft">{money(c.expense, s.currency)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 text-[12px] font-semibold text-ink">Budgets</div>
          {s.budgets.length === 0 ? (
            <p className="text-[13px] text-muted-soft">No budgets set.</p>
          ) : (
            <div className="space-y-3">
              {s.budgets.map((b) => (
                <div key={b.id}>
                  <div className="mb-1 flex justify-between text-[12px]">
                    <span className="text-muted">{b.category?.name ?? '—'}</span>
                    <span className={cn('tabular-nums', b.pct > 100 ? 'text-danger' : 'text-muted-soft')}>
                      {money(b.spent, s.currency)} / {money(b.amount, s.currency)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-strong">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(100, b.pct)}%`, background: b.pct > 100 ? 'var(--danger)' : b.pct > 80 ? 'var(--warning)' : 'var(--success)' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

// ── Transactions ─────────────────────────────────────────
function Transactions() {
  const [kind, setKind] = useState('expense')
  const [modal, setModal] = useState(null)
  const cats = useFinanceCategories()
  const tx = useTransactions(kind)

  const fields = useMemo(() => txFields(kind, cats.data ?? []), [kind, cats.data])
  const catName = (id) => (cats.data ?? []).find((c) => c.id === id)?.name

  const submit = async (data) => {
    const payload = { ...data, amount: Number(data.amount) }
    if (!payload.category) delete payload.category
    if (modal?.tx) await tx.update({ id: modal.tx.id, data: payload })
    else await tx.create(payload)
    setModal(null)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex rounded-md border border-hairline-strong p-0.5">
          {['expense', 'income'].map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={cn('rounded px-3 py-1 text-[12px] capitalize', kind === k ? 'bg-surface-strong text-ink' : 'text-muted')}
            >
              {k}s
            </button>
          ))}
        </div>
        <Button size="sm" onClick={() => setModal({ new: true })}>
          <Plus size={14} /> Add {kind}
        </Button>
      </div>

      {tx.isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : tx.items.length === 0 ? (
        <EmptyCard seed="finance-0">
          <Wallet size={22} className="text-muted-soft" />
          <p className="text-[13px] text-muted">No {kind}s recorded yet.</p>
        </EmptyCard>
      ) : (
        <Card className="divide-y divide-hairline">
          {tx.items.map((t) => (
            <div key={t.id} className="flex items-center gap-3 px-3.5 py-2.5">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: t.category?.color || 'var(--muted-soft)' }} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] text-ink">{t.merchant || t.source || t.notes || '—'}</div>
                <div className="text-[11px] text-muted-soft">
                  {new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  {t.category && ` · ${t.category.name || catName(t.category)}`}
                </div>
              </div>
              <span className={cn('shrink-0 tabular-nums text-[13px]', kind === 'income' ? 'text-success' : 'text-ink')}>
                {kind === 'income' ? '+' : '−'}{money(t.amount, t.currency)}
              </span>
              <button onClick={() => setModal({ tx: t })} className="shrink-0 rounded p-1.5 text-muted-soft hover:text-ink" aria-label="Edit">
                <Pencil size={13} />
              </button>
              <button
                onClick={() => confirm('Delete this transaction?') && tx.remove(t.id)}
                className="shrink-0 rounded p-1.5 text-muted-soft hover:text-danger"
                aria-label="Delete"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </Card>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.tx ? `Edit ${kind}` : `Add ${kind}`} size="lg">
        {modal && (
          <DynamicForm
            fields={fields}
            initial={modal.tx ? { ...modal.tx, category: modal.tx.category?.id ?? '', date: String(modal.tx.date).slice(0, 10) } : {}}
            onSubmit={submit}
            onCancel={() => setModal(null)}
            busy={tx.busy}
            submitLabel={modal.tx ? 'Save' : `Add ${kind}`}
          />
        )}
      </Modal>
    </div>
  )
}

// ── Budgets ──────────────────────────────────────────────
function Budgets() {
  const b = useBudgets()
  const cats = useFinanceCategories()
  const { data: s } = useSummary()
  const [modal, setModal] = useState(null)

  const fields = [
    {
      name: 'category',
      label: 'Category',
      type: 'select',
      required: true,
      options: (cats.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    },
    { name: 'amount', label: 'Amount', type: 'number', required: true },
    { name: 'period', label: 'Period', type: 'select', default: 'monthly', options: BUDGET_PERIODS.map((p) => ({ value: p, label: p })) },
  ]
  const rows = s?.budgets ?? b.items.map((x) => ({ ...x, spent: 0, pct: 0, category: x.category }))

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setModal(true)}>
          <Plus size={14} /> Set budget
        </Button>
      </div>
      {b.isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : rows.length === 0 ? (
        <Card className="p-10 text-center text-[13px] text-muted">No budgets yet.</Card>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <Card key={r.id} className="p-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[13px] font-medium text-ink">{r.category?.name ?? '—'}</span>
                <div className="flex items-center gap-3">
                  <span className={cn('text-[12px] tabular-nums', r.pct > 100 ? 'text-danger' : 'text-muted')}>
                    {money(r.spent)} / {money(r.amount)} · {r.period}
                  </span>
                  <button onClick={() => b.remove(r.id)} className="rounded p-1 text-muted-soft hover:text-danger" aria-label="Delete">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-strong">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(100, r.pct)}%`, background: r.pct > 100 ? 'var(--danger)' : r.pct > 80 ? 'var(--warning)' : 'var(--success)' }}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!modal} onClose={() => setModal(null)} title="Set budget" size="md">
        {modal && (
          <DynamicForm
            fields={fields}
            onSubmit={async (data) => {
              await b.save({ ...data, amount: Number(data.amount) })
              setModal(null)
            }}
            onCancel={() => setModal(null)}
            busy={b.busy}
            submitLabel="Save budget"
          />
        )}
      </Modal>
    </div>
  )
}

// ── Recurring ────────────────────────────────────────────
function Recurring() {
  const r = useRecurring()
  const cats = useFinanceCategories()
  const [modal, setModal] = useState(null)

  const fields = [
    { name: 'kind', label: 'Type', type: 'select', default: 'expense', options: [{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }] },
    { name: 'label', label: 'Label', type: 'text', required: true, span: 2 },
    { name: 'amount', label: 'Amount', type: 'number', required: true },
    { name: 'frequency', label: 'Frequency', type: 'select', default: 'monthly', options: RECUR_FREQ.map((v) => ({ value: v, label: v })) },
    { name: 'interval', label: 'Every', type: 'number', default: 1 },
    { name: 'nextRunOn', label: 'Next run', type: 'date', default: new Date().toISOString().slice(0, 10) },
    {
      name: 'category',
      label: 'Category',
      type: 'select',
      options: [{ value: '', label: '— None —' }, ...(cats.data ?? []).map((c) => ({ value: c.id, label: c.name }))],
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setModal(true)}>
          <Plus size={14} /> New recurring
        </Button>
      </div>
      {r.isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : r.items.length === 0 ? (
        <Card className="p-10 text-center text-[13px] text-muted">No recurring transactions.</Card>
      ) : (
        <Card className="divide-y divide-hairline">
          {r.items.map((x) => {
            const due = new Date(x.nextRunOn) <= new Date()
            return (
              <div key={x.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className={cn('h-2 w-2 shrink-0 rounded-full', x.kind === 'income' ? 'bg-success' : 'bg-danger')} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] text-ink">{x.label}</div>
                  <div className="text-[11px] text-muted-soft">
                    every {x.interval > 1 ? `${x.interval} ` : ''}{x.frequency} · next {new Date(x.nextRunOn).toLocaleDateString()}
                    {due && <span className="ml-1 text-warning">· due</span>}
                  </div>
                </div>
                <span className="shrink-0 tabular-nums text-[13px] text-ink">{money(x.amount, x.currency)}</span>
                <button
                  onClick={() => r.run(x.id)}
                  disabled={r.busy}
                  className="shrink-0 rounded p-1.5 text-muted-soft hover:text-accent disabled:opacity-40"
                  title="Run now"
                >
                  <Play size={13} />
                </button>
                <button onClick={() => r.remove(x.id)} className="shrink-0 rounded p-1.5 text-muted-soft hover:text-danger" aria-label="Delete">
                  <Trash2 size={13} />
                </button>
              </div>
            )
          })}
        </Card>
      )}
      <Modal open={!!modal} onClose={() => setModal(null)} title="New recurring transaction" size="lg">
        {modal && (
          <DynamicForm
            fields={fields}
            onSubmit={async (data) => {
              const payload = { ...data, amount: Number(data.amount), interval: Number(data.interval) || 1 }
              if (!payload.category) delete payload.category
              await r.create(payload)
              setModal(null)
            }}
            onCancel={() => setModal(null)}
            busy={r.busy}
            submitLabel="Create"
          />
        )}
      </Modal>
    </div>
  )
}
