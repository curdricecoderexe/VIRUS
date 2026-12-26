import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'
import { patch } from '../services/api'
import { loadOrCreateKeypair } from '../features/chat/crypto'

const SocketContext = createContext(null)

/**
 * Connects once authenticated (mounted in AppLayout, which only ever renders
 * behind ProtectedRoute). Also bootstraps this account's E2E chat keypair —
 * generates + persists one locally and uploads the public half — the first
 * time it notices `user.chatPublicKey` is empty.
 */
export function SocketProvider({ children }) {
  const { user, isAuthed, setUser } = useAuth()
  const [socket, setSocket] = useState(null)
  const bootstrapping = useRef(false)

  useEffect(() => {
    if (!isAuthed || !user?.id) return undefined

    const s = io({ path: '/api/socket.io', withCredentials: true })
    setSocket(s)
    return () => {
      s.disconnect()
      setSocket(null)
    }
  }, [isAuthed, user?.id])

  useEffect(() => {
    if (!isAuthed || !user?.id || user.chatPublicKey || bootstrapping.current) return
    bootstrapping.current = true
    const kp = loadOrCreateKeypair(user.id)
    patch('/users/me/chat-key', { chatPublicKey: kp.publicKey })
      .then((data) => {
        if (data?.user) setUser(data.user)
      })
      .catch(() => {
        bootstrapping.current = false
      })
  }, [isAuthed, user, setUser])

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
}

/** The live socket instance, or null before it connects / while signed out. */
export function useSocket() {
  return useContext(SocketContext)
}
