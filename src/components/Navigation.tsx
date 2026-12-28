import {
  Bookmark,
  ChevronDown,
  CircleHelp,
  Orbit,
  Users,
  History,
  Search as SearchIcon,
  X,
} from 'lucide-react'
import type { Search } from '../domain/types.ts'
import { filterConditions } from '../domain/search.ts'
import { Panel, Portrait } from './Shared.tsx'

export type Section = 'discover' | 'library' | 'saved'
export type Overlay = 'history' | 'help' | 'account' | 'filter' | 'comparison'

export function Navigation({
  section,
  navigate,
  open,
  savedCount,
}: {
  section: Section
  navigate: (section: Section) => void
  open: (option: Overlay) => void
  savedCount: number
}) {
  return (
    <header className="site-header">
      <div className="container">
        <button className="brand" onClick={() => navigate('discover')}>
          <img src="/favicon.svg" alt="" />
          Talent Atlas
        </button>
        <nav aria-label="主导航">
          <button
            aria-current={section === 'discover' ? 'page' : undefined}
            onClick={() => navigate('discover')}
          >
            <Orbit />
            人才星云
          </button>
          <button
            aria-current={section === 'library' ? 'page' : undefined}
            onClick={() => navigate('library')}
          >
            <Users />
            人才库
          </button>
          <button
            aria-current={section === 'saved' ? 'page' : undefined}
            onClick={() => navigate('saved')}
          >
            <Bookmark />
            我的收藏{savedCount > 0 && <small>{savedCount}</small>}
          </button>
        </nav>
        <div className="utilities">
          <button
            className="icon"
            onClick={() => open('history')}
            title="搜索历史"
            aria-label="搜索历史"
          >
            <History />
          </button>
          <button aria-label="使用帮助" title="使用帮助" className="icon" onClick={() => open('help')}>
            <CircleHelp />
          </button>
          <button className="account" aria-label="演示账号" onClick={() => open('account')}>
            <Portrait index={11} />
            <span>林悦</span>
            <ChevronDown />
          </button>
        </div>
      </div>
    </header>
  )
}

export function HistoryPanel({
  items,
  update,
  replay,
  close,
}: {
  items: Search[]
  update: (items: Search[]) => void
  replay: (search: Search) => void
  close: () => void
}) {
  return (
    <Panel
      title="搜索历史"
      close={close}
      footer={
        items.length > 0 && (
          <button className="secondary" onClick={() => update([])}>
            清空历史
          </button>
        )
      }
    >
      {items.length > 0 ? (
        <div className="history">
          <p className="hint">最近 20 次提交的搜索，仅保存在本机浏览器中。</p>
          {items.map((search, i) => (
            <div key={i}>
              <button onClick={() => replay(search)}>
                <SearchIcon />
                <span>
                  {[
                    search.text,
                    ...filterConditions(search.filters).map((c) => c.label),
                    search.visibleOnly ? '仅看权限内' : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </button>
              <button
                className="icon"
                aria-label="删除记录"
                onClick={() => update(items.filter((_, n) => i !== n))}
              >
                <X />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">
          <History />
          <h3>暂无搜索记录</h3>
          <p>提交搜索或应用筛选后，可以在这里再次查找。</p>
        </div>
      )}
    </Panel>
  )
}

export function InfoPanel({ account, close }: { account: boolean; close: () => void }) {
  return (
    <Panel kind="modal" title={account ? '当前账号' : '使用帮助'} close={close}>
      {account ? (
        <div className="account-info">
          <div className="identity">
            <Portrait index={11} />
            <div>
              <h3>林悦</h3>
              <p>人力资源部 · 演示账号</p>
            </div>
          </div>
          <p>当前使用虚构人才档案和演示权限。收藏、搜索历史与视图偏好保存在当前浏览器中。</p>
        </div>
      ) : (
        <div className="guide">
          <h4>探索人才星云</h4>
          <p>
            带光圈的节点代表可查看的员工，颜色区分专业领域。悬停或用 Tab
            聚焦节点，查看相关同事和连线。点击节点打开档案。
          </p>
          <p>拖动网络或用方向键旋转，点击定位图标或按 Home 复位。背景细线和小圆点仅用来呈现空间层次。</p>
          <h4>顺着关系找人</h4>
          <p>
            「协作网络」展示模拟的项目关系。「相似经验」根据两人的项目、工作内容和技能匹配共同主题。在档案中点击另一位同事，可以查看关联依据，再沿原路返回。
          </p>
          <h4>快速找人</h4>
          <p>
            按 / 聚焦搜索框，输入姓名、工号、技能或自然语言。按 Enter 保存搜索，Esc
            清空输入。点击筛选可调整职级、组织、城市等条件。
          </p>
          <h4>了解匹配依据</h4>
          <p>
            结果需要满足筛选条件，并至少命中一个关键词。匹配度按命中词的比例计算，直接命中计 1，相关词计
            0.75。打开档案可查看原文。
          </p>
          <h4>收藏和对比</h4>
          <p>点击书签保存人才，或将 2 至 3 人加入对比，逐项查看项目、技能和评价。</p>
          <h4>数据说明</h4>
          <p>本演示使用虚构档案和头像。搜索在浏览器中通过规则和相关词匹配完成，未连接企业系统。</p>
        </div>
      )}
    </Panel>
  )
}
