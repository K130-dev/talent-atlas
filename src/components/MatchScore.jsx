import { motion } from 'framer-motion'

function getMatchQuality(score) {
  if (score >= 90) return '完美匹配'
  if (score >= 75) return '高度匹配'
  if (score >= 60) return '良好匹配'
  if (score >= 45) return '一般匹配'
  return '弱匹配'
}

export default function MatchScore({ score }) {
  const length = 2 * Math.PI * 19
  return (
    <div className="score" data-high={score >= 75}>
      <span>{getMatchQuality(score)}</span>
      <b>
        <svg viewBox="0 0 42 42" aria-hidden="true">
          <circle cx="21" cy="21" r="19" fill="none" stroke="var(--line)" strokeWidth="3" />
          <motion.circle
            cx="21"
            cy="21"
            r="19"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={length}
            initial={{ strokeDashoffset: length }}
            animate={{ strokeDashoffset: length * (1 - score / 100) }}
            transition={{ duration: 0.55 }}
          />
        </svg>
        {score}
      </b>
    </div>
  )
}
