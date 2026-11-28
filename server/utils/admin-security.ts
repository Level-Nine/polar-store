import crypto from 'node:crypto'

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function newTotpSecret(): string {
  const bytes = crypto.randomBytes(20)
  let bits = 0
  let value = 0
  let output = ''
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31]
  return output
}

function decodeBase32(secret: string): Buffer {
  let bits = 0
  let value = 0
  const bytes: number[] = []
  for (const char of secret.toUpperCase().replace(/=+$/g, '').replace(/\s/g, '')) {
    const index = BASE32.indexOf(char)
    if (index < 0) throw new Error('Invalid TOTP secret')
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}

export function totpCode(secret: string, timeMs = Date.now()): string {
  const counter = Math.floor(timeMs / 30_000)
  const data = Buffer.alloc(8)
  data.writeBigUInt64BE(BigInt(counter))
  const digest = crypto.createHmac('sha1', decodeBase32(secret)).update(data).digest()
  const offset = digest[digest.length - 1] & 0x0f
  const value = digest.readUInt32BE(offset) & 0x7fffffff
  return String(value % 1_000_000).padStart(6, '0')
}

export function verifyTotp(secret: string, candidate: string, timeMs = Date.now()): boolean {
  if (!/^\d{6}$/.test(candidate)) return false
  for (const skew of [-1, 0, 1]) {
    const expected = totpCode(secret, timeMs + skew * 30_000)
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(candidate))) return true
  }
  return false
}

export function encryptTotpSecret(secret: string, encryptionKey: string): string {
  const key = crypto.createHash('sha256').update(encryptionKey).digest()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), ciphertext.toString('base64url')].join('.')
}

export function decryptTotpSecret(value: string, encryptionKey: string): string {
  const [version, iv, tag, ciphertext] = value.split('.')
  if (version !== 'v1' || !iv || !tag || !ciphertext) throw new Error('Stored 2FA secret is invalid')
  const key = crypto.createHash('sha256').update(encryptionKey).digest()
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString('utf8')
}

export function passwordPolicyError(password: string): string | null {
  if (password.length < 12) return 'Password must be at least 12 characters'
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include uppercase, lowercase, number, and symbol characters'
  }
  return null
}

export function isPasswordExpired(changedAt: Date | null, now = Date.now()): boolean {
  const maxAgeDays = Number(process.env.ADMIN_PASSWORD_MAX_AGE_DAYS || 90)
  const validDays = Number.isFinite(maxAgeDays) ? Math.min(365, Math.max(1, maxAgeDays)) : 90
  return !changedAt || now - changedAt.getTime() > validDays * 24 * 60 * 60 * 1000
}

export function parseAdminIpAllowlist(value: string | undefined): string[] {
  return (value ?? '').split(/[\s,;]+/).map(item => item.trim()).filter(Boolean)
}

export function ipMatchesAllowlist(ip: string | null, entries: string[]): boolean {
  if (entries.length === 0) return true
  if (!ip) return false
  return entries.some(entry => entry === ip || (entry.includes('/') && ipInCidr(ip, entry)))
}

function ipInCidr(ip: string, cidr: string): boolean {
  const [network, prefixText] = cidr.split('/')
  const address = ipv4ToInt(ip)
  const base = ipv4ToInt(network)
  const prefix = Number(prefixText)
  if (address === null || base === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  return (address & mask) === (base & mask)
}

function ipv4ToInt(value: string): number | null {
  const parts = value.replace(/^::ffff:/i, '').split('.')
  if (parts.length !== 4 || parts.some(part => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return null
  return parts.reduce((acc, part) => ((acc << 8) | Number(part)) >>> 0, 0)
}

export function totpUri(email: string, secret: string): string {
  const label = encodeURIComponent(`StoreFront Admin:${email}`)
  return `otpauth://totp/${label}?secret=${secret}&issuer=StoreFront%20Admin&algorithm=SHA1&digits=6&period=30`
}
