import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { chatbotApi } from '../api/services'
import { LaravelPageShell } from '../components/laravel/LaravelPageShell'
import { useAuth } from '../context/AuthContext'

interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  text: string
  time: string
}

function nowTime() {
  return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

function roleExamples(role: string) {
  if (role === 'ADMIN') {
    return ['Comment créer un nouveau projet ?', 'Gérer les permissions utilisateur', 'Analyser les métriques QA']
  }
  if (role === 'MANAGER') {
    return ['Assigner des tests à l\'équipe', 'Suivre les campagnes de test', 'Générer des rapports']
  }
  return ['Créer un scénario de test', 'Signaler un bug', 'Bonnes pratiques QA']
}

export function ChatbotPage() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatbotApi.suggestions().then(setSuggestions).catch(() => setSuggestions([]))
    setMessages([
      {
        id: 'welcome',
        role: 'bot',
        text: `Bonjour ${user?.name ?? ''} ! Je suis votre assistant QA pour QA-ScenarioHub. Comment puis-je vous aider aujourd'hui ?`,
        time: nowTime(),
      },
    ])
  }, [user?.name])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(text: string) {
    const q = text.trim()
    if (!q || loading) return
    setInput('')
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: q, time: nowTime() }
    setMessages((m) => [...m, userMsg])
    setLoading(true)
    try {
      const answer = await chatbotApi.ask(q)
      setMessages((m) => [
        ...m,
        { id: `b-${Date.now()}`, role: 'bot', text: answer, time: nowTime() },
      ])
    } catch {
      setMessages((m) => [
        ...m,
        {
          id: `e-${Date.now()}`,
          role: 'bot',
          text: 'Désolé, une erreur est survenue. Vérifiez la clé API Gemini ou réessayez.',
          time: nowTime(),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    sendMessage(input)
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
    if (e.key === 'Escape') setInput('')
  }

  function clearChat() {
    setMessages([
      {
        id: 'welcome',
        role: 'bot',
        text: 'Historique effacé. Comment puis-je vous aider ?',
        time: nowTime(),
      },
    ])
  }

  const examples = roleExamples(user?.role ?? 'TESTEUR_JUNIOR')

  return (
    <LaravelPageShell>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-lg text-gray-800 flex items-center m-0">
          <i className="fas fa-robot text-blue-500 mr-2" />
          Assistant QA — {user?.role === 'ADMIN' ? 'Admin' : user?.role === 'MANAGER' ? 'Manager' : 'Testeur'}
        </h2>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full mr-1.5 animate-pulse" />
            En ligne
          </span>
          <button type="button" onClick={clearChat} className="text-gray-500 hover:text-red-600 border-0 bg-transparent cursor-pointer" title="Vider l'historique">
            <i className="fas fa-trash-alt" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <div className="xl:col-span-1 order-2 xl:order-1">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 sticky top-4 p-3">
            <h3 className="font-medium text-sm text-gray-900 flex items-center mb-3">
              <i className="fas fa-lightbulb text-yellow-500 mr-1.5" />
              Aide rapide
            </h3>
            <h4 className="text-xs font-medium text-gray-700 mb-2">Exemples :</h4>
            <div className="space-y-1 mb-3">
              {examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className="w-full text-left text-xs text-gray-600 bg-gray-50 p-2 rounded border-0 cursor-pointer hover:bg-gray-100"
                  onClick={() => sendMessage(ex)}
                >
                  • {ex}
                </button>
              ))}
            </div>
            <div className="border-t pt-2 text-xs text-gray-600">
              <div>
                <kbd className="px-1 py-0.5 bg-gray-100 rounded">Enter</kbd> Envoyer
              </div>
              <div className="mt-1">
                <kbd className="px-1 py-0.5 bg-gray-100 rounded">Shift+Enter</kbd> Nouvelle ligne
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-4 order-1 xl:order-2">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col" style={{ minHeight: 'calc(100vh - 200px)' }}>
            <div className="flex items-center justify-between p-3 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-800 to-purple-800 text-white flex items-center justify-center mr-2">
                  <i className="fas fa-robot text-xs" />
                </div>
                <div>
                  <h4 className="font-medium text-sm text-gray-900 m-0">Assistant QA</h4>
                  <p className="text-xs text-gray-600 m-0">{loading ? 'Réflexion...' : 'Prêt à vous aider'}</p>
                </div>
              </div>
              <span className="text-xs text-gray-500">{messages.length} messages</span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 bg-gradient-to-b from-gray-50/50 to-white min-h-[300px]">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex mb-4 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                  {msg.role === 'bot' && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-800 to-purple-800 text-white flex items-center justify-center mr-2 shrink-0">
                      <i className="fas fa-robot text-xs" />
                    </div>
                  )}
                  <div className={`max-w-[80%] ${msg.role === 'user' ? 'text-right' : ''}`}>
                    <div
                      className={`p-3 rounded-2xl shadow-sm text-sm whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-blue-800 text-white rounded-tr-md'
                          : 'bg-white border border-gray-200 text-gray-800 rounded-tl-md'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      <i className="fas fa-clock mr-1" />
                      {msg.time}
                    </div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex mb-4">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-800 to-purple-800 text-white flex items-center justify-center mr-2">
                    <i className="fas fa-robot text-xs" />
                  </div>
                  <div className="bg-white border border-gray-200 p-3 rounded-2xl text-sm text-gray-500">
                    <i className="fas fa-spinner fa-spin mr-2" />
                    Réponse en cours...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {suggestions.length > 0 && (
              <div className="border-t border-gray-100 p-2 bg-gray-50/50 flex flex-wrap gap-1">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="text-xs px-2 py-1 bg-white border border-gray-200 rounded-full cursor-pointer hover:bg-blue-50"
                    onClick={() => sendMessage(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={onSubmit} className="p-3 border-t flex gap-2 items-end">
              <textarea
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none"
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Posez votre question..."
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2 bg-gradient-to-r from-blue-800 to-purple-800 text-white rounded-lg border-0 cursor-pointer disabled:opacity-50"
              >
                <i className="fas fa-paper-plane" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
