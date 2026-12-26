import { useState } from 'react'
import { cn } from '../lib/cn'
import { useCollection } from '../features/portfolio/hooks'
import { useProjects } from '../features/projects/hooks'
import { CollectionSection } from '../features/portfolio/CollectionSection'
import { ProfileSection } from '../features/portfolio/ProfileSection'
import {
  SKILL_FIELDS,
  EXPERIENCE_FIELDS,
  EDUCATION_FIELDS,
  ACHIEVEMENT_FIELDS,
  PROJECT_FIELDS,
  renderers,
} from '../features/portfolio/config'
import { PageHero } from '../components/motion/PageHero'
import { RecapSection } from '../features/portfolio/RecapSection'
import { LiveSiteSection } from '../features/portfolio/LiveSiteSection'

const TABS = ['Profile', 'Live site', 'Activity recap', 'Skills', 'Experience', 'Education', 'Projects', 'Achievements']

export function Portfolio() {
  const [tab, setTab] = useState('Profile')

  const skills = useCollection('skills')
  const experience = useCollection('experience')
  const education = useCollection('education')
  const achievements = useCollection('achievements')
  const projects = useProjects()

  return (
    <div className="space-y-5">
      <PageHero
        page="portfolio"
        eyebrow="Work"
        title="Your public"
        accent="story"
        subtitle={<>Manage your profile and everything shown on your public portfolio page.</>}
      />

      <div className="flex gap-1 overflow-x-auto border-b border-hairline">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
              tab === t
                ? 'border-accent text-ink'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Profile' && <ProfileSection />}
      {tab === 'Live site' && <LiveSiteSection />}
      {tab === 'Activity recap' && <RecapSection />}
      {tab === 'Skills' && (
        <CollectionSection title="Skills" noun="skill" collection={skills} fields={SKILL_FIELDS} renderItem={renderers.skills} />
      )}
      {tab === 'Experience' && (
        <CollectionSection title="Experience" noun="role" collection={experience} fields={EXPERIENCE_FIELDS} renderItem={renderers.experience} />
      )}
      {tab === 'Education' && (
        <CollectionSection title="Education" noun="entry" collection={education} fields={EDUCATION_FIELDS} renderItem={renderers.education} />
      )}
      {tab === 'Projects' && (
        <CollectionSection title="Projects" noun="project" collection={projects} fields={PROJECT_FIELDS} renderItem={renderers.projects} />
      )}
      {tab === 'Achievements' && (
        <CollectionSection title="Achievements" noun="achievement" collection={achievements} fields={ACHIEVEMENT_FIELDS} renderItem={renderers.achievements} />
      )}
    </div>
  )
}
