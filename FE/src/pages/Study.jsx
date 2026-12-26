import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { cn } from '../lib/cn'
import { useStudyTimer } from '../context/StudyTimerContext'
import { FocusTimer } from '../features/study/FocusTimer'
import { TaskPanel } from '../features/study/TaskPanel'
import { FinishSessionModal } from '../features/study/FinishSessionModal'
import { StudyAnalytics } from '../features/study/StudyAnalytics'
import { SessionHistory } from '../features/study/SessionHistory'
import { TopicTree } from '../features/study/TopicTree'
import { useStudySessions } from '../features/study/hooks'
import { PageHero } from '../components/motion/PageHero'

const TABS = ['Focus', 'Topics', 'Analytics', 'History']

export function Study() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'Focus'
  const { finish } = useStudyTimer()
  const { create, saving } = useStudySessions()
  const [summary, setSummary] = useState(null)

  return (
    <div className="space-y-5">
      <PageHero
        page="study"
        eyebrow="Work"
        title="Deep"
        accent="focus"
        subtitle={<>Focus timer, study tasks and how your learning adds up.</>}
      />

      <div className="flex gap-1 overflow-x-auto border-b border-hairline" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setParams(t === 'Focus' ? {} : { tab: t }, { replace: true })}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
              tab === t ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Focus' && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <FocusTimer onFinish={() => setSummary(finish())} />
          </div>
          <div className="lg:col-span-5">
            <TaskPanel />
          </div>
        </div>
      )}
      {tab === 'Topics' && <TopicTree onStudy={() => setParams({}, { replace: true })} />}
      {tab === 'Analytics' && <StudyAnalytics />}
      {tab === 'History' && <SessionHistory />}

      {summary && (
        <FinishSessionModal
          summary={summary}
          saving={saving}
          onDiscard={() => setSummary(null)}
          onSave={async (data) => {
            await create(data)
            setSummary(null)
            setParams({ tab: 'Analytics' }, { replace: true })
          }}
        />
      )}
    </div>
  )
}
