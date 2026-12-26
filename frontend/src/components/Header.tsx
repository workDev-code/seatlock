import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export function Header() {
  const { user, isAuthenticated, isAdmin, openAuth, logout } = useAuth()

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-white text-ink shadow-sm ring-1 ring-black/5' : 'text-stone-600 hover:bg-white/70 hover:text-ink'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-cream/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5" aria-label="SeatLock trang chủ">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-white shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M7 7.5h10a2 2 0 0 1 2 2v1.2a2.3 2.3 0 0 0 0 4.6v1.2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-1.2a2.3 2.3 0 0 0 0-4.6V9.5a2 2 0 0 1 2-2Z" />
              <path d="M9.5 9v6M14.5 9v6" strokeLinecap="round" />
            </svg>
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-ink">SeatLock</span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-stone-200/80 bg-stone-50/70 p-1 md:flex">
          <NavLink to="/" end className={navClass}>
            Sự kiện
          </NavLink>
          <NavLink to="/bookings" className={navClass}>
            Vé của tôi
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <div className="hidden items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 sm:flex">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-coral/10 text-xs font-bold text-coral">
                  {user?.email.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[150px] truncate text-xs font-medium text-stone-700">{user?.email}</span>
                {isAdmin && (
                  <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                    Admin
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-full px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-white hover:text-ink"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coral"
            >
              Đăng nhập
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
