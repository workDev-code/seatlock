import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'

export function AuthModal() {
  const { authModal, closeAuth, login, register, openAuth } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!authModal.open) return
    setEmail('')
    setPassword('')
    setError(null)
  }, [authModal.open])

  useEffect(() => {
    if (!authModal.open) return
    setError(null)
    setPassword('')
  }, [authModal.mode])

  useEffect(() => {
    if (!authModal.open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAuth()
    }
    document.addEventListener('keydown', handleKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
    }
  }, [authModal.open, closeAuth])

  if (!authModal.open) return null

  const isLogin = authModal.mode === 'login'

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (isLogin) {
        await login(email, password)
      } else {
        await register(email, password)
      }
      closeAuth()
      authModal.onSuccess?.()
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.errors?.map((item) => item.message).join(' · ') || err.detail || err.title || 'Có lỗi xảy ra')
      } else if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Không thể xác thực. Vui lòng thử lại.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 px-4 py-8 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeAuth()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md overflow-hidden rounded-[28px] bg-white shadow-2xl ring-1 ring-black/5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-coral">SeatLock</p>
            <h2 id="auth-modal-title" className="mt-1 font-display text-2xl font-bold text-ink">
              {isLogin ? 'Chào mừng trở lại' : 'Tạo tài khoản'}
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              {isLogin
                ? 'Đăng nhập để giữ ghế và hoàn tất đặt vé.'
                : 'Chỉ mất vài giây để bắt đầu đặt vé an toàn.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuth}
            className="grid h-9 w-9 place-items-center rounded-full text-stone-400 transition hover:bg-stone-100 hover:text-ink"
            aria-label="Đóng"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6">
          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-stone-700">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ban@example.com"
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-coral focus:bg-white focus:ring-4 focus:ring-coral/10"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium text-stone-700">
              Mật khẩu
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              required
              minLength={isLogin ? undefined : 8}
              maxLength={72}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isLogin ? 'Nhập mật khẩu' : 'Ít nhất 8 ký tự'}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-coral focus:bg-white focus:ring-4 focus:ring-coral/10"
            />
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-ink px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-coral disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Đang xử lý...' : isLogin ? 'Đăng nhập' : 'Đăng ký & đăng nhập'}
          </button>
        </form>

        <div className="border-t border-stone-100 px-6 py-4 text-center text-sm text-stone-500">
          {isLogin ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
          <button
            type="button"
            onClick={() => {
              const nextMode = isLogin ? 'register' : 'login'
              openAuth(nextMode, authModal.onSuccess)
            }}
            className="font-semibold text-coral transition hover:text-ink"
          >
            {isLogin ? 'Đăng ký ngay' : 'Đăng nhập'}
          </button>
        </div>
      </div>
    </div>
  )
}
