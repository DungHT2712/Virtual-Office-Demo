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

export const DEFAULT_COMPANIES: WorkspaceCompany[] = [
  {
    id: 'comp_voc',
    name: 'Virtual Office Co.',
    abbr: 'VOC',
    domain: 'office.local',
    currency: 'VND',
    country: 'Việt Nam',
    departments: [
      { id: 'dept_bod', name: 'Ban Giám Đốc', head: 'CEO' },
      { id: 'dept_tech', name: 'Kỹ Thuật & Công Nghệ', head: 'CTO' },
      { id: 'dept_sales', name: 'Kinh Doanh & Tiếp Thị', head: 'Head of Sales' },
      { id: 'dept_hr', name: 'Nhân Sự & Hành Chính', head: 'HR Lead' },
      { id: 'dept_fin', name: 'Tài Chính & Kế Toán', head: 'Chief Accountant' },
    ],
    createdAt: 1700000000000,
  },
  {
    id: 'comp_frappe',
    name: 'Frappe Enterprise',
    abbr: 'FRAPPE',
    domain: 'frappe.io',
    currency: 'USD',
    country: 'Global',
    departments: [
      { id: 'dept_fr_core', name: 'Core Engineering', head: 'Lead Architect' },
      { id: 'dept_fr_support', name: 'Customer Success', head: 'Support Lead' },
      { id: 'dept_fr_ops', name: 'Operations & HR', head: 'COO' },
    ],
    createdAt: 1700000000000,
  },
]

let companiesCache: WorkspaceCompany[] | null = null

function flushCompaniesCache(list: WorkspaceCompany[]) {
  companiesCache = list
  fs.writeFileSync(STORAGE_FILE, JSON.stringify(list, null, 2), 'utf-8')
}

export function getAllCompanies(): WorkspaceCompany[] {
  if (companiesCache !== null) return companiesCache
  try {
    if (!fs.existsSync(STORAGE_FILE)) {
      flushCompaniesCache([...DEFAULT_COMPANIES])
      return companiesCache!
    }
    const data = fs.readFileSync(STORAGE_FILE, 'utf-8')
    const list = JSON.parse(data)
    if (!Array.isArray(list)) {
      flushCompaniesCache([...DEFAULT_COMPANIES])
      return companiesCache!
    }
    companiesCache = list
    return companiesCache
  } catch (err) {
    console.error('Error reading companies.json:', err)
    companiesCache = [...DEFAULT_COMPANIES]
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
