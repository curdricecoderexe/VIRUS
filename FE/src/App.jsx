import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { Spinner } from './components/ui/Spinner'
import { AuthLayout } from './layouts/AuthLayout'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { SocketProvider } from './context/SocketContext'
import { RedirectIfAuthed } from './routes/RedirectIfAuthed'
import { Dashboard } from './pages/Dashboard'
import { Activity } from './pages/Activity'
import { Portfolio } from './pages/Portfolio'
import { PublicPortfolio } from './pages/PublicPortfolio'
import { Projects } from './pages/Projects'
import { ProjectDetail } from './pages/ProjectDetail'
import { Tasks } from './pages/Tasks'
import { Consistency } from './pages/Consistency'
import { Study } from './pages/Study'
import { Today } from './pages/Today'
import { Life } from './pages/Life'
import { Galaxy } from './pages/Galaxy'
import { Brain } from './pages/Brain'
import { Notes } from './pages/Notes'
import { NoteDetail } from './pages/NoteDetail'
import { Files } from './pages/Files'
import { Calendar } from './pages/Calendar'
import { Bookmarks } from './pages/Bookmarks'
import { Calls } from './pages/Calls'
import { Reminders } from './pages/Reminders'
import { Prompts } from './pages/Prompts'
import { PromptDetail } from './pages/PromptDetail'
import { Integrations } from './pages/Integrations'
import { LinkedIn } from './pages/LinkedIn'
import { Agents } from './pages/Agents'
import { Vault } from './pages/Vault'
import { Settings } from './pages/Settings'
import { Login } from './pages/Login'
import { ForgotPassword } from './pages/ForgotPassword'
import { ResetPassword } from './pages/ResetPassword'
import { NotFound } from './pages/NotFound'

// recharts-heavy pages — kept out of the main bundle
const Finance = lazy(() => import('./pages/Finance').then((m) => ({ default: m.Finance })))
const Library = lazy(() => import('./pages/Library').then((m) => ({ default: m.Library })))
const Explore = lazy(() => import('./pages/Explore').then((m) => ({ default: m.Explore })))
const Connect = lazy(() => import('./pages/Connect').then((m) => ({ default: m.Connect })))
const MeetingRoom = lazy(() => import('./pages/MeetingRoom').then((m) => ({ default: m.MeetingRoom })))
const Desktop = lazy(() => import('./pages/Desktop').then((m) => ({ default: m.Desktop })))
const Analytics = lazy(() => import('./pages/Analytics').then((m) => ({ default: m.Analytics })))

const Lazy = ({ children }) => (
  <Suspense fallback={<div className="grid place-items-center py-20"><Spinner /></div>}>{children}</Suspense>
)

export default function App() {
  return (
    <Routes>
      {/* Public — no auth, no app chrome */}
      <Route path="/p/:handle" element={<PublicPortfolio />} />

      <Route
        element={
          <RedirectIfAuthed>
            <AuthLayout />
          </RedirectIfAuthed>
        }
      >
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* Full-screen, signed-in surfaces without the sidebar chrome */}
      <Route
        path="/meet/:slug"
        element={
          <ProtectedRoute>
            <SocketProvider>
              <Lazy><MeetingRoom /></Lazy>
            </SocketProvider>
          </ProtectedRoute>
        }
      />
      <Route
        path="/desktop"
        element={
          <ProtectedRoute>
            <SocketProvider>
              <Lazy><Desktop /></Lazy>
            </SocketProvider>
          </ProtectedRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="portfolio" element={<Portfolio />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="consistency" element={<Consistency />} />
        <Route path="study" element={<Study />} />
        <Route path="today" element={<Today />} />
        <Route path="life" element={<Life />} />
        <Route path="galaxy" element={<Galaxy />} />
        <Route path="brain" element={<Brain />} />
        <Route path="explore" element={<Lazy><Explore /></Lazy>} />
        <Route path="library" element={<Lazy><Library /></Lazy>} />
        <Route path="connect" element={<Lazy><Connect /></Lazy>} />
        <Route path="notes" element={<Notes />} />
        <Route path="notes/:id" element={<NoteDetail />} />
        <Route path="files" element={<Files />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="finance" element={<Lazy><Finance /></Lazy>} />
        <Route path="bookmarks" element={<Bookmarks />} />
        <Route path="calls" element={<Calls />} />
        <Route path="reminders" element={<Reminders />} />
        <Route path="prompts" element={<Prompts />} />
        <Route path="prompts/:id" element={<PromptDetail />} />
        <Route path="analytics" element={<Lazy><Analytics /></Lazy>} />
        <Route path="integrations" element={<Integrations />} />
        <Route path="linkedin" element={<LinkedIn />} />
        <Route path="agents" element={<Agents />} />
        <Route path="vault" element={<Vault />} />
        <Route path="activity" element={<Activity />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="/404" element={<NotFound />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  )
}
