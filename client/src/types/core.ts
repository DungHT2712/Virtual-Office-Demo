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

export interface CompanyWorkspaceConfig {
  /** @foreignKey -> WorkspaceCompany.id */
  companyId?: string
  companyName: string
  /** @foreignKey -> CompanyDepartment.id */
  departmentId?: string
  departmentName?: string
  requireLogin: boolean
}

export const DEFAULT_COMPANIES: WorkspaceCompany[] = []

export const DEFAULT_WORKSPACE_CONFIG: CompanyWorkspaceConfig = {
  companyId: '',
  companyName: '',
  departmentId: '',
  departmentName: '',
  requireLogin: false,
}

export const DEFAULT_COMPANY: WorkspaceCompany = {
  id: '',
  name: '',
  abbr: '',
  domain: '',
  currency: 'VND',
  country: 'Việt Nam',
  departments: [],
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

export const DEFAULT_ISSUES: WorkspaceIssue[] = [
  {
    id: 'issue_default_1',
    title: 'Kiểm tra đồng bộ dữ liệu nhân sự giữa Core và HRMS',
    code: 'ISS-001',
    projectId: 'proj_default_1',
    projectName: 'Triển khai Văn phòng ảo SkyOffice',
    taskId: 'task_default_2',
    taskTitle: 'Tích hợp hệ thống quản trị Core & Projects Frappe',
    reporterName: 'Admin',
    assigneeName: 'Admin',
    status: 'Open',
    priority: 'High',
    issueType: 'Bug',
    openingDate: new Date().toISOString().split('T')[0],
    description: 'Đảm bảo các liên kết phòng ban, ca làm và dự án đồng nhất theo chuẩn Frappe.',
  },
]

export const DEFAULT_PROJECTS: WorkspaceProject[] = [
  {
    id: 'proj_default_1',
    name: 'Triển khai Văn phòng ảo SkyOffice',
    code: 'PROJ-001',
    status: 'Open',
    priority: 'High',
    departmentId: 'dept_tech',
    managerName: 'Admin',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    progress: 65,
    description: 'Dự án xây dựng và phát triển hệ sinh thái văn phòng tương tác',
  },
  {
    id: 'proj_default_2',
    name: 'Chiến dịch Ra mắt Sản phẩm Q4',
    code: 'PROJ-002',
    status: 'Open',
    priority: 'Medium',
    departmentId: 'dept_sales',
    managerName: 'Admin',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
    progress: 25,
    description: 'Chiến dịch marketing và tiếp cận đối tác chiến lược',
  },
]

export const DEFAULT_TASKS: WorkspaceTask[] = [
  {
    id: 'task_default_1',
    title: 'Tối ưu hóa bản đồ và thiết kế không gian làm việc',
    projectId: 'proj_default_1',
    projectName: 'Triển khai Văn phòng ảo SkyOffice',
    assigneeName: 'Admin',
    status: 'Working',
    priority: 'High',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    progress: 70,
    description: 'Thiết kế các khu vực phòng họp, bàn làm việc và tiện ích',
  },
  {
    id: 'task_default_2',
    title: 'Tích hợp hệ thống quản trị Core & Projects Frappe',
    projectId: 'proj_default_1',
    projectName: 'Triển khai Văn phòng ảo SkyOffice',
    assigneeName: 'Admin',
    status: 'Completed',
    priority: 'Urgent',
    dueDate: new Date().toISOString().split('T')[0],
    progress: 100,
    description: 'Hoàn thiện giao diện và API đồng bộ dữ liệu dự án',
  },
  {
    id: 'task_default_3',
    title: 'Soạn thảo tài liệu hướng dẫn và onboarding nhân sự mới',
    projectId: 'proj_default_2',
    projectName: 'Chiến dịch Ra mắt Sản phẩm Q4',
    assigneeName: 'Admin',
    status: 'Open',
    priority: 'Medium',
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    progress: 0,
    description: 'Chuẩn bị tài liệu hướng dẫn tham gia văn phòng ảo',
  },
]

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

export const DEFAULT_DOCUMENT_TYPES: DocumentType[] = [
  {
    id: 'doctype_spec',
    name: 'Tài liệu Kỹ thuật & Thiết kế',
    code: 'SPEC',
    description: 'Bản vẽ kỹ thuật, kiến trúc hệ thống và đặc tả thiết kế',
    color: '#38bdf8',
  },
  {
    id: 'doctype_contract',
    name: 'Hợp đồng & Pháp lý',
    code: 'CONTRACT',
    description: 'Hợp đồng dự án, thỏa thuận hợp tác và cam kết bảo mật',
    color: '#f59e0b',
  },
  {
    id: 'doctype_report',
    name: 'Báo cáo & Biên bản cuộc họp',
    code: 'REPORT',
    description: 'Báo cáo tiến độ tuần, biên bản họp giao ban',
    color: '#10b981',
  },
  {
    id: 'doctype_manual',
    name: 'Hướng dẫn sử dụng & Quy trình',
    code: 'MANUAL',
    description: 'Quy trình nội bộ, tài liệu onboarding thành viên',
    color: '#a855f7',
  },
]

export const DEFAULT_DOCUMENTS: WorkspaceDocument[] = [
  {
    id: 'doc_default_1',
    title: 'Kiến trúc Hạ tầng Không gian Ảo 2.0',
    typeId: 'doctype_spec',
    typeName: 'Tài liệu Kỹ thuật & Thiết kế',
    projectId: 'proj_default_1',
    projectName: 'Triển khai Văn phòng ảo SkyOffice',
    uploadedBy: 'Admin',
    uploadedAt: Date.now() - 3600000 * 24,
    fileName: 'Architecture_SkyOffice_v2.pdf',
    fileSize: 2450000,
    fileType: 'application/pdf',
    description: 'Sơ đồ luồng dữ liệu Phaser 3 và Colyseus WebSocket Server',
  },
  {
    id: 'doc_default_2',
    title: 'Kế hoạch Phân bổ Ngân sách Marketing Q4',
    typeId: 'doctype_report',
    typeName: 'Báo cáo & Biên bản cuộc họp',
    projectId: 'proj_default_2',
    projectName: 'Chiến dịch Ra mắt Sản phẩm Q4',
    uploadedBy: 'Admin',
    uploadedAt: Date.now() - 3600000 * 8,
    fileName: 'Marketing_Budget_Q4.xlsx',
    fileSize: 840000,
    fileType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    description: 'Bảng tính chi tiết dự toán chi phí quảng bá đa kênh',
  },
]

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
  createdAt: string // format dd/mm/yyyy - h:m:s
  createdAtTimestamp: number
  host: string
  /** @foreignKey -> WorkspaceUser.id */
  hostId?: string
  reason: string
  date: string // YYYY-MM-DD
  startTime: string // HH:mm
  endTime: string // HH:mm
  startTimestamp: number
  endTimestamp: number
  participants: string[]
}

export interface ShiftType {
  /** @primaryKey */
  id: string
  name: string
  startTime: string // HH:mm
  endTime: string // HH:mm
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
  dates: string[] // YYYY-MM-DD[]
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
  isFlexible: boolean // Chấm công tự do
  /** @foreignKey -> ShiftType.id */
  shiftTypeId?: string
  workingDays: number[] // 0 = CN, 1 = T2 ... 6 = T7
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
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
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
  date: string // YYYY-MM-DD
  checkInTime: string // HH:mm:ss
  checkInTimestamp: number
  checkOutTime?: string // HH:mm:ss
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
  fromDate: string // YYYY-MM-DD
  toDate: string // YYYY-MM-DD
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
  fromDate: string // YYYY-MM-DD
  toDate: string // YYYY-MM-DD
  totalDays: number
  reason: string
  status: 'Pending' | 'Approved' | 'Rejected'
  approverId?: string
  approverName?: string
  approvalNote?: string
  approvedAt?: number
  createdAt?: number
}

export function formatCreationDateTime(date: Date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  const h = String(date.getHours()).padStart(2, '0')
  const m = String(date.getMinutes()).padStart(2, '0')
  const s = String(date.getSeconds()).padStart(2, '0')
  return `${dd}/${mm}/${yyyy} - ${h}:${m}:${s}`
}
