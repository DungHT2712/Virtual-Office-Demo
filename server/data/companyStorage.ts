import fs from 'fs'
import path from 'path'

export interface CompanyDepartment {
  id: string
  name: string
  parentId?: string
  head?: string
}

export interface WorkspaceCompany {
  id: string
  name: string
  abbr?: string
  domain?: string
  currency?: string
  country?: string
  departments: CompanyDepartment[]
  createdAt?: number
}

const STORAGE_FILE = path.join(__dirname, 'companies.json')

export const DEFAULT_COMPANIES: WorkspaceCompany[] = []

let companiesCache: WorkspaceCompany[] | null = null

function flushCompaniesCache(list: WorkspaceCompany[]) {
  companiesCache = list
  fs.writeFileSync(STORAGE_FILE, JSON.stringify(list, null, 2), 'utf-8')
}

export function getAllCompanies(): WorkspaceCompany[] {
  if (companiesCache !== null) return companiesCache
  try {
    if (!fs.existsSync(STORAGE_FILE)) {
      flushCompaniesCache([])
      return companiesCache!
    }
    const data = fs.readFileSync(STORAGE_FILE, 'utf-8')
    const list = JSON.parse(data)
    if (!Array.isArray(list)) {
      flushCompaniesCache([])
      return companiesCache!
    }
    companiesCache = list
    return companiesCache
  } catch (err) {
    console.error('Error reading companies.json:', err)
    companiesCache = []
    return companiesCache
  }
}

export function getCompanyById(id: string): WorkspaceCompany | undefined {
  const list = getAllCompanies()
  return list.find((c) => c.id === id || c.name === id)
}

export function saveCompany(company: WorkspaceCompany): WorkspaceCompany {
  try {
    const list = getAllCompanies().slice()
    if (!company.id) {
      company.id = 'comp_' + Math.random().toString(36).substring(2, 9)
    }
    if (!company.createdAt) {
      company.createdAt = Date.now()
    }
    const index = list.findIndex((c) => c.id === company.id)
    if (index >= 0) {
      list[index] = { ...list[index], ...company }
    } else {
      list.push(company)
    }
    flushCompaniesCache(list)
    return index >= 0 ? list[index] : company
  } catch (err) {
    console.error('Error saving company:', err)
    return company
  }
}

export function removeCompany(id: string): boolean {
  try {
    const prev = getAllCompanies()
    const list = prev.filter((c) => c.id !== id)
    if (list.length !== prev.length) {
      flushCompaniesCache(list)
    }
    return true
  } catch (err) {
    console.error('Error removing company:', err)
    return false
  }
}

export function clearAllCompanies(): boolean {
  try {
    flushCompaniesCache([])
    return true
  } catch (err) {
    console.error('Error clearing companies:', err)
    return false
  }
}

export function getCompanyStorageFilePath(): string {
  return STORAGE_FILE
}
