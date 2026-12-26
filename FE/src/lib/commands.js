import {
  LayoutDashboard,
  UserRound,
  FolderKanban,
  ListTodo,
  Flame,
  NotebookPen,
  FolderOpen,
  CalendarDays,
  Wallet,
  PhoneCall,
  Bookmark,
  Sparkles,
  Bot,
  BarChart3,
  KeyRound,
  Activity,
  Settings,
  Plus,
  Search,
  Sun,
  Moon,
  LogOut,
  GraduationCap,
} from 'lucide-react'
import { NAV } from './nav'

/**
 * Command palette catalogue.
 *
 * `run({ navigate, theme, auth })` executes the command.
 * `available: false` renders it disabled with a "soon" tag until its phase.
 */
const NAV_ICONS = {
  '/': LayoutDashboard,
  '/portfolio': UserRound,
  '/projects': FolderKanban,
  '/tasks': ListTodo,
  '/consistency': Flame,
  '/study': GraduationCap,
  '/notes': NotebookPen,
  '/files': FolderOpen,
  '/calendar': CalendarDays,
  '/reminders': CalendarDays,
  '/finance': Wallet,
  '/calls': PhoneCall,
  '/bookmarks': Bookmark,
  '/prompts': Sparkles,
  '/agents': Bot,
  '/analytics': BarChart3,
  '/integrations': Bot,
  '/vault': KeyRound,
  '/activity': Activity,
  '/settings': Settings,
}

export function buildCommands() {
  const navigation = NAV.map((n) => ({
    id: `nav:${n.to}`,
    label: n.label,
    group: 'Go to',
    icon: NAV_ICONS[n.to] || n.icon || LayoutDashboard,
    keywords: `open ${n.label} page`,
    available: true,
    run: ({ navigate }) => navigate(n.to),
  }))

  // Quick-create actions become available as their feature phase lands.
  const create = [
    { id: 'create:task', label: 'Create task', to: '/tasks', done: true },
    { id: 'create:note', label: 'Create note', to: '/notes', done: true },
    { id: 'create:prompt', label: 'Create prompt', to: '/prompts', done: true },
    { id: 'create:project', label: 'Create project', to: '/projects', done: true },
    { id: 'create:event', label: 'Create event', to: '/calendar', done: true },
    { id: 'create:expense', label: 'Add expense', to: '/finance', done: true },
    { id: 'create:income', label: 'Add income', to: '/finance', done: true },
    { id: 'create:bookmark', label: 'Add bookmark', to: '/bookmarks', done: true },
    { id: 'create:reminder', label: 'Create reminder', to: '/reminders', done: true },
    { id: 'create:call', label: 'Log call', to: '/calls', done: true },
    { id: 'create:habit', label: 'Start a habit', to: '/consistency', done: true },
  ].map((c) => ({
    id: c.id,
    label: c.label,
    group: 'Create',
    icon: Plus,
    keywords: `new add ${c.label}`,
    available: !!c.done,
    phase: c.phase,
    to: c.to,
    run: ({ navigate }) => navigate(c.to),
  }))

  const actions = [
    {
      id: 'action:ask-ai',
      label: 'Ask the assistant',
      group: 'Actions',
      icon: Sparkles,
      keywords: 'assistant ai chat bot voice help',
      available: true,
      run: ({ assistant }) => assistant?.open(),
    },
    {
      id: 'action:theme',
      label: 'Toggle light / dark theme',
      group: 'Actions',
      icon: Sun,
      altIcon: Moon,
      keywords: 'dark mode appearance',
      available: true,
      run: ({ theme }) => theme.toggle(),
    },
    {
      id: 'action:logout',
      label: 'Sign out',
      group: 'Actions',
      icon: LogOut,
      keywords: 'log out session',
      available: true,
      run: ({ auth }) => auth.logout(),
    },
  ]

  return [...navigation, ...create, ...actions]
}

export const SEARCH_TYPE_META = {
  projects: { label: 'Projects', icon: FolderKanban },
  tasks: { label: 'Tasks', icon: ListTodo },
  notes: { label: 'Notes', icon: NotebookPen },
  files: { label: 'Files', icon: FolderOpen },
  bookmarks: { label: 'Bookmarks', icon: Bookmark },
  contacts: { label: 'Contacts', icon: PhoneCall },
  interactions: { label: 'Calls', icon: PhoneCall },
  prompts: { label: 'Prompts', icon: Sparkles },
  events: { label: 'Calendar', icon: CalendarDays },
}

export const SearchIcon = Search
