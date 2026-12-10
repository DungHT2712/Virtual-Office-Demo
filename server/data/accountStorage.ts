import fs from 'fs'
import path from 'path'
import bcrypt from 'bcrypt'

export const DEFAULT_ADMIN_UID = 'usr_ADMIN'
export const DEFAULT_ADMIN_PHONE = 'admin'

export interface UserAccount {
  uid: string
  fullName: string
  username: string
  phone: string
  passwordHash: string
  isAdmin?: boolean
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

function buildDefaultAdminAccount(): UserAccount {
  return {
    uid: DEFAULT_ADMIN_UID,
    fullName: 'Administrator',
    username: 'admin',
    phone: DEFAULT_ADMIN_PHONE,
    passwordHash: bcrypt.hashSync('admin', 10),
    isAdmin: true,
    avatar: 'adam',
    skinColor: '#f5cfa0',
    hairColor: '#1c1c1c',
    outfitType: 'worker',
    outfitColor: '#1e293b',
    createdAt: 1700000000000,
  }
}

function ensureAdminPresent(list: UserAccount[]): { list: UserAccount[]; changed: boolean } {
  const hasAdmin = list.some(
    (a) => a.uid === DEFAULT_ADMIN_UID || normalizePhone(a.phone) === DEFAULT_ADMIN_PHONE
  )
  if (hasAdmin) {
    let changed = false
    const normalized = list.map((a) => {
      if ((a.uid === DEFAULT_ADMIN_UID || normalizePhone(a.phone) === DEFAULT_ADMIN_PHONE) && !a.isAdmin) {
        changed = true
        return { ...a, isAdmin: true }
      }
      return a
    })
    return { list: normalized, changed }
  }
  return { list: [buildDefaultAdminAccount(), ...list], changed: true }
}

export function getAllAccounts(): UserAccount[] {
  if (accountsCache !== null) return accountsCache
  try {
    if (!fs.existsSync(STORAGE_FILE)) {
      const seeded = [buildDefaultAdminAccount()]
      flushAccounts(seeded)
      return accountsCache!
    }
    const raw = fs.readFileSync(STORAGE_FILE, 'utf-8')
    const parsed = JSON.parse(raw)
    const baseList = Array.isArray(parsed) ? parsed : []
    const { list, changed } = ensureAdminPresent(baseList)
    if (changed) {
      flushAccounts(list)
    } else {
      accountsCache = list
    }
    return accountsCache!
  } catch (err) {
    console.error('Error reading accounts.json:', err)
    const seeded = [buildDefaultAdminAccount()]
    flushAccounts(seeded)
    return accountsCache!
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

export function removeAccount(uid: string): boolean {
  const list = getAllAccounts()
  const target = list.find((a) => a.uid === uid)
  if (!target || target.isAdmin || normalizePhone(target.phone) === DEFAULT_ADMIN_PHONE) {
    return false
  }
  const next = list.filter((a) => a.uid !== uid)
  if (next.length === list.length) return false
  flushAccounts(next)
  return true
}

export function clearAllAccounts() {
  const admin = getAllAccounts().find(
    (a) => a.uid === DEFAULT_ADMIN_UID || normalizePhone(a.phone) === DEFAULT_ADMIN_PHONE
  )
  flushAccounts([admin || buildDefaultAdminAccount()])
}

export function getAccountStorageFilePath(): string {
  return STORAGE_FILE
}
