const FALLBACK_DEV_SECRET = 'dhrutis-cafe-qr-hmac-secret-2026'

function getSecret(): string {
  const envSecret = import.meta.env.VITE_QR_SIGNING_SECRET?.trim()
  return envSecret || FALLBACK_DEV_SECRET
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export async function signTableCode(tableCode: string): Promise<string> {
  const normalized = tableCode.trim().toUpperCase()
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(`table:${normalized}`))
  return toHex(signature).slice(0, 24)
}

export async function verifyTableSignature(
  tableCode: string,
  signature: string | null
): Promise<boolean> {
  if (!signature || !tableCode) return false
  try {
    const expected = await signTableCode(tableCode)
    return constantTimeEqual(expected, signature.trim().toLowerCase())
  } catch {
    return false
  }
}
