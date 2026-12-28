import { motion } from 'framer-motion'
import { MapPin, Clock, CheckCircle2, Building2, Sparkles, Lock, ArrowUpRight } from 'lucide-react'
import MatchScore from './MatchScore'
import AiSummaryHighlight from './AiSummaryHighlight'
import { getEmployeeAiSummaryText } from '../utils/aiEvaluation'
import { getSemanticMatchSnippet } from '../utils/semanticVectorMock'

export function Identity({ employee }) {
  const hue = [201, 233, 269, 321][employee.id % 4]
  return (
    <div className="identity">
      <div className="monogram" style={{ '--hue': hue }} aria-hidden="true">
        {employee.name.slice(0, 1)}
      </div>
      <div>
        <h3>
          {employee.name}
          <span>{employee.level} 级</span>
        </h3>
        <div className="metadata">
          <span>
            <Building2 />
            {employee.bu_cname}
          </span>
          <span>
            <MapPin />
            {employee.location}
          </span>
          <span>
            <Clock />
            司龄 {employee.tenure} 年
          </span>
        </div>
      </div>
    </div>
  )
}

export default function TalentCard({ employee, index, onClick, semanticHighlightPhrases }) {
  const locked = employee.hasPermission === false
  const hasSemantic = employee.matchDetails.some((t) => t.type === 'semantic')
  const labels = employee.matchDetails
    .filter((t) => t.type === 'semantic' && t.matched)
    .map((m) => m.label)
  const text = getEmployeeAiSummaryText(employee)
  const snippet =
    (labels.length && getSemanticMatchSnippet(text, labels)) ||
    employee.aiEvaluation?.currentResponsibilities ||
    text
  return (
    <motion.article
      className={'match-card' + (locked ? ' locked' : '')}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index, 4) * 0.04 }}
    >
      <div className="match-top">
        {locked ? (
          <div className="identity">
            <div className="monogram">
              <Lock />
            </div>
            <div>
              <h3>受限档案</h3>
              <div className="metadata">
                <span>
                  <Building2 />
                  {employee.bu_cname}
                </span>
                <span>
                  <MapPin />
                  {employee.location}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <Identity employee={employee} />
        )}
        {hasSemantic ? (
          <MatchScore score={employee.score} />
        ) : (
          <span className="filter-match">
            <CheckCircle2 />
            符合筛选
          </span>
        )}
      </div>
      {locked ? (
        <div className="restricted">
          <span>当前权限无法查看该员工的详细资料</span>
          <a
            href={
              'mailto:' +
              employee.bpContact +
              '?subject=' +
              encodeURIComponent('联系OTD解锁（工号 ' + employee.emp_code + '）')
            }
          >
            联系 OTD <ArrowUpRight />
          </a>
        </div>
      ) : (
        <>
          {snippet && (
            <AiSummaryHighlight
              text={snippet}
              phrases={semanticHighlightPhrases}
              lineClamp={2}
              className="snippet"
            />
          )}
          <footer>
            <div>
              {labels.length > 0 ? (
                <>
                  <Sparkles />
                  {labels.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </>
              ) : (
                <small>{employee.pstn_sqnc_name}</small>
              )}
            </div>
            <button onClick={onClick} aria-label={'查看' + employee.name + '的档案'}>
              查看档案
              <ArrowUpRight />
            </button>
          </footer>
        </>
      )}
    </motion.article>
  )
}
