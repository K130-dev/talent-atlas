export type Employee = {
  id: number
  restricted?: false
  code: string
  name: string
  alias: string
  portrait: number
  title: string
  track: string
  level: number
  org: string
  dept: string
  team: string
  city: string
  degree: string
  overseas: boolean
  source: string
  hired: string
  tenure: number
  tags: string[]
  summary: string
  mainWork: string
  strengths: string
  weaknesses: string
  projects: string[]
  reviews: string[]
  feedback: string
  promotions: string[]
}

export type Restricted = Pick<Employee, 'id' | 'org' | 'city' | 'tags'> & {
  restricted: true
  contact: string
}
export type Person = Employee | Restricted

export type Field =
  'discipline' | 'level' | 'tenure' | 'track' | 'org' | 'city' | 'degree' | 'source' | 'overseas'
export type Filters = Partial<Record<Field, string[]>>
export type Search = { text: string; filters: Filters; visibleOnly: boolean }
export type Condition = { field: Field | 'term'; value: string; label: string }
export type Match = {
  term: string
  phrase: string
  source: string
  text: string
}
export type Hit = { person: Person; matches: Match[]; unmatched: string[]; score: number | null }
export type Sort = '综合排序' | '职级从高到低' | '司龄从长到短' | '姓名拼音顺序'
