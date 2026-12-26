import { useEffect, useRef, useState } from 'react'

interface CountdownProps {
  expiresAt: string
  onExpire?: () => void
  className?: string
}

export function Countdown({ expiresAt, onExpire, className = '' }: CountdownProps) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, new Date(expiresAt).getTime() - Date.now()),
  )
  const firedRef = useRef(false)
  const onExpireRef = useRef(onExpire)
  onExpireRef.current = onExpire

  useEffect(() => {
    firedRef.current = false
    const update = () => {
      const next = Math.max(0, new Date(expiresAt).getTime() - Date.now())
      setRemaining(next)
      if (next <= 0 && !firedRef.current) {
        firedRef.current = true
        onExpireRef.current?.()
      }
    }
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [expiresAt])

  const totalSeconds = Math.ceil(remaining / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  const expired = remaining <= 0

  return (
    <span
      className={`font-mono text-sm font-semibold tabular-nums ${
        expired ? 'text-rose-600' : 'text-ink'
      } ${className}`}
    >
      {expired ? 'Đã hết hạn' : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`}
    </span>
  )
}
