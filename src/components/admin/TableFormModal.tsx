import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import type { RestaurantTable } from '../../types/ordering'

type Props = {
  open: boolean
  editingTable: RestaurantTable | null
  onClose: () => void
  onSave: (input: { id?: string; code: string; capacity: number; active: boolean }) => void
}

export default function TableFormModal({ open, editingTable, onClose, onSave }: Props) {
  const [code, setCode] = useState('')
  const [capacity, setCapacity] = useState('4')
  const [active, setActive] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (editingTable) {
      setCode(editingTable.code)
      setCapacity(String(editingTable.capacity))
      setActive(editingTable.active)
    } else {
      setCode('')
      setCapacity('4')
      setActive(true)
    }
    setError(null)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, editingTable, onClose])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = code.trim()
    if (!trimmed) {
      setError('Table number is required (e.g. 01, 11, VIP-1).')
      return
    }
    const cap = Number(capacity)
    if (!Number.isFinite(cap) || cap < 1 || cap > 50) {
      setError('Capacity must be between 1 and 50 guests.')
      return
    }
    try {
      onSave({
        id: editingTable?.id,
        code: trimmed,
        capacity: Math.round(cap),
        active,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save table.')
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose} role="presentation">
      <div
        className="menu-edit-modal"
        onMouseDown={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={editingTable ? `Edit ${editingTable.label}` : 'Add New Table'}
      >
        <div className="menu-edit-header">
          <div>
            <span className="eyebrow">TABLE CONFIGURATION</span>
            <h2>{editingTable ? `Edit ${editingTable.label}` : 'Add New Table'}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close table modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="menu-edit-form" noValidate>
          {error && (
            <div className="menu-edit-error" role="alert">
              {error}
            </div>
          )}

          <div className="menu-edit-grid">
            <div className="form-field">
              <label htmlFor="table-code-input">Table Number *</label>
              <input
                id="table-code-input"
                type="text"
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="e.g. 11"
                maxLength={12}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="table-capacity-input">Seating Capacity *</label>
              <input
                id="table-capacity-input"
                type="number"
                min={1}
                max={50}
                value={capacity}
                onChange={e => setCapacity(e.target.value)}
                required
              />
            </div>
          </div>

          {editingTable && (
            <div className="form-field availability-toggle-row">
              <span>QR &amp; Table Status</span>
              <div className="availability-segmented" role="group" aria-label="Table status">
                <button
                  type="button"
                  className={active ? 'seg-btn active-avail' : 'seg-btn'}
                  onClick={() => setActive(true)}
                >
                  ACTIVE
                </button>
                <button
                  type="button"
                  className={!active ? 'seg-btn active-unavail' : 'seg-btn'}
                  onClick={() => setActive(false)}
                >
                  INACTIVE
                </button>
              </div>
            </div>
          )}

          <div className="menu-edit-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingTable ? 'Save Table' : 'Create Table'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
