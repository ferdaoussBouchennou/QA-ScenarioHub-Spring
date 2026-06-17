import { useFlash } from '../context/FlashContext'

const styles: Record<string, { box: string; icon: string; btn: string }> = {
  success: {
    box: 'bg-green-100 border-l-4 border-green-500 text-green-700',
    icon: 'fa-check-circle',
    btn: 'text-green-700 hover:text-green-900',
  },
  error: {
    box: 'bg-red-100 border-l-4 border-red-500 text-red-700',
    icon: 'fa-exclamation-circle',
    btn: 'text-red-700 hover:text-red-900',
  },
  warning: {
    box: 'bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700',
    icon: 'fa-exclamation-circle',
    btn: 'text-yellow-700 hover:text-yellow-900',
  },
}

export function FlashAlerts() {
  const { messages, dismiss } = useFlash()
  if (messages.length === 0) return null

  return (
    <>
      {messages.map((m) => {
        const s = styles[m.type]
        return (
          <div
            key={m.id}
            className={`${s.box} p-4 mx-10 my-5 rounded flex items-center alert-modern`}
            role="alert"
          >
            <i className={`fas ${s.icon} mr-2`} />
            <div className="flex-1">{m.text}</div>
            <button
              type="button"
              className={`ml-auto border-0 bg-transparent cursor-pointer ${s.btn}`}
              onClick={() => dismiss(m.id)}
              aria-label="Fermer"
            >
              <i className="fas fa-times" />
            </button>
          </div>
        )
      })}
    </>
  )
}
