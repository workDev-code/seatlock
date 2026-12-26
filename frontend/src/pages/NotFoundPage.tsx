import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="font-display text-7xl font-extrabold text-coral">404</p>
      <h1 className="mt-4 font-display text-3xl font-extrabold text-ink">Trang này không tồn tại</h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-500">
        Có thể đường dẫn đã thay đổi hoặc sự kiện bạn tìm không còn nữa.
      </p>
      <Link to="/" className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-coral">
        Về trang chủ
      </Link>
    </div>
  )
}
