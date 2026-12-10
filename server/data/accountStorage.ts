import fs from 'fs'
import path from 'path'

export interface UserAccount {
  uid: string
  fullName: string
  username: string
  phone: string
  passwordHash: string
  avatar?: string
  skinColor?: string
  hairColor?: string
  outfitType?: 'casual' | 'worker'
  outfitColor?: string
  createdAt: number
}

export type PublicUserAccount = Omit<UserAccount, 'passwordHash'>

const STORAGE_FILE = path.join(__dirname, 'accounts.json')
let accountsCache: UserAccount[] | null = null

function flushAccounts(list: UserAccount[]) {
  accountsCache = list
  fs.writeFileSync(STORAGE_FILE, JSON.stringify(list, null, 2), 'utf-8')
}

export function getAllAccounts(): UserAccount[] {
  if (accountsCache !== null) return accountsCache
  try {
    if (!fs.existsSync(STORAGE_FILE)) {
      flushAccounts([])
      return accountsCache!
    }
    const raw = fs.readFileSync(STORAGE_FILE, 'utf-8')
    const parsed = JSON.parse(raw)
    accountsCache = Array.isArray(parsed) ? parsed : []
    return accountsCache
  } catch (err) {
    console.error('Error reading accounts.json:', err)
    accountsCache = []
    return accountsCache
  }
}

export function sanitizeAccount(acc: UserAccount): PublicUserAccount {
  const { passwordHash: _pw, ...rest } = acc
  return rest
}

export function normalizePhone(phone: string): string {
  return String(phone || '').replace(/\s+/g, '').trim()
}

export function findAccountByPhone(phone: string): UserAccount | undefined {
  const clean = normalizePhone(phone)
  if (!clean) return undefined
  return getAllAccounts().find((a) => normalizePhone(a.phone) === clean)
}

export function findAccountByUid(uid: string): UserAccount | undefined {
  if (!uid) return undefined
  return getAllAccounts().find((a) => a.uid === uid)
}

export function generateUniqueUid(): string {
  const existing = new Set(getAllAccounts().map((a) => a.uid))
  let uid = ''
  do {
    uid = 'usr_' + Math.random().toString(36).substring(2, 8).toUpperCase()
  } while (existing.has(uid))
  return uid
}

export function createAccount(account: UserAccount): UserAccount {
  const list = getAllAccounts().slice()
  list.push(account)
  flushAccounts(list)
  return account
}

export function updateAccount(uid: string, patch: Partial<UserAccount>): UserAccount | null {
  const list = getAllAccounts().slice()
  const idx = list.findIndex((a) => a.uid === uid)
  if (idx === -1) return null
  list[idx] = { ...list[idx], ...patch, uid: list[idx].uid }
  flushAccounts(list)
  return list[idx]
}
