import { useEffect, useState } from 'react'
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from './stores'

// Use throughout your app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch = () => useDispatch<AppDispatch>()
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

export function useUnreadNotificationCount(userId?: string) {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!userId) return
    let cancelled = false

    const updateCount = async () => {
      if (document.hidden) return
      try {
        const res = await fetch(`/api/notifications?userId=${encodeURIComponent(userId)}`)
        if (res.ok && !cancelled) {
          const data = await res.json()
          if (data.success && Array.isArray(data.notifications)) {
            const count = data.notifications.filter(
              (n: any) => n.status === 'pending' || n.status === 'unread' || !n.status
            ).length
            setUnreadCount(count)
          }
        }
      } catch {}
    }

    updateCount()

    const onUnreadUpdate = (e: any) => {
      if (typeof e.detail?.count === 'number') {
        setUnreadCount(e.detail.count)
      } else if (e.detail?.refresh) {
        updateCount()
      }
    }
    window.addEventListener('skyoffice_unread_count_updated', onUnreadUpdate)
    const timer = setInterval(updateCount, 5000)
    return () => {
      cancelled = true
      window.removeEventListener('skyoffice_unread_count_updated', onUnreadUpdate)
      clearInterval(timer)
    }
  }, [userId])

  return [unreadCount, setUnreadCount] as const
}
