import { Outlet, Link } from 'react-router-dom'
import { AuthModal } from './AuthModal'
import { Header } from './Header'

export function Layout() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <Header />
      <main>
        <Outlet />
      </main>
      <footer className="border-t border-stone-200/80 bg-white/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <span className="font-display font-bold text-ink">SeatLock</span>
            <span className="mx-2 text-stone-300">·</span>
            Chỗ ngồi tốt, không bao giờ bán hai lần.
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link to="/" className="transition hover:text-ink">
              Sự kiện
            </Link>
            <Link to="/bookings" className="transition hover:text-ink">
              Vé của tôi
            </Link>
            <span className="text-stone-400">Redis hold · JWT · PostgreSQL</span>
          </div>
        </div>
      </footer>
      <AuthModal />
    </div>
  )
}
