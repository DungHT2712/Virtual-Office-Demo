import {
  HolidayType,
  ShiftAssignment,
  ShiftType,
  WorkShift,
  WorkspaceUser,
} from '../types/core'

export interface VietnamHolidayItem {
  date: string // YYYY-MM-DD
  label: string
}

// Ngày nghỉ bắt buộc theo Bộ luật Lao động Việt Nam (Điều 112):
// - Tết Dương lịch (1 ngày: 01/01)
// - Tết Âm lịch (5 ngày)
// - Giỗ Tổ Hùng Vương (1 ngày: 10/03 ÂL)
// - Ngày Chiến thắng (1 ngày: 30/04)
// - Ngày Quốc tế Lao động (1 ngày: 01/05)
// - Ngày Quốc khánh (2 ngày: 02/09 và 1 ngày liền kề)
const LUNAR_HOLIDAYS_BY_YEAR: Record<number, VietnamHolidayItem[]> = {
  2024: [
    { date: '2024-02-08', label: 'Tết Nguyên Đán (29 Tết)' },
    { date: '2024-02-09', label: 'Tết Nguyên Đán (30 Tết)' },
    { date: '2024-02-10', label: 'Tết Nguyên Đán (Mùng 1)' },
    { date: '2024-02-11', label: 'Tết Nguyên Đán (Mùng 2)' },
    { date: '2024-02-12', label: 'Tết Nguyên Đán (Mùng 3)' },
    { date: '2024-04-18', label: 'Giỗ Tổ Hùng Vương (10/3 ÂL)' },
  ],
  2025: [
    { date: '2025-01-28', label: 'Tết Nguyên Đán (29 Tết)' },
    { date: '2025-01-29', label: 'Tết Nguyên Đán (Mùng 1)' },
    { date: '2025-01-30', label: 'Tết Nguyên Đán (Mùng 2)' },
    { date: '2025-01-31', label: 'Tết Nguyên Đán (Mùng 3)' },
    { date: '2025-02-01', label: 'Tết Nguyên Đán (Mùng 4)' },
    { date: '2025-04-07', label: 'Giỗ Tổ Hùng Vương (10/3 ÂL)' },
  ],
  2026: [
    { date: '2026-02-16', label: 'Tết Nguyên Đán (29 Tết)' },
    { date: '2026-02-17', label: 'Tết Nguyên Đán (Mùng 1)' },
    { date: '2026-02-18', label: 'Tết Nguyên Đán (Mùng 2)' },
    { date: '2026-02-19', label: 'Tết Nguyên Đán (Mùng 3)' },
    { date: '2026-02-20', label: 'Tết Nguyên Đán (Mùng 4)' },
    { date: '2026-04-26', label: 'Giỗ Tổ Hùng Vương (10/3 ÂL)' },
  ],
  2027: [
    { date: '2027-02-05', label: 'Tết Nguyên Đán (29 Tết)' },
    { date: '2027-02-06', label: 'Tết Nguyên Đán (Mùng 1)' },
    { date: '2027-02-07', label: 'Tết Nguyên Đán (Mùng 2)' },
    { date: '2027-02-08', label: 'Tết Nguyên Đán (Mùng 3)' },
    { date: '2027-02-09', label: 'Tết Nguyên Đán (Mùng 4)' },
    { date: '2027-04-16', label: 'Giỗ Tổ Hùng Vương (10/3 ÂL)' },
  ],
  2028: [
    { date: '2028-01-25', label: 'Tết Nguyên Đán (29 Tết)' },
    { date: '2028-01-26', label: 'Tết Nguyên Đán (Mùng 1)' },
    { date: '2028-01-27', label: 'Tết Nguyên Đán (Mùng 2)' },
    { date: '2028-01-28', label: 'Tết Nguyên Đán (Mùng 3)' },
    { date: '2028-01-29', label: 'Tết Nguyên Đán (Mùng 4)' },
    { date: '2028-04-04', label: 'Giỗ Tổ Hùng Vương (10/3 ÂL)' },
  ],
}

export function getVietnamMandatoryHolidays(year: number): VietnamHolidayItem[] {
  const fixed: VietnamHolidayItem[] = [
    { date: `${year}-01-01`, label: 'Tết Dương lịch (01/01)' },
    { date: `${year}-04-30`, label: 'Ngày Giải phóng miền Nam (30/04)' },
    { date: `${year}-05-01`, label: 'Ngày Quốc tế Lao động (01/05)' },
    { date: `${year}-09-02`, label: 'Ngày Quốc khánh (02/09)' },
    { date: `${year}-09-03`, label: 'Nghỉ liền kề Quốc khánh (03/09)' },
  ]
  const lunar = LUNAR_HOLIDAYS_BY_YEAR[year] || []
  const combined = [...fixed, ...lunar]
  combined.sort((a, b) => a.date.localeCompare(b.date))
  return combined
}

export function getVietnamHolidayLabelMap(years: number[] = [2025, 2026, 2027, 2028]): Record<string, string> {
  const map: Record<string, string> = {}
  years.forEach((y) => {
    getVietnamMandatoryHolidays(y).forEach((item) => {
      map[item.date] = item.label
    })
  })
  return map
}

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return ''
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export function parseTimeToMinutes(hhmm?: string): number | null {
  if (!hhmm || !hhmm.includes(':')) return null
  const [hStr, mStr] = hhmm.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

export function formatMinutesToHHmm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes))
  const h = String(Math.floor(clamped / 60)).padStart(2, '0')
  const m = String(clamped % 60).padStart(2, '0')
  return `${h}:${m}`
}

export const WEEKDAY_LABELS: { value: number; short: string; full: string }[] = [
  { value: 1, short: 'T2', full: 'Thứ 2' },
  { value: 2, short: 'T3', full: 'Thứ 3' },
  { value: 3, short: 'T4', full: 'Thứ 4' },
  { value: 4, short: 'T5', full: 'Thứ 5' },
  { value: 5, short: 'T6', full: 'Thứ 6' },
  { value: 6, short: 'T7', full: 'Thứ 7' },
  { value: 0, short: 'CN', full: 'Chủ nhật' },
]

export function doesAssignmentMatchUser(
  assignment: ShiftAssignment,
  currentUserId: string,
  currentUserName: string,
  workspaceUsers: WorkspaceUser[],
  authUser?: { id?: string; name?: string; username?: string } | null
): boolean {
  const candidateIds = new Set<string>()
  if (currentUserId) candidateIds.add(currentUserId)
  if (authUser?.id) candidateIds.add(authUser.id)

  const normalizedNames = new Set<string>()
  if (currentUserName) normalizedNames.add(currentUserName.trim().toLowerCase())
  if (authUser?.name) normalizedNames.add(authUser.name.trim().toLowerCase())
  if (authUser?.username) normalizedNames.add(authUser.username.trim().toLowerCase())

  workspaceUsers.forEach((u) => {
    const uName = (u.name || '').trim().toLowerCase()
    const uUsername = (u.username || '').trim().toLowerCase()
    if ((uName && normalizedNames.has(uName)) || (uUsername && normalizedNames.has(uUsername))) {
      if (u.id) candidateIds.add(u.id)
    }
  })

  if (Array.isArray(assignment.userIds)) {
    for (const id of assignment.userIds) {
      if (candidateIds.has(id)) return true
    }
  }

  if (Array.isArray(assignment.userNames)) {
    for (const name of assignment.userNames) {
      if (name && normalizedNames.has(name.trim().toLowerCase())) return true
    }
  }

  return false
}

export interface EvaluatedDayShift {
  assignment: ShiftAssignment
  workShift?: WorkShift
  shiftType?: ShiftType
  holidayType?: HolidayType
  isFlexible: boolean
  isWorkingDay: boolean
  isHoliday: boolean
  holidayLabel?: string
  shiftName: string
  startTime?: string
  endTime?: string
  checkInWindowStartMinutes?: number
  checkInWindowEndMinutes?: number
  canCheckInNow: boolean
}

export function evaluateAssignmentForDate(
  assignment: ShiftAssignment,
  dateStr: string,
  now: Date,
  shiftTypes: ShiftType[],
  holidayTypes: HolidayType[],
  workShifts: WorkShift[]
): EvaluatedDayShift | null {
  if (!assignment || assignment.status === 'Inactive') return null
  if (!assignment.startDate || !assignment.endDate) return null
  if (dateStr < assignment.startDate || dateStr > assignment.endDate) return null

  const [y, m, d] = dateStr.split('-').map(Number)
  const targetDate = new Date(y, m - 1, d)
  const weekday = targetDate.getDay()

  const workShift = assignment.workShiftId
    ? workShifts.find((ws) => ws.id === assignment.workShiftId)
    : undefined

  const isFlexible = workShift ? workShift.isFlexible : (assignment.isFlexible ?? false)
  const shiftTypeId = workShift
    ? workShift.isFlexible
      ? undefined
      : workShift.shiftTypeId
    : assignment.shiftTypeId
  const shiftType = !isFlexible && shiftTypeId
    ? shiftTypes.find((st) => st.id === shiftTypeId)
    : undefined

  const holidayTypeId = workShift ? workShift.holidayTypeId : assignment.holidayTypeId
  const holidayType = holidayTypeId
    ? holidayTypes.find((ht) => ht.id === holidayTypeId)
    : undefined

  const workingDays =
    workShift?.workingDays && workShift.workingDays.length > 0
      ? workShift.workingDays
      : Array.isArray(assignment.workingDays) && assignment.workingDays.length > 0
      ? assignment.workingDays
      : [0, 1, 2, 3, 4, 5, 6]

  const isHoliday = Boolean(holidayType && Array.isArray(holidayType.dates) && holidayType.dates.includes(dateStr))
  const isWorkingDay = !isHoliday && workingDays.includes(weekday)

  const shiftName = isFlexible
    ? workShift?.name || 'Chấm công tự do'
    : shiftType?.name || workShift?.name || 'Ca làm'

  const todayStr = toLocalDateString(now)
  const isToday = dateStr === todayStr
  const nowMinutes = now.getHours() * 60 + now.getMinutes()

  let checkInWindowStartMinutes: number | undefined
  let checkInWindowEndMinutes: number | undefined
  let canCheckInNow = false

  if (isWorkingDay && isToday) {
    if (isFlexible) {
      checkInWindowStartMinutes = 0
      checkInWindowEndMinutes = 23 * 60 + 59
      canCheckInNow = true
    } else if (shiftType) {
      const startMin = parseTimeToMinutes(shiftType.startTime)
      if (startMin !== null) {
        // Hiển thị và có tác dụng trước giờ bắt đầu làm 30p và sau giờ kết thúc ca cho đến cuối ngày (23:59)
        checkInWindowStartMinutes = Math.max(0, startMin - 30)
        checkInWindowEndMinutes = 23 * 60 + 59
        canCheckInNow =
          nowMinutes >= checkInWindowStartMinutes && nowMinutes <= checkInWindowEndMinutes
      }
    }
  }

  return {
    assignment,
    workShift,
    shiftType,
    holidayType,
    isFlexible,
    isWorkingDay,
    isHoliday,
    holidayLabel: isHoliday ? holidayType?.name : undefined,
    shiftName,
    startTime: shiftType?.startTime,
    endTime: shiftType?.endTime,
    checkInWindowStartMinutes,
    checkInWindowEndMinutes,
    canCheckInNow,
  }
}
