import { useCallback, useState } from 'react'
import { create } from 'zustand'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, post } from '../../services/api'

/** Global open/close state so the Topbar, command palette and a hotkey can all toggle the panel. */
export const useAssistantUI = create((set) => ({
  open: false,
  seed: '',
  openAssistant: (seed = '') => set({ open: true, seed }),
  closeAssistant: () => set({ open: false, seed: '' }),
  toggleAssistant: () => set((s) => ({ open: !s.open, seed: '' })),
}))

export function useBriefing() {
  return useQuery({
    queryKey: ['assistant', 'briefing'],
    queryFn: () => get('/assistant/briefing'),
    staleTime: 5 * 60 * 1000,
  })
}

export function useSuggestions(enabled = true) {
  return useQuery({
    queryKey: ['assistant', 'suggestions'],
    queryFn: () => get('/assistant/suggestions'),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Conversation state + send. History is kept client-side and replayed to the
 * server each turn (the backend is stateless). After any tool action we blow
 * away the query cache so every page reflects the change.
 */
export function useAssistantChat() {
  const qc = useQueryClient()
  const [messages, setMessages] = useState([])

  const send = useMutation({
    mutationFn: (message) =>
      post('/assistant/chat', {
        message,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    onMutate: (message) => {
      setMessages((m) => [...m, { role: 'user', content: message }])
    },
    onSuccess: (data) => {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: data.reply, actions: data.actions || [], provider: data.provider },
      ])
      if (data.actions?.some((a) => a.ok)) {
        qc.invalidateQueries() // a tool changed something — refresh everything
      }
    },
    onError: (err) => {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: err.message || 'Something went wrong.', error: true },
      ])
    },
  })

  const reset = useCallback(() => setMessages([]), [])

  return {
    messages,
    send: send.mutate,
    sending: send.isPending,
    reset,
    lastReply: messages.filter((m) => m.role === 'assistant').at(-1)?.content || '',
  }
}
