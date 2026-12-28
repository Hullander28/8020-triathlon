import type { TabId } from '../types'
import { useStore } from '../state'

const TABS: { id: TabId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'plan', label: 'Plan' },
  { id: 'zones', label: 'Zones' },
  { id: 'progress', label: 'Progress' },
]

export function BottomNav() {
  const { tab, setTab } = useStore()
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={tab === item.id ? 'on' : ''}
          onClick={() => setTab(item.id)}
        >
          <span className={`nav-icon ${item.id}`} />
          {item.label}
        </button>
      ))}
    </nav>
  )
}
