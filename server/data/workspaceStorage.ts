import fs from 'fs'
import path from 'path'

export interface PendingRequest {
  userId: string
  userName: string
  requestedAt: number
}

export interface CompanyDepartment {
  /** @primaryKey */
  id: string
  name: string
  /** @foreignKey -> CompanyDepartment.id */
  parentId?: string
  head?: string
}

export interface WorkspaceCompany {
  /** @primaryKey */
  id?: string
  name: string
  abbr?: string
  domain?: string
  currency?: string
  country?: string
  departments: CompanyDepartment[]
  createdAt?: number
}

export interface WorkspaceUser {
  /** @primaryKey */
  id: string
  name: string
  username: string
  password?: string
  email?: string
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  /** @foreignKey -> CompanyDepartment.id */
  departmentId?: string
  role?: string
  userType?: 'System User' | 'Employee'
  designation?: string
  /** @foreignKey -> WorkspaceUser.id */
  reportsTo?: string
  phone?: string
  status?: 'active' | 'disabled'
}

export interface WorkspaceProject {
  /** @primaryKey */
  id: string
  name: string
  code?: string
  status: 'Open' | 'Completed' | 'Cancelled' | 'On Hold'
  priority?: 'Low' | 'Medium' | 'High' | 'Urgent'
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  /** @foreignKey -> CompanyDepartment.id */
  departmentId?: string
  /** @foreignKey -> WorkspaceUser.id */
  managerId?: string
  managerName?: string
  startDate?: string
  endDate?: string
  progress?: number
  description?: string
}

export interface WorkspaceTask {
  /** @primaryKey */
  id: string
  title: string
  /** @foreignKey -> WorkspaceProject.id */
  projectId?: string
  projectName?: string
  /** @foreignKey -> WorkspaceIssue.id */
  issueId?: string
  /** @foreignKey -> WorkspaceTask.id */
  parentTaskId?: string
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  /** @foreignKey -> WorkspaceUser.id */
  assigneeId?: string
  assigneeName?: string
  status: 'Open' | 'Working' | 'Pending Review' | 'Overdue' | 'Completed' | 'Cancelled'
  priority?: 'Low' | 'Medium' | 'High' | 'Urgent'
  dueDate?: string
  progress?: number
  description?: string
}

export interface WorkspaceIssue {
  /** @primaryKey */
  id: string
  title: string
  code?: string
  /** @foreignKey -> WorkspaceProject.id */
  projectId?: string
  projectName?: string
  /** @foreignKey -> WorkspaceTask.id */
  taskId?: string
  taskTitle?: string
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  /** @foreignKey -> WorkspaceUser.id */
  reporterId?: string
  reporterName?: string
  /** @foreignKey -> WorkspaceUser.id */
  assigneeId?: string
  assigneeName?: string
  status: 'Open' | 'Replied' | 'On Hold' | 'Resolved' | 'Closed'
  priority?: 'Low' | 'Medium' | 'High' | 'Urgent'
  issueType?: 'Bug' | 'Feature Request' | 'Support' | 'Infrastructure' | 'Other'
  openingDate?: string
  resolutionDate?: string
  resolutionDetails?: string
  description?: string
}

export interface DocumentType {
  /** @primaryKey */
  id: string
  name: string
  code?: string
  description?: string
  color?: string
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
}

export interface WorkspaceDocument {
  /** @primaryKey */
  id: string
  title: string
  /** @foreignKey -> DocumentType.id */
  typeId: string
  typeName?: string
  /** @foreignKey -> WorkspaceProject.id */
  projectId?: string
  projectName?: string
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  uploadedBy: string
  uploadedAt: number
  fileName: string
  fileSize?: number
  fileType?: string
  fileData?: string
  description?: string
}

export interface MeetingRoomConfig {
  /** @primaryKey / @foreignKey -> StoredRoomLayout.id */
  roomId: string
  roomName: string
  maxUsers: number
}

export interface MeetingBooking {
  /** @primaryKey */
  id: string
  /** @foreignKey -> MeetingRoomConfig.roomId */
  roomId: string
  roomName: string
  createdAt: string
  createdAtTimestamp: number
  host: string
  /** @foreignKey -> WorkspaceUser.id */
  hostId?: string
  reason: string
  date: string
  startTime: string
  endTime: string
  startTimestamp: number
  endTimestamp: number
  participants: string[]
}

export interface ShiftType {
  /** @primaryKey */
  id: string
  name: string
  startTime: string
  endTime: string
  lateEntryGraceMinutes?: number
  earlyExitGraceMinutes?: number
  /** @foreignKey -> HolidayType.id */
  defaultHolidayTypeId?: string
  color?: string
  description?: string
  createdAt?: number
}

export interface HolidayType {
  /** @primaryKey */
  id: string
  name: string
  dates: string[]
  isDefaultVietnamHolidays: boolean
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  fromDate?: string
  toDate?: string
  description?: string
  createdAt?: number
}

export interface WorkShift {
  /** @primaryKey */
  id: string
  name: string
  isFlexible: boolean
  /** @foreignKey -> ShiftType.id */
  shiftTypeId?: string
  workingDays: number[]
  /** @foreignKey -> HolidayType.id */
  holidayTypeId?: string
  createdAt?: number
}

export interface ShiftAssignment {
  /** @primaryKey */
  id: string
  /** @foreignKey -> WorkspaceUser.id[] */
  userIds: string[]
  userNames?: string[]
  /** @foreignKey -> WorkShift.id */
  workShiftId?: string
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  isFlexible: boolean
  /** @foreignKey -> ShiftType.id */
  shiftTypeId?: string
  /** @foreignKey -> HolidayType.id */
  holidayTypeId?: string
  workingDays: number[]
  startDate: string
  endDate: string
  status?: 'Active' | 'Inactive'
  note?: string
  createdAt?: number
}

export interface AttendanceRecord {
  /** @primaryKey */
  id: string
  /** @foreignKey -> WorkspaceUser.id */
  userId: string
  userName: string
  /** @foreignKey -> ShiftAssignment.id */
  assignmentId: string
  /** @foreignKey -> WorkShift.id */
  workShiftId?: string
  /** @foreignKey -> ShiftType.id */
  shiftTypeId?: string
  shiftName: string
  isFlexible: boolean
  date: string
  checkInTime: string
  checkInTimestamp: number
  checkOutTime?: string
  checkOutTimestamp?: number
  status?: 'Present' | 'Late' | 'Half Day' | 'Absent' | 'Work From Home'
  lateEntry?: boolean
  earlyExit?: boolean
  workingHours?: number
}

export interface LeaveType {
  /** @primaryKey */
  id: string
  name: string
  code?: string
  isPaid: boolean
  color?: string
  description?: string
  createdAt?: number
}

export type LeavePeriodUnit = 'week' | 'month' | 'quarter' | 'year'

export interface LeaveAllocation {
  /** @primaryKey */
  id: string
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  companyName?: string
  /** @foreignKey -> Department.id */
  departmentId?: string
  departmentName?: string
  /** @foreignKey -> LeaveType.id */
  leaveTypeId: string
  leaveTypeName?: string
  totalDays: number
  periodUnit: LeavePeriodUnit
  allowCarryForward: boolean
  allowEncashment: boolean
  fromDate: string
  toDate: string
  note?: string
  createdAt?: number
}

export interface LeaveApplication {
  /** @primaryKey */
  id: string
  /** @foreignKey -> WorkspaceUser.id */
  userId: string
  userName: string
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  /** @foreignKey -> Department.id */
  departmentId?: string
  departmentName?: string
  /** @foreignKey -> LeaveType.id */
  leaveTypeId: string
  leaveTypeName?: string
  fromDate: string
  toDate: string
  totalDays: number
  reason: string
  status: 'Pending' | 'Approved' | 'Rejected'
  approverId?: string
  approverName?: string
  approvalNote?: string
  approvedAt?: number
  createdAt?: number
}

export interface StoredRoomLayout {
  id: string
  roomType: string
  name: string
  gridX: number
  gridY: number
  width: number
  height: number
  doorX?: number
  doorY?: number
  floor?: number
}

export interface StoredFurnitureItem {
  id: string
  itemType: string
  gridX: number
  gridY: number
  orientation?: number
  itemDirection?: string
  tint?: number
  floor?: number
}

export interface StoredChatMessage {
  author: string
  content: string
  createdAt: number
}

export interface StoredWorkspace {
  id?: string
  name: string
  description: string
  password?: string | null
  hasPassword?: boolean
  sizeType?: string
  width?: number
  height?: number
  createdAt: number
  ownerId?: string
  ownerName?: string
  shareMode?: 'free' | 'ask'
  sharedUsers?: string[]
  pendingRequests?: PendingRequest[]
  companyId?: string
  companyName?: string
  departmentId?: string
  departmentName?: string
  requireLogin?: boolean
  isParent?: boolean
  parentWorkspaceId?: string | null
  company?: WorkspaceCompany
  users?: WorkspaceUser[]
  projects?: WorkspaceProject[]
  tasks?: WorkspaceTask[]
  issues?: WorkspaceIssue[]
  documentTypes?: DocumentType[]
  documents?: WorkspaceDocument[]
  rooms?: StoredRoomLayout[]
  furnitures?: StoredFurnitureItem[]
  floorsConfig?: string
  meetingRooms?: MeetingRoomConfig[]
  meetingBookings?: MeetingBooking[]
  shiftTypes?: ShiftType[]
  holidayTypes?: HolidayType[]
  workShifts?: WorkShift[]
  shiftAssignments?: ShiftAssignment[]
  attendanceRecords?: AttendanceRecord[]
  leaveTypes?: LeaveType[]
  leaveAllocations?: LeaveAllocation[]
  leaveApplications?: LeaveApplication[]
  chatHistory?: StoredChatMessage[]
}

const STORAGE_FILE = path.join(__dirname, 'workspaces.json')

let workspaceCache: StoredWorkspace[] | null = null
const workspaceByIdCache = new Map<string, StoredWorkspace>()

function rebuildIndex(list: StoredWorkspace[]) {
  workspaceByIdCache.clear()
  for (const w of list) {
    if (w.id) workspaceByIdCache.set(w.id, w)
    else if (w.name) workspaceByIdCache.set(w.name, w)
  }
}

function ensureWorkspaceCache(): StoredWorkspace[] {
  if (workspaceCache !== null) return workspaceCache
  try {
    if (!fs.existsSync(STORAGE_FILE)) {
      workspaceCache = []
      return workspaceCache
    }
    const data = fs.readFileSync(STORAGE_FILE, 'utf-8')
    const parsed = JSON.parse(data)
    workspaceCache = Array.isArray(parsed) ? parsed : []
    rebuildIndex(workspaceCache)
    return workspaceCache
  } catch (err) {
    console.error('Error reading workspaces.json:', err)
    workspaceCache = []
    return workspaceCache
  }
}

function flushWorkspaceCache(list: StoredWorkspace[]) {
  workspaceCache = list
  rebuildIndex(list)
  fs.writeFileSync(STORAGE_FILE, JSON.stringify(list, null, 2), 'utf-8')
}

export function getAllWorkspaces(): StoredWorkspace[] {
  return ensureWorkspaceCache()
}

export function getWorkspaceById(id: string): StoredWorkspace | undefined {
  ensureWorkspaceCache()
  return (
    workspaceByIdCache.get(id) ||
    workspaceCache?.find((w) => w.id === id || (!w.id && w.name === id))
  )
}

export function saveWorkspace(workspace: StoredWorkspace) {
  try {
    const list = ensureWorkspaceCache().slice()
    const index = list.findIndex(
      (w) => (workspace.id ? w.id === workspace.id : w.name === workspace.name)
    )
    if (index >= 0) {
      list[index] = { ...list[index], ...workspace }
    } else {
      list.push(workspace)
    }
    flushWorkspaceCache(list)
  } catch (err) {
    console.error('Error saving workspace to storage:', err)
  }
}

export function updateWorkspace(id: string, updates: Partial<StoredWorkspace>): StoredWorkspace | null {
  try {
    const list = ensureWorkspaceCache().slice()
    const index = list.findIndex((w) => w.id === id || (!w.id && w.name === id))
    if (index >= 0) {
      list[index] = { ...list[index], ...updates }
      flushWorkspaceCache(list)
      return list[index]
    }
    return null
  } catch (err) {
    console.error('Error updating workspace:', err)
    return null
  }
}

export function removeWorkspace(id: string) {
  try {
    const prev = ensureWorkspaceCache()
    const list = prev.filter((w) => w.id !== id && w.name !== id)
    if (list.length !== prev.length) {
      flushWorkspaceCache(list)
    }
  } catch (err) {
    console.error('Error removing workspace from storage:', err)
  }
}

export function replaceAllWorkspaces(list: StoredWorkspace[]) {
  try {
    flushWorkspaceCache(list)
  } catch (err) {
    console.error('Error replacing workspaces in storage:', err)
  }
}

export function clearAllWorkspaces() {
  try {
    flushWorkspaceCache([])
  } catch (err) {
    console.error('Error clearing workspaces from storage:', err)
  }
}

export function getWorkspaceStorageFilePath(): string {
  return STORAGE_FILE
}

export function appendChatMessage(workspaceId: string, message: StoredChatMessage) {
  try {
    const list = ensureWorkspaceCache().slice()
    const index = list.findIndex((w) => w.id === workspaceId || w.name === workspaceId)
    if (index >= 0) {
      if (!Array.isArray(list[index].chatHistory)) {
        list[index].chatHistory = []
      }
      list[index].chatHistory!.push(message)
      if (list[index].chatHistory!.length > 100) {
        list[index].chatHistory!.shift()
      }
      flushWorkspaceCache(list)
    }
  } catch (err) {
    console.error('Error appending chat message:', err)
  }
}
