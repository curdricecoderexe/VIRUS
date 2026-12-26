import { useEffect, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, getList, post } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { decryptMessage, encryptMessage, getStoredKeypair } from './crypto'

export function useConversations() {
  const { user } = useAuth()
  const query = useQuery({
    queryKey: ['conversations'],
    queryFn: () => get('/conversations'),
    enabled: !!user,
  })
  return { items: query.data?.conversations ?? [], isLoading: query.isLoading }
}

export function useStartConversation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (peerUserId) => post('/conversations', { peerUserId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  })
}

function peerOf(conversation, myId) {
  return conversation?.participants?.find((p) => p.id !== myId) ?? null
}

/**
 * Decrypts every message client-side using the peer's public key (resolved
 * from the conversation) + my own locally-stored private key — including my
 * own sent messages, which works because X25519 ECDH is symmetric (see
 * features/chat/crypto.js).
 */
export function useMessages(conversation) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const socket = useSocket()
  const conversationId = conversation?.id
  const peer = peerOf(conversation, user?.id)
  const myKeypair = user?.id ? getStoredKeypair(user.id) : null

  const query = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => getList(`/conversations/${conversationId}/messages`, { limit: 100 }),
    enabled: !!conversationId,
  })

  const items = useMemo(() => {
    const raw = query.data?.messages ?? []
    if (!peer?.chatPublicKey || !myKeypair) return raw.map((m) => ({ ...m, text: null }))
    return raw.map((m) => ({
      ...m,
      mine: m.sender === user.id,
      text: decryptMessage(m.ciphertext, m.nonce, peer.chatPublicKey, myKeypair.secretKey),
    }))
  }, [query.data, peer, myKeypair, user])

  useEffect(() => {
    if (!socket || !conversationId) return undefined
    socket.emit('conversation:join', conversationId)

    const onNew = (msg) => {
      if (String(msg.conversation) !== String(conversationId)) return
      qc.setQueryData(['messages', conversationId], (old) => {
        if (!old) return old
        if (old.messages.some((m) => m.id === msg.id)) return old
        return { ...old, messages: [...old.messages, msg] }
      })
      qc.invalidateQueries({ queryKey: ['conversations'] })
    }
    socket.on('message:new', onNew)

    return () => {
      socket.emit('conversation:leave', conversationId)
      socket.off('message:new', onNew)
    }
  }, [socket, conversationId, qc])

  const send = useMutation({
    mutationFn: (text) => {
      const { ciphertext, nonce } = encryptMessage(text, peer.chatPublicKey, myKeypair.secretKey)
      return post(`/conversations/${conversationId}/messages`, { ciphertext, nonce })
    },
    onSuccess: (msg) => {
      qc.setQueryData(['messages', conversationId], (old) => {
        if (!old) return old
        if (old.messages.some((m) => m.id === msg.id)) return old
        return { ...old, messages: [...old.messages, msg] }
      })
    },
  })

  return {
    items,
    isLoading: query.isLoading,
    peer,
    send: send.mutateAsync,
    sending: send.isPending,
    canSend: !!(peer?.chatPublicKey && myKeypair),
  }
}
