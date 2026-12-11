import { format } from 'date-fns'
import { restaurantConfig } from '../config/restaurant'
import { formatPaise } from './money'
import type { Order } from '../types/ordering'
import type { RestaurantPaymentSettings } from '../services/settingsService'

/**
 * Generates and downloads a crisp PNG invoice (matching PrintableBillModal)
 * including the dynamic UPI QR SVG rendered from the DOM.
 */
export async function downloadInvoicePng(
  order: Order,
  settings: RestaurantPaymentSettings,
  qrSvgElement?: SVGSVGElement | null
): Promise<void> {
  const width = 560
  const padding = 36
  const itemRowHeight = 28
  const qrSize = qrSvgElement ? 150 : 0
  const height = 430 + order.items.length * itemRowHeight + (qrSize ? qrSize + 56 : 0)

  const canvas = document.createElement('canvas')
  canvas.width = width * 2
  canvas.height = height * 2
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.scale(2, 2)

  // Paper background
  ctx.fillStyle = '#fffcf5'
  ctx.fillRect(0, 0, width, height)

  // Border
  ctx.strokeStyle = '#d4c8ae'
  ctx.lineWidth = 2
  ctx.strokeRect(12, 12, width - 24, height - 24)

  let y = 52
  ctx.textAlign = 'center'
  ctx.fillStyle = '#173C30'
  ctx.font = 'bold 24px Georgia, serif'
  ctx.fillText(restaurantConfig.name, width / 2, y)

  y += 22
  ctx.fillStyle = '#5c5346'
  ctx.font = '12px sans-serif'
  ctx.fillText(restaurantConfig.address, width / 2, y)

  y += 18
  ctx.fillText(`Tel: ${restaurantConfig.phones.join(' · ')}`, width / 2, y)

  // Dashed divider
  y += 20
  ctx.setLineDash([4, 4])
  ctx.strokeStyle = '#c8bfa8'
  ctx.beginPath()
  ctx.moveTo(padding, y)
  ctx.lineTo(width - padding, y)
  ctx.stroke()
  ctx.setLineDash([])

  // Meta rows
  const drawMeta = (label: string, value: string, bold = false) => {
    y += 22
    ctx.textAlign = 'left'
    ctx.fillStyle = '#5c5346'
    ctx.font = '13px sans-serif'
    ctx.fillText(label, padding, y)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#191713'
    ctx.font = bold ? 'bold 13px sans-serif' : '13px sans-serif'
    ctx.fillText(value, width - padding, y)
  }

  drawMeta('Order Ref:', order.orderReference, true)
  drawMeta('Table:', order.tableNumber ? `Table ${order.tableNumber}` : 'Dine-in / Takeaway', true)
  drawMeta('Date:', format(new Date(order.createdAt), 'dd MMM yyyy, h:mm a'))
  if (order.customerName) {
    drawMeta('Guest:', order.customerName)
  }

  // Table header
  y += 26
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(padding, y)
  ctx.lineTo(width - padding, y)
  ctx.stroke()
  ctx.setLineDash([])

  y += 22
  ctx.font = 'bold 13px sans-serif'
  ctx.fillStyle = '#191713'
  ctx.textAlign = 'left'
  ctx.fillText('Item', padding, y)
  ctx.textAlign = 'center'
  ctx.fillText('Qty', 310, y)
  ctx.textAlign = 'right'
  ctx.fillText('Rate', 415, y)
  ctx.fillText('Amt', width - padding, y)

  y += 10
  ctx.strokeStyle = '#e5dcc8'
  ctx.beginPath()
  ctx.moveTo(padding, y)
  ctx.lineTo(width - padding, y)
  ctx.stroke()

  ctx.font = '13px sans-serif'
  for (const item of order.items) {
    y += itemRowHeight
    ctx.textAlign = 'left'
    ctx.fillStyle = '#191713'
    ctx.fillText(item.name.slice(0, 32), padding, y)
    ctx.textAlign = 'center'
    ctx.fillText(String(item.quantity), 310, y)
    ctx.textAlign = 'right'
    ctx.fillText(formatPaise(item.unitPricePaise), 415, y)
    ctx.fillText(formatPaise(item.lineTotalPaise), width - padding, y)
  }

  // Totals
  y += 20
  ctx.setLineDash([4, 4])
  ctx.strokeStyle = '#c8bfa8'
  ctx.beginPath()
  ctx.moveTo(padding, y)
  ctx.lineTo(width - padding, y)
  ctx.stroke()
  ctx.setLineDash([])

  drawMeta('Subtotal', formatPaise(order.bill.subtotalPaise))
  if (order.bill.discountPaise > 0) {
    drawMeta('Discount', `-${formatPaise(order.bill.discountPaise)}`)
  }
  drawMeta('GST / Taxes', order.bill.taxPaise > 0 ? formatPaise(order.bill.taxPaise) : '₹0 (Demo)')

  y += 28
  ctx.textAlign = 'left'
  ctx.fillStyle = '#173C30'
  ctx.font = 'bold 16px sans-serif'
  ctx.fillText('Total Payable', padding, y)
  ctx.textAlign = 'right'
  ctx.fillText(formatPaise(order.bill.totalPaise), width - padding, y)

  // Draw QR SVG if provided
  if (qrSvgElement) {
    y += 24
    const svgXml = new XMLSerializer().serializeToString(qrSvgElement)
    const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' })
    const svgUrl = URL.createObjectURL(svgBlob)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image()
        image.onload = () => resolve(image)
        image.onerror = reject
        image.src = svgUrl
      })
      ctx.drawImage(img, (width - qrSize) / 2, y, qrSize, qrSize)
      y += qrSize + 20
    } finally {
      URL.revokeObjectURL(svgUrl)
    }

    ctx.textAlign = 'center'
    ctx.fillStyle = '#444444'
    ctx.font = '12px sans-serif'
    ctx.fillText(
      `Scan & Pay ${formatPaise(order.bill.totalPaise)} · UPI: ${settings.upiId}`,
      width / 2,
      y
    )
  }

  y += 26
  ctx.textAlign = 'center'
  ctx.fillStyle = '#5c5346'
  ctx.font = 'italic 12px Georgia, serif'
  ctx.fillText(`Thank you for dining with ${restaurantConfig.name}!`, width / 2, y)

  const link = document.createElement('a')
  link.download = `Invoice-${order.orderReference}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}


export async function shareOrDownloadInvoicePng(
  order: Order,
  settings: RestaurantPaymentSettings,
  qrSvgElement?: SVGSVGElement | null
): Promise<'shared' | 'downloaded'> {
  await downloadInvoicePng(order, settings, qrSvgElement)
  return 'downloaded'
}
