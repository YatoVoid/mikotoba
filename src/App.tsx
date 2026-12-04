import { useEffect } from 'react'
import { HashRouter, NavLink, Outlet, Route, Routes } from 'react-router-dom'
import { SettingsProvider } from './app/settings'
import { useCards } from './app/data'
import { dueCount } from './domain/queue'
import { autoBackupIfNeeded } from './db/transfer'
import { TodayPage } from './features/today/TodayPage'
import { LearnPage } from './features/learn/LearnPage'
import { LessonPage } from './features/lesson/LessonPage'
import { ReviewPage } from './features/review/ReviewPage'
import { BiblePage } from './features/bible/BiblePage'
import { MemorizePage } from './features/memorize/MemorizePage'
import { ProgressPage } from './features/progress/ProgressPage'
import { SearchPage } from './features/search/SearchPage'
import { SettingsPage } from './features/settings/SettingsPage'

const NAV = [
  { to: '/', label: 'Today', end: true },
  { to: '/learn', label: 'Learn' },
  { to: '/bible', label: 'Bible' },
  { to: '/progress', label: 'Progress' },
  { to: '/settings', label: 'Settings' },
]

function Shell() {
  const cards = useCards()
  const due = dueCount(cards, Date.now())
  return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="rail">
        <NavLink to="/" className="wordmark" aria-label="Mikotoba home">
          <span className="wordmark__ja" lang="ja">みことば</span>
          <span className="wordmark__en">Mikotoba</span>
        </NavLink>
        <nav className="nav" aria-label="Main">
          {NAV.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className="nav__link">
              <span>{label}</span>
              {label === 'Today' && due > 0 && <span className="nav__count" aria-label={`${due} reviews due`}>{due}</span>}
            </NavLink>
          ))}
        </nav>
      </header>
      <main id="main" className="main"><Outlet /></main>
    </div>
  )
}

export default function App() {
  useEffect(() => {
    void autoBackupIfNeeded(Date.now())
  }, [])
  return (
    <SettingsProvider>
      <HashRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<TodayPage />} />
            <Route path="learn" element={<LearnPage />} />
            <Route path="learn/:id" element={<LessonPage />} />
            <Route path="review" element={<ReviewPage />} />
            <Route path="bible" element={<BiblePage />} />
            <Route path="bible/:book/:chapter" element={<BiblePage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="memorize/:passageId/:lang" element={<MemorizePage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<div className="page"><h1>Page not found</h1></div>} />
          </Route>
        </Routes>
      </HashRouter>
    </SettingsProvider>
  )
}
