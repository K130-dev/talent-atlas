import { SearchX } from 'lucide-react'
import TalentCard from './TalentCard'

export default function ResultList({ results, onSelect, semanticHighlightPhrases }) {
  if (!results.length)
    return (
      <div className="empty">
        <SearchX />
        <h3>没有匹配的人才</h3>
        <p>试试减少筛选条件，或更换技能和项目关键词。</p>
      </div>
    )
  return (
    <div className="cards">
      {results.map((employee, index) => (
        <TalentCard
          key={employee.id}
          employee={employee}
          index={index}
          onClick={() => onSelect(employee)}
          semanticHighlightPhrases={semanticHighlightPhrases}
        />
      ))}
    </div>
  )
}
