import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'
import {
  AlertTriangle,
  Download,
  Edit3,
  ExternalLink,
  Globe,
  Plus,
  Printer,
  QrCode,
  Users,
} from 'lucide-react'
import { signTableCode } from '../../lib/qrSecurity'
import { isLocalOrEmptyBaseUrl, tableService } from '../../services/tableService'
import { useSettingsStore } from '../../store/settingsStore'
import { useTableStore } from '../../store/tableStore'
import type { Order, RestaurantTable } from '../../types/ordering'
import TableFormModal from './TableFormModal'
import QrStandModal, { downloadQrPng, downloadQrSvg } from './QrStandModal'

type Props = {
  orders: Order[]
}

export default function QrManagementSection({ orders }: Props) {
  const {
    tables,
    productionBaseUrl,
    addTable,
    updateTable,
    toggleTableActive,
    setProductionBaseUrl,
  } = useTableStore()

  const [search, setSearch] = useState('')
  const [baseUrlInput, setBaseUrlInput] = useState(productionBaseUrl)
  const [tableModalOpen, setTableModalOpen] = useState(false)
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null)
  const [standTables, setStandTables] = useState<RestaurantTable[]>([])
  const [standModalOpen, setStandModalOpen] = useState(false)
  const settings = useSettingsStore(state => state.settings)
  const [signaturesByCode, setSignaturesByCode] = useState<Record<string, string>>({})

  useEffect(() => {
    let active = true
    if (!settings.requireSignedQr) {
      setSignaturesByCode({})
      return
    }
    void Promise.all(
      tables.map(async t => [t.code, await signTableCode(t.code)] as const)
    ).then(entries => {
      if (active) setSignaturesByCode(Object.fromEntries(entries))
    })
    return () => {
      active = false
    }
  }, [tables, settings.requireSignedQr])

  const isPreviewMode = isLocalOrEmptyBaseUrl(productionBaseUrl)

  const filteredTables = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return tables
    return tables.filter(
      t =>
        t.code.toLowerCase().includes(q) ||
        t.label.toLowerCase().includes(q) ||
        String(t.capacity).includes(q)
    )
  }, [tables, search])

  const activeCount = tables.filter(t => t.active).length
  const inactiveCount = tables.length - activeCount

  const handleSaveBaseUrl = (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const saved = setProductionBaseUrl(baseUrlInput)
      toast.success(
        saved
          ? 'Production base URL saved for QR generation'
          : 'Cleared production base URL (preview mode)'
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid URL')
    }
  }

  const handleSaveTable = (input: {
    id?: string
    code: string
    capacity: number
    active: boolean
  }) => {
    if (input.id) {
      const updated = updateTable(input.id, {
        code: input.code,
        capacity: input.capacity,
        active: input.active,
      })
      toast.success(`${updated.label} updated`)
    } else {
      const created = addTable({ code: input.code, capacity: input.capacity })
      toast.success(`${created.label} created`)
    }
    setTableModalOpen(false)
    setEditingTable(null)
  }

  const handleToggleTable = (table: RestaurantTable) => {
    const updated = toggleTableActive(table.id, !table.active)
    toast.success(`${updated.label} marked ${updated.active ? 'Active' : 'Inactive'}`)
  }

  const openPrintSingle = (table: RestaurantTable) => {
    setStandTables([table])
    setStandModalOpen(true)
  }

  const openPrintMultiple = () => {
    const active = tables.filter(t => t.active)
    if (active.length === 0) {
      toast.error('No active tables available to print.')
      return
    }
    setStandTables(active)
    setStandModalOpen(true)
  }

  return (
    <div className="qr-mgmt-root">
      <div className="admin-panel">
        <div className="panel-header">
          <div>
            <h2>QR Code Management</h2>
            <span className="panel-note">
              Generate, download, and print unique table QR codes. Guests scanning a table QR
              automatically see their table number during browsing and checkout.
            </span>
          </div>
          <div className="qr-header-actions">
            <button type="button" className="btn-secondary btn-sm" onClick={openPrintMultiple}>
              <Printer size={14} /> Print All Active ({activeCount})
            </button>
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => {
                setEditingTable(null)
                setTableModalOpen(true)
              }}
            >
              <Plus size={14} /> Add New Table
            </button>
          </div>
        </div>

        <div className="qr-summary-strip">
          <div className="qr-stat-box">
            <span>Total Tables</span>
            <strong>{tables.length}</strong>
          </div>
          <div className="qr-stat-box">
            <span>Active QR Codes</span>
            <strong>{activeCount}</strong>
          </div>
          <div className="qr-stat-box">
            <span>Inactive QR Codes</span>
            <strong>{inactiveCount}</strong>
          </div>
        </div>

        <form className="qr-domain-bar" onSubmit={handleSaveBaseUrl}>
          <div className="qr-domain-input-wrap">
            <Globe size={16} aria-hidden="true" />
            <input
              type="url"
              value={baseUrlInput}
              onChange={e => setBaseUrlInput(e.target.value)}
              placeholder="Production domain (e.g. https://menu.dhrutiscafe.com)"
              aria-label="Production menu base URL"
            />
          </div>
          <button type="submit" className="btn-secondary btn-sm">
            Save Domain
          </button>
        </form>

        {isPreviewMode && (
          <div className="qr-dev-warning" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <div>
              <strong>Development Preview QR Codes</strong>
              <p>
                A production domain is not configured (or points to localhost). These QR codes are
                for local testing only—enter your deployed HTTPS domain above and regenerate before
                printing for tables.
              </p>
            </div>
          </div>
        )}

        <div className="panel-toolbar" style={{ marginTop: 14, marginBottom: 0 }}>
          <input
            type="search"
            className="admin-search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search tables by number or capacity..."
            aria-label="Search tables"
          />
        </div>
      </div>

      <div className="qr-cards-grid">
        {filteredTables.map(table => {
          const qrUrl = tableService.buildTableQrUrl(
            table.code,
            productionBaseUrl,
            settings.requireSignedQr ? signaturesByCode[table.code] : undefined
          )
          const activeOrderCount = orders.filter(
            o =>
              (o.tableId === table.id || o.tableNumber === table.code) &&
              !['completed', 'rejected', 'cancelled'].includes(o.status)
          ).length

          return (
            <article
              key={table.id}
              className={`qr-table-card ${!table.active ? 'is-inactive' : ''}`}
            >
              <div className="qr-card-head">
                <div>
                  <h3>{table.label}</h3>
                  <small className="qr-capacity">
                    <Users size={12} aria-hidden="true" /> {table.capacity} seats
                    {activeOrderCount > 0 ? ` · ${activeOrderCount} active order(s)` : ''}
                  </small>
                </div>
                <button
                  type="button"
                  className={`avail-toggle-btn ${table.active ? 'is-avail' : 'is-unavail'}`}
                  onClick={() => handleToggleTable(table)}
                >
                  {table.active ? 'ACTIVE' : 'INACTIVE'}
                </button>
              </div>

              <div className="qr-code-preview-box" id={`card-svg-${table.id}`}>
                <QRCodeSVG
                  value={qrUrl}
                  size={156}
                  level="H"
                  bgColor="#FFFFFF"
                  fgColor="#10100E"
                  includeMargin={true}
                />
              </div>

              <div style={{ display: 'none' }} aria-hidden="true">
                <QRCodeCanvas
                  id={`card-canvas-${table.id}`}
                  value={qrUrl}
                  size={512}
                  level="H"
                  bgColor="#FFFFFF"
                  fgColor="#10100E"
                  includeMargin={true}
                />
              </div>

              <div className="qr-url-box" title={qrUrl}>
                <QrCode size={12} aria-hidden="true" />
                <span>{qrUrl}</span>
              </div>

              <div className="qr-card-actions">
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() =>
                    downloadQrPng(
                      `card-canvas-${table.id}`,
                      `dhrutis-table-${table.code}-qr.png`
                    )
                  }
                >
                  <Download size={12} /> PNG
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() =>
                    downloadQrSvg(
                      `card-svg-${table.id}`,
                      `dhrutis-table-${table.code}-qr.svg`
                    )
                  }
                >
                  <Download size={12} /> SVG
                </button>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => openPrintSingle(table)}
                >
                  <Printer size={12} /> Print Stand
                </button>
              </div>

              <div className="qr-card-footer-links">
                <Link to={`/?table=${encodeURIComponent(table.code)}`} className="qr-text-link">
                  Preview Menu <ExternalLink size={12} />
                </Link>
                <button
                  type="button"
                  className="qr-text-link-btn"
                  onClick={() => {
                    setEditingTable(table)
                    setTableModalOpen(true)
                  }}
                >
                  <Edit3 size={12} /> Edit Table
                </button>
              </div>
            </article>
          )
        })}
      </div>

      <TableFormModal
        open={tableModalOpen}
        editingTable={editingTable}
        onClose={() => {
          setTableModalOpen(false)
          setEditingTable(null)
        }}
        onSave={handleSaveTable}
      />

      <QrStandModal
        open={standModalOpen}
        tablesToPrint={standTables}
        productionBaseUrl={productionBaseUrl}
        isPreviewMode={isPreviewMode}
        onClose={() => setStandModalOpen(false)}
      />
    </div>
  )
}
