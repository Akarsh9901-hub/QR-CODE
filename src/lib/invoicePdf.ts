import { format } from 'date-fns'
import { jsPDF } from 'jspdf'
import { restaurantConfig } from '../config/restaurant'
import type { RestaurantPaymentSettings } from '../services/settingsService'
import type { Order } from '../types/ordering'

function formatPdfCurrency(paise: number): string {
  const rupees = paise / 100
  const formatted = Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2)
  return `Rs. ${formatted}`
}

async function svgToPngDataUrl(svgElement: SVGSVGElement, sizePx = 220): Promise<string> {
  const svgXml = new XMLSerializer().serializeToString(svgElement)
  const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' })
  const svgUrl = URL.createObjectURL(svgBlob)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = reject
      image.src = svgUrl
    })
    const canvas = document.createElement('canvas')
    canvas.width = sizePx
    canvas.height = sizePx
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, sizePx, sizePx)
    ctx.drawImage(img, 0, 0, sizePx, sizePx)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(svgUrl)
  }
}

export async function generateInvoicePdfBlob(
  order: Order,
  settings: RestaurantPaymentSettings,
  qrSvgElement?: SVGSVGElement | null
): Promise<Blob> {
  const isPaid = order.paymentStatus === 'verified' || order.status === 'completed'
  const pageWidth = 148 // A5 width in mm (clean receipt/invoice format)
  const margin = 12
  const contentWidth = pageWidth - margin * 2
  const estimatedHeight = Math.max(
    190,
    135 + order.items.length * 7 + (!isPaid && qrSvgElement ? 48 : 16)
  )

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pageWidth, estimatedHeight],
  })

  // Cream background
  doc.setFillColor(255, 252, 245)
  doc.rect(0, 0, pageWidth, estimatedHeight, 'F')

  // Outer border
  doc.setDrawColor(212, 200, 174)
  doc.setLineWidth(0.5)
  doc.rect(5, 5, pageWidth - 10, estimatedHeight - 10)

  let y = 16
  doc.setTextColor(23, 60, 48)
  doc.setFont('times', 'bold')
  doc.setFontSize(15)
  doc.text(restaurantConfig.name, pageWidth / 2, y, { align: 'center' })

  y += 5
  doc.setTextColor(92, 83, 70)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(restaurantConfig.address, pageWidth / 2, y, { align: 'center' })

  y += 4.2
  doc.text(`Tel: ${restaurantConfig.phones.join(' | ')}`, pageWidth / 2, y, { align: 'center' })

  y += 6
  if (isPaid) {
    doc.setFillColor(232, 246, 238)
    doc.setDrawColor(31, 110, 67)
    doc.roundedRect(pageWidth / 2 - 20, y - 4, 40, 6.5, 2, 2, 'FD')
    doc.setTextColor(31, 110, 67)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.text('PAID INVOICE', pageWidth / 2, y + 0.5, { align: 'center' })
    y += 7
  } else {
    doc.setTextColor(23, 60, 48)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text('TAX INVOICE', pageWidth / 2, y, { align: 'center' })
    y += 5
  }

  // Divider
  doc.setDrawColor(200, 191, 168)
  doc.setLineDashPattern([1.5, 1.5], 0)
  doc.line(margin, y, pageWidth - margin, y)
  doc.setLineDashPattern([], 0)

  const drawMeta = (label: string, value: string, bold = false) => {
    y += 5.5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(92, 83, 70)
    doc.text(label, margin, y)

    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setTextColor(25, 23, 19)
    doc.text(value, pageWidth - margin, y, { align: 'right' })
  }

  drawMeta('Order Ref:', order.orderReference, true)
  drawMeta('Table:', order.tableNumber ? `Table ${order.tableNumber}` : 'Dine-in / Takeaway', true)
  drawMeta('Date:', format(new Date(order.createdAt), 'dd MMM yyyy, h:mm a'))
  if (order.customerName) {
    drawMeta('Guest:', order.customerName)
  }
  if (order.customerPhone) {
    drawMeta('WhatsApp:', order.customerPhone)
  }

  // Items header
  y += 5
  doc.setDrawColor(200, 191, 168)
  doc.setLineDashPattern([1.5, 1.5], 0)
  doc.line(margin, y, pageWidth - margin, y)
  doc.setLineDashPattern([], 0)

  y += 5.5
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(25, 23, 19)
  doc.text('Item', margin, y)
  doc.text('Qty', margin + contentWidth * 0.58, y, { align: 'center' })
  doc.text('Rate', margin + contentWidth * 0.78, y, { align: 'right' })
  doc.text('Amt', pageWidth - margin, y, { align: 'right' })

  y += 2.5
  doc.setDrawColor(229, 220, 200)
  doc.line(margin, y, pageWidth - margin, y)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  for (const item of order.items) {
    y += 6
    doc.setTextColor(25, 23, 19)
    doc.text(item.name.slice(0, 34), margin, y)
    doc.text(String(item.quantity), margin + contentWidth * 0.58, y, { align: 'center' })
    doc.text(formatPdfCurrency(item.unitPricePaise), margin + contentWidth * 0.78, y, {
      align: 'right',
    })
    doc.text(formatPdfCurrency(item.lineTotalPaise), pageWidth - margin, y, { align: 'right' })
  }

  // Totals
  y += 5
  doc.setDrawColor(200, 191, 168)
  doc.setLineDashPattern([1.5, 1.5], 0)
  doc.line(margin, y, pageWidth - margin, y)
  doc.setLineDashPattern([], 0)

  drawMeta('Subtotal', formatPdfCurrency(order.bill.subtotalPaise))
  if (order.bill.discountPaise > 0) {
    drawMeta('Discount', `-${formatPdfCurrency(order.bill.discountPaise)}`)
  }
  drawMeta(
    'GST / Taxes',
    order.bill.taxPaise > 0 ? formatPdfCurrency(order.bill.taxPaise) : 'Rs. 0'
  )

  y += 7
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.setTextColor(23, 60, 48)
  doc.text(isPaid ? 'Amount Paid' : 'Total Payable', margin, y)
  doc.text(formatPdfCurrency(order.bill.totalPaise), pageWidth - margin, y, { align: 'right' })

  // Payment footer or UPI QR
  y += 6
  doc.setDrawColor(200, 191, 168)
  doc.setLineDashPattern([1.5, 1.5], 0)
  doc.line(margin, y, pageWidth - margin, y)
  doc.setLineDashPattern([], 0)

  if (isPaid) {
    y += 7
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(31, 110, 67)
    const paidText = `Payment Verified (${(order.paymentMethod || 'UPI').toUpperCase()})${
      order.paidAt ? ` - ${format(new Date(order.paidAt), 'dd MMM yyyy, h:mm a')}` : ''
    }`
    doc.text(paidText, pageWidth / 2, y, { align: 'center' })
  } else if (qrSvgElement) {
    try {
      const qrPng = await svgToPngDataUrl(qrSvgElement, 220)
      y += 4
      const qrMm = 32
      doc.addImage(qrPng, 'PNG', pageWidth / 2 - qrMm / 2, y, qrMm, qrMm)
      y += qrMm + 5
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(68, 68, 68)
      doc.text(
        `Scan & Pay ${formatPdfCurrency(order.bill.totalPaise)} | UPI: ${settings.upiId}`,
        pageWidth / 2,
        y,
        { align: 'center' }
      )
    } catch {
      // Skip QR image if SVG serialization fails
    }
  }

  y += 9
  doc.setFont('times', 'italic')
  doc.setFontSize(9)
  doc.setTextColor(92, 83, 70)
  doc.text(`Thank you for dining with ${restaurantConfig.name}!`, pageWidth / 2, y, {
    align: 'center',
  })

  return doc.output('blob')
}

export async function downloadInvoicePdf(
  order: Order,
  settings: RestaurantPaymentSettings,
  qrSvgElement?: SVGSVGElement | null
): Promise<void> {
  const blob = await generateInvoicePdfBlob(order, settings, qrSvgElement)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `Invoice-${order.orderReference}.pdf`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function shareOrSendPdfToWhatsApp(
  order: Order,
  settings: RestaurantPaymentSettings,
  qrSvgElement?: SVGSVGElement | null
): Promise<'shared' | 'downloaded'> {
  const blob = await generateInvoicePdfBlob(order, settings, qrSvgElement)
  const filename = `Invoice-${order.orderReference}.pdf`
  const pdfFile = new File([blob], filename, { type: 'application/pdf' })
  const isPaid = order.paymentStatus === 'verified' || order.status === 'completed'

  const textSummary = isPaid
    ? `Hello ${order.customerName || 'Guest'}, please find attached your Paid Invoice (${order.orderReference}) from ${restaurantConfig.name}. Thank you for dining with us!`
    : `Hello ${order.customerName || 'Guest'}, please find attached your Bill (${order.orderReference}, Total: Rs. ${(order.bill.totalPaise / 100).toFixed(0)}) from ${restaurantConfig.name}. UPI ID: ${settings.upiId}`

  // Mobile browsers that support Web Share API with files
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [pdfFile] })
  ) {
    try {
      await navigator.share({
        title: `${restaurantConfig.name} - ${filename}`,
        text: textSummary,
        files: [pdfFile],
      })
      return 'shared'
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared'
      }
      // Fall back to download + wa.me on desktop/unsupported share target
    }
  }

  // Desktop fallback: download PDF + open WhatsApp chat
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)

  if (order.customerPhone) {
    const waUrl = `https://wa.me/91${order.customerPhone}?text=${encodeURIComponent(textSummary)}`
    window.open(waUrl, '_blank', 'noopener,noreferrer')
  }

  return 'downloaded'
}


function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error('Failed to encode PDF'))
        return
      }
      const commaIdx = result.indexOf(',')
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result)
    }
    reader.onerror = () => reject(new Error('Failed to read PDF blob'))
    reader.readAsDataURL(blob)
  })
}

export type DirectWhatsAppSendResult = {
  sent: boolean
  configured: boolean
  error?: string
}

export async function sendPdfDirectlyToWhatsAppApi(
  order: Order,
  settings: RestaurantPaymentSettings,
  qrSvgElement?: SVGSVGElement | null
): Promise<DirectWhatsAppSendResult> {
  const blob = await generateInvoicePdfBlob(order, settings, qrSvgElement)
  const pdfBase64 = await blobToBase64(blob)
  const filename = `Invoice-${order.orderReference}.pdf`
  const isPaid = order.paymentStatus === 'verified' || order.status === 'completed'

  const caption = isPaid
    ? `${restaurantConfig.name} — Paid Invoice (${order.orderReference}, Amount Paid: Rs. ${(
        order.bill.totalPaise / 100
      ).toFixed(0)}). Thank you for dining with us!`
    : `${restaurantConfig.name} — Tax Invoice (${order.orderReference}, Total: Rs. ${(
        order.bill.totalPaise / 100
      ).toFixed(0)}). UPI ID: ${settings.upiId}`

  const response = await fetch('/api/send-whatsapp-bill', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: order.customerPhone,
      filename,
      caption,
      pdfBase64,
    }),
  })

  const data = (await response.json().catch(() => ({}))) as Partial<DirectWhatsAppSendResult>
  return {
    sent: Boolean(data.sent),
    configured: data.configured !== false,
    error: data.error,
  }
}
