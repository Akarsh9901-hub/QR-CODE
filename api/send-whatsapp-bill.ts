export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
}

type RequestBody = {
  phone?: string
  filename?: string
  caption?: string
  pdfBase64?: string
}

function normalizeToE164Digits(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`
  }
  return digits
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ sent: false, error: 'Method not allowed' })
    return
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim()
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  const graphVersion = process.env.WHATSAPP_GRAPH_VERSION?.trim() || 'v21.0'

  if (!accessToken || !phoneNumberId) {
    res.status(200).json({
      sent: false,
      configured: false,
      error:
        'WhatsApp Cloud API is not configured. Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Vercel Environment Variables.',
    })
    return
  }

  const body = (req.body || {}) as RequestBody
  const to = body.phone ? normalizeToE164Digits(body.phone) : ''
  const filename = body.filename?.trim() || 'Invoice.pdf'
  const caption = body.caption?.trim() || 'Here is your invoice.'
  const pdfBase64 = body.pdfBase64?.trim()

  if (!to || !/^\d{10,15}$/.test(to)) {
    res.status(400).json({ sent: false, configured: true, error: 'Invalid customer WhatsApp number.' })
    return
  }

  if (!pdfBase64) {
    res.status(400).json({ sent: false, configured: true, error: 'Missing PDF payload.' })
    return
  }

  try {
    const pdfBuffer = Buffer.from(pdfBase64, 'base64')
    const pdfBlob = new Blob([pdfBuffer], { type: 'application/pdf' })

    // 1. Upload PDF to WhatsApp Cloud Media API
    const formData = new FormData()
    formData.append('messaging_product', 'whatsapp')
    formData.append('type', 'application/pdf')
    formData.append('file', pdfBlob, filename)

    const mediaRes = await fetch(
      `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/media`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      }
    )

    const mediaJson = (await mediaRes.json()) as { id?: string; error?: { message?: string } }
    if (!mediaRes.ok || !mediaJson.id) {
      res.status(502).json({
        sent: false,
        configured: true,
        error: mediaJson.error?.message || 'Failed to upload PDF to WhatsApp Media API.',
      })
      return
    }

    // 2. Send PDF document directly to customer's WhatsApp
    const msgRes = await fetch(
      `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'document',
          document: {
            id: mediaJson.id,
            filename,
            caption,
          },
        }),
      }
    )

    const msgJson = (await msgRes.json()) as {
      messages?: Array<{ id?: string }>
      error?: { message?: string }
    }

    if (!msgRes.ok) {
      res.status(502).json({
        sent: false,
        configured: true,
        error: msgJson.error?.message || 'Failed to send PDF document on WhatsApp.',
      })
      return
    }

    res.status(200).json({
      sent: true,
      configured: true,
      messageId: msgJson.messages?.[0]?.id || null,
    })
  } catch (err) {
    res.status(500).json({
      sent: false,
      configured: true,
      error: err instanceof Error ? err.message : 'Unexpected error sending WhatsApp PDF.',
    })
  }
}
