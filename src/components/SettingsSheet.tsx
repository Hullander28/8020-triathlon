import { useRef, useState } from 'react'
import { useStore } from '../state'

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { exportBackup, importBackup, resetLogs } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  if (!open) return null

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <header>
          <h2>Settings</h2>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </header>
        <p className="muted">Plans, zones, swaps, and logs stay in this browser. Export a JSON backup before switching devices.</p>
        <button type="button" className="complete-btn" onClick={exportBackup}>
          Export JSON backup
        </button>
        <button type="button" className="ghost-btn wide" onClick={() => fileRef.current?.click()}>
          Import JSON backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0]
            if (!file) return
            const text = await file.text()
            const ok = importBackup(text)
            setMessage(ok ? 'Backup restored.' : 'That file is not a valid 80/20 backup.')
            event.target.value = ''
          }}
        />
        <button
          type="button"
          className="ghost-btn wide danger"
          onClick={() => {
            resetLogs()
            setMessage('Workout logs cleared. Plan and zones are unchanged.')
          }}
        >
          Clear workout logs
        </button>
        {message && <p className="notice">{message}</p>}
      </div>
    </div>
  )
}
