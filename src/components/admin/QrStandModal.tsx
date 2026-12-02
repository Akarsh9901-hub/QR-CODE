import { useEffect, useState } from 'react'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import { Download, Printer, X } from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'
import { tableService } from '../../services/tableService'
import type { RestaurantTable } from '../../types/ordering'

type Props = {
  open: boolean
  tablesToPrint: RestaurantTable[]
  productionBaseUrl: string
  isPreviewMode: boolean
  onClose: () => void
}

type StandSize = 'a6' | 'tabletop'

export function downloadQrPng(canvasId: string, filename: string): void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null
  if (!canvas) return
  const pngUrl = canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = pngUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function downloadQrSvg(svgWrapperId: string, filename: string): void {
  const wrapper = document.getElementById(svgWrapperId)
  const svg = wrapper?.querySelector('svg')
  if (!svg) return
  const serializer = new XMLSerializer()
  const source = serializer.serializeToString(svg)
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export default function QrStandModal({
  open,
  tablesToPrint,
  productionBaseUrl,
  isPreviewMode,
  onClose,
}: Props) {
  const [standSize, setStandSize] = useState<StandSize>('a6')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || tablesToPrint.length === 0) return null

  const singleTable = tablesToPrint.length === 1 ? tablesToPrint[0] : null

  return (
    <div className="modal-backdrop" onMouseDown={onClose} role="presentation">
      <div
        className="qr-stand-modal"
        onMouseDown={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Printable QR Stand Preview"
      >
        <div className="qr-stand-toolbar no-print">
          <div>
            <span className="eyebrow">PRINTABLE QR STAND</span>
            <h2>
              {singleTable
                ? `Table ${singleTable.code} Stand`
                : `${tablesToPrint.length} Table Stands`}
            </h2>
          </div>

          <div className="qr-stand-controls">
            <div className="availability-segmented" role="group" aria-label="Stand print size">
              <button
                type="button"
                className={standSize === 'a6' ? 'seg-btn active-avail' : 'seg-btn'}
                onClick={() => setStandSize('a6')}
              >
                A6 Stand
              </button>
              <button
                type="button"
                className={standSize === 'tabletop' ? 'seg-btn active-avail' : 'seg-btn'}
                onClick={() => setStandSize('tabletop')}
              >
                Tabletop
              </button>
            </div>

            {singleTable && (
              <>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() =>
                    downloadQrPng(
                      `stand-canvas-${singleTable.id}`,
                      `dhrutis-table-${singleTable.code}-qr.png`
                    )
                  }
                >
                  <Download size={13} /> PNG
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() =>
                    downloadQrSvg(
                      `stand-svg-${singleTable.id}`,
                      `dhrutis-table-${singleTable.code}-qr.svg`
                    )
                  }
                >
                  <Download size={13} /> SVG
                </button>
              </>
            )}

            <button type="button" className="btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={onClose}
              aria-label="Close QR stand preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {isPreviewMode && (
          <div className="qr-preview-warning no-print">
            Development preview QR — configure your deployed HTTPS domain in QR Management before
            printing for restaurant tables.
          </div>
        )}

        <div className={`qr-stands-sheet qr-stands-sheet--${standSize}`}>
          {tablesToPrint.map(table => {
            const url = tableService.buildTableQrUrl(table.code, productionBaseUrl)
            return (
              <div key={table.id} className={`qr-stand-card qr-stand-card--${standSize}`}>
                <div className="qr-stand-brand">
                  <span className="qr-stand-monogram">D</span>
                  <h3>{restaurantConfig.name.toUpperCase()}</h3>
                  <p className="qr-stand-scan-label">SCAN TO EXPLORE OUR MENU</p>
                </div>

                {/* Clean white quiet zone with zero decorative overlays inside */}
                <div className="qr-stand-code-box" id={`stand-svg-${table.id}`}>
                  <QRCodeSVG
                    value={url}
                    size={standSize === 'a6' ? 196 : 168}
                    level="H"
                    bgColor="#FFFFFF"
                    fgColor="#10100E"
                    includeMargin={true}
                  />
                </div>

                <div style={{ display: 'none' }} aria-hidden="true">
                  <QRCodeCanvas
                    id={`stand-canvas-${table.id}`}
                    value={url}
                    size={600}
                    level="H"
                    bgColor="#FFFFFF"
                    fgColor="#10100E"
                    includeMargin={true}
                  />
                </div>

                <div className="qr-stand-footer">
                  <strong className="qr-stand-table-num">TABLE {table.code}</strong>
                  <span className="qr-stand-tagline">Good food. Good mood.</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
