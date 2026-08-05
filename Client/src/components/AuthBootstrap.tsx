import { useEffect } from 'react'
import { useAppDispatch } from '@/store/hooks'
import { clearAuth, setAuthSession } from '@/features/auth/slice'
import { clearAuthSession, fetchAuthMe, loadAuthSession, saveAuthSession } from '@/services/googleAuth'

/** Hydrate JWT session from localStorage and refresh /auth/me. */
export function AuthBootstrap() {
  const dispatch = useAppDispatch()

  useEffect(() => {
    const session = loadAuthSession()
    if (!session) return

    dispatch(setAuthSession(session))

    void fetchAuthMe(session.token)
      .then((user) => {
        const next = { token: session.token, user }
        saveAuthSession(next)
        dispatch(setAuthSession(next))
      })
      .catch(() => {
        clearAuthSession()
        dispatch(clearAuth())
      })
  }, [dispatch])

  return null
}
