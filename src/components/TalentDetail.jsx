import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Identity } from './TalentCard'
import { AiEvaluationSection } from './AiTalentPresentation'
import WorkNetwork from './WorkNetwork'
import { AI_EVALUATION_SECTIONS, getEmployeeAiSummaryText } from '../utils/aiEvaluation'
import { buildWorkNetwork } from '../utils/workNetwork'
import AiSummaryHighlight from './AiSummaryHighlight'

export default function TalentDetail({ employee, semanticHighlightPhrases }) {
  const sections = AI_EVALUATION_SECTIONS.filter((s) => employee.aiEvaluation?.[s.key])
  const [active, setActive] = useState(sections[0]?.key)
  return (
    <div className="panel-body profile">
      <Identity employee={employee} />
      <div className="skills">
        {employee.tags.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
      <section className="overview">
        <h3>
          <Sparkles /> AI 人才卡
        </h3>
        {active ? (
          <>
            <div className="profile-sections" role="group" aria-label="人才卡内容">
              {sections.map(({ key, label }) => (
                <button key={key} aria-pressed={key === active} onClick={() => setActive(key)}>
                  {label}
                </button>
              ))}
            </div>
            <AiEvaluationSection
              key={active}
              sectionKey={active}
              text={employee.aiEvaluation[active]}
              phrases={semanticHighlightPhrases}
            />
          </>
        ) : (
          <AiSummaryHighlight
            text={getEmployeeAiSummaryText(employee)}
            lineClamp={0}
            phrases={semanticHighlightPhrases}
          />
        )}
      </section>
      <WorkNetwork network={buildWorkNetwork(employee)} centerName={employee.name} seed={employee.id} />
    </div>
  )
}
