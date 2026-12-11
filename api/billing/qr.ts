import crypto from 'node:crypto'

function getServerSecret(): string {
  return process.env.BILLING_SECRET?.trim() || 'dhrutis-cafe-qr-hmac-secret-2026'
}

function computeHmac(tableCode: string): string {
  const normalized = tableCode.trim().toUpperCase()
  return crypto
    .createHmac('sha256', getServerSecret())
    .update(`table:${normalized}`)
    .digest('hex')
    .slice(0, 24)
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    const table = typeof req.query?.table === 'string' ? req.query.table.trim() : ''
    const sig = typeof req.query?.sig === 'string' ? req.query.sig.trim().toLowerCase() : ''
    if (!table) {
      res.status(400).json({ valid: false, error: 'Missing table code' })
      return
    }
    const expected = computeHmac(table)
    const valid = sig.length > 0 && safeEqualHex(expected, sig)
    res.status(valid ? 200 : 403).json({ valid, table: table.toUpperCase() })
    return
  }

  if (req.method === 'POST') {
    const table = typeof req.body?.table === 'string' ? req.body.table.trim() : ''
    if (!table) {
      res.status(400).json({ error: 'Missing table code' })
      return
    }
    const sig = computeHmac(table)
    res.status(200).json({ table: table.toUpperCase(), sig })
    return
  }

  res.status(405).json({ error: 'Method not allowed' })
}
