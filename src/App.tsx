import { useState } from 'react'
import { BottomNav } from './components/BottomNav'
import { SettingsSheet } from './components/SettingsSheet'
import { distanceInfo, levelInfo } from './lib/catalog'
import { StoreProvider, useStore } from './state'
import { PlanView } from './views/PlanView'
import { ProgressView } from './views/ProgressView'
import { TodayView } from './views/TodayView'
import { ZonesView } from './views/ZonesView'

function Shell() {
  const { tab, state } = useStore()
  const [settings, setSettings] = useState(false)
  const distance = distanceInfo(state.distance)
  const level = levelInfo(state.level)

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <p className="brand">80/20 TRI</p>
          <p className="brand-sub">
            {distance.short} · {level.name}
          </p>
        </div>
        <button type="button" className="ghost-btn" onClick={() => setSettings(true)}>
          Settings
        </button>
      </header>
      <main>
        {tab === 'today' && <TodayView />}
        {tab === 'plan' && <PlanView />}
        {tab === 'zones' && <ZonesView />}
        {tab === 'progress' && <ProgressView />}
      </main>
      <BottomNav />
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
