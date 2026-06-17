import { useEffect, useRef } from 'react'

interface ConfirmModalProps {
  isOpen: boolean
  title: string
  message: React.ReactNode
  warningText?: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  warningText = 'Cette action est irréversible.',
  confirmText = 'Supprimer définitivement',
  cancelText = 'Annuler',
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div 
        ref={modalRef}
        className="relative mx-auto p-5 border w-full max-w-md shadow-lg rounded-lg bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h5 className="text-lg font-semibold text-red-600 flex items-center m-0">
            <i className="fas fa-exclamation-triangle mr-2"></i>
            {title}
          </h5>
          <button
            type="button"
            className="text-gray-400 hover:text-gray-600 bg-transparent border-0 cursor-pointer"
            onClick={onClose}
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
        
        <div className="mb-4">
          <div className="text-gray-700">{message}</div>
          {warningText && (
            <div className="mt-3 p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
              <div className="flex">
                <i className="fas fa-exclamation-triangle text-yellow-400 mr-2 mt-0.5"></i>
                <p className="text-sm text-yellow-700 m-0">{warningText}</p>
              </div>
            </div>
          )}
        </div>
        
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg transition-colors duration-200 border-0 cursor-pointer"
            onClick={onClose}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200 flex items-center border-0 cursor-pointer"
            onClick={onConfirm}
          >
            <i className="fas fa-trash mr-2"></i>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
