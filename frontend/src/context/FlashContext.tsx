import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

export type FlashType = 'success' | 'error' | 'warning'

export interface FlashMessage {
  id: number
  type: FlashType
  text: string
}

interface FlashContextValue {
  messages: FlashMessage[]
  flash: (type: FlashType, text: string) => void
  dismiss: (id: number) => void
}

const FlashContext = createContext<FlashContextValue | null>(null)

let nextId = 1

export function FlashProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<FlashMessage[]>([])

  const dismiss = useCallback((id: number) => {
    setMessages((m) => m.filter((x) => x.id !== id))
  }, [])

  const flash = useCallback((type: FlashType, text: string) => {
    const id = nextId++
    setMessages((m) => [...m, { id, type, text }])
    window.setTimeout(() => dismiss(id), 5000)
  }, [dismiss])

  return (
    <FlashContext.Provider value={{ messages, flash, dismiss }}>
      {children}
    </FlashContext.Provider>
  )
}

export function useFlash() {
  const ctx = useContext(FlashContext)
  if (!ctx) throw new Error('useFlash must be used within FlashProvider')
  return ctx
}
