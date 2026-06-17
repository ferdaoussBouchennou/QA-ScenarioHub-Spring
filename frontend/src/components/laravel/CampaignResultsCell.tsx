interface Props {
  totalCases: number
  executed: number
  passed: number
}

/** Anneau de progression + compteurs — comme admin/campaigns/index.blade.php */
export function CampaignResultsCell({ totalCases, executed, passed }: Props) {
  if (totalCases <= 0) {
    return <span className="text-gray-400 text-xs">--</span>
  }

  const successRate = executed > 0 ? Math.round((passed / executed) * 100) : 0
  const failed = executed - passed
  const circumference = 100.53
  const dash = successRate * 0.01 * circumference

  return (
    <div className="flex items-center">
      <div className="w-10 h-10 relative mr-2 flex-shrink-0">
        <svg className="w-full h-full" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="16" fill="none" className="stroke-gray-200" strokeWidth="2" />
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            className="stroke-green-500"
            strokeWidth="2"
            strokeDasharray={`${dash} ${circumference}`}
            strokeLinecap="round"
            transform="rotate(-90 18 18)"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-gray-700">
          {successRate}%
        </div>
      </div>
      <div>
        <div className="flex items-center text-[10px] text-gray-600">
          <div className="w-2 h-2 bg-green-500 rounded-full mr-1" />
          {passed} passés
        </div>
        <div className="flex items-center text-[10px] text-gray-600">
          <div className="w-2 h-2 bg-red-500 rounded-full mr-1" />
          {failed} échoués
        </div>
      </div>
    </div>
  )
}
