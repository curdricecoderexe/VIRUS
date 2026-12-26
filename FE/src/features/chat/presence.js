import { useEffect, useRef, useState } from 'react'
import { useSocket } from '../../context/SocketContext'

/** Set of my connections' user ids that are online right now (live). */
export function useOnline() {
  const socket = useSocket()
  const [online, setOnline] = useState(() => new Set())
  useEffect(() => {
    if (!socket) return undefined
    const load = () => socket.emit('presence:list', (ids) => setOnline(new Set(ids || [])))
    const onUpdate = ({ userId, online: on }) =>
      setOnline((prev) => {
        const next = new Set(prev)
        if (on) next.add(userId)
        else next.delete(userId)
        return next
      })
    if (socket.connected) load()
    socket.on('connect', load)
    socket.on('presence:update', onUpdate)
    return () => {
      socket.off('connect', load)
      socket.off('presence:update', onUpdate)
    }
  }, [socket])
  return online
}

/** Peer typing indicator for one conversation, plus a throttled notifier. */
export function useTyping(conversationId, myId) {
  const socket = useSocket()
  const [peerTyping, setPeerTyping] = useState(false)
  const timer = useRef(null)
  const last = useRef(0)
  useEffect(() => {
    if (!socket || !conversationId) return undefined
    const on = (e) => {
      if (e.conversationId !== conversationId || e.userId === myId) return
      setPeerTyping(e.typing)
      clearTimeout(timer.current)
      if (e.typing) timer.current = setTimeout(() => setPeerTyping(false), 4000)
    }
    socket.on('typing', on)
    return () => {
      socket.off('typing', on)
      clearTimeout(timer.current)
      setPeerTyping(false)
    }
  }, [socket, conversationId, myId])
  const notify = (typing) => {
    if (!socket || !conversationId) return
    const now = Date.now()
    if (typing && now - last.current < 1500) return
    last.current = typing ? now : 0
    socket.emit('typing', { conversationId, typing })
  }
  return { peerTyping, notify }
}
