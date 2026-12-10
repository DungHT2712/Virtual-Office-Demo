import React, { useEffect, useMemo, useState } from 'react'
import styled from 'styled-components'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import OutlinedInput from '@mui/material/OutlinedInput'
import ListItemText from '@mui/material/ListItemText'
import Alert from '@mui/material/Alert'

import CloseIcon from '@mui/icons-material/Close'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import EventBusyIcon from '@mui/icons-material/EventBusy'
import WorkHistoryIcon from '@mui/icons-material/WorkHistory'
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import FactCheckIcon from '@mui/icons-material/FactCheck'
import EditIcon from '@mui/icons-material/Edit'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import TodayIcon from '@mui/icons-material/Today'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import SaveIcon from '@mui/icons-material/Save'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline'

import { useAppDispatch, useAppSelector } from '../hooks'
import {
  closeShiftDialog,
  setShiftActiveTab,
  setShiftData,
} from '../stores/ShiftStore'
import { setErrorNotice, setSuccessNotice } from '../stores/WorkspaceStore'
import {
  AttendanceRecord,
  HolidayType,
  ShiftAssignment,
  ShiftType,
  WorkShift,
  WorkspaceUser,
} from '../types/core'
import {
  EvaluatedDayShift,
  WEEKDAY_LABELS,
  evaluateAssignmentForDate,
  formatDisplayDate,
  formatMinutesToHHmm,
  getVietnamHolidayLabelMap,
  getVietnamMandatoryHolidays,
  parseTimeToMinutes,
  toLocalDateString,
} from '../utils/shiftUtils'
import phaserGame from '../PhaserGame'
import Game from '../scenes/Game'

const SHIFT_COLOR_PRESETS = [
  '#38bdf8',
  '#10b981',
  '#f59e0b',
  '#a855f7',
  '#ec4899',
  '#6366f1',
]

const DialogHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff;

  .title-group {
    display: flex;
    align-items: center;
    gap: 10px;

    .icon-box {
      width: 36px;
      height: 36px;
      border-radius: 9px;
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(56, 189, 248, 0.2));
      border: 1px solid rgba(16, 185, 129, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #34d399;
    }

    h2 {
      font-size: 17px;
      font-weight: 700;
      margin: 0;
      color: #f8fafc;
    }

    span {
      font-size: 12px;
      color: #94a3b8;
    }
  }
`

const TabContainer = styled.div`
  background: #0f172a;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);

  .MuiTabs-indicator {
    background-color: #34d399;
    height: 3px;
  }

  .MuiTab-root {
    color: #94a3b8;
    font-size: 12.5px;
    font-weight: 600;
    text-transform: none;
    min-height: 46px;

    &.Mui-selected {
      color: #34d399;
    }
  }
`

const ContentWrapper = styled.div`
  padding: 18px 20px;
  background: #0f172a;
  color: #f8fafc;
  min-height: 460px;
  max-height: 70vh;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.16);
    border-radius: 4px;
  }
`

const PanelCard = styled.div`
  background: rgba(30, 41, 59, 0.58);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
`

const SectionTitle = styled.div`
  font-size: 13px;
  font-weight: 700;
  color: #34d399;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`

const FormGrid = styled.div<{ $cols?: number }>`
  display: grid;
  grid-template-columns: repeat(${(p) => p.$cols || 2}, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
`

const ItemRow = styled.div<{ $accent?: string }>`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-left: 3px solid ${(p) => p.$accent || '#34d399'};
  border-radius: 10px;
  margin-bottom: 10px;
`

const WeekdayBtn = styled.button<{ $active: boolean }>`
  padding: 6px 11px;
  border-radius: 8px;
  border: 1px solid ${(p) => (p.$active ? '#34d399' : 'rgba(255, 255, 255, 0.14)')};
  background: ${(p) => (p.$active ? 'rgba(16, 185, 129, 0.22)' : 'rgba(15, 23, 42, 0.7)')};
  color: ${(p) => (p.$active ? '#6ee7b7' : '#94a3b8')};
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: #34d399;
    color: #f8fafc;
  }
`

const MiniCalendarGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
`

const MiniDayCell = styled.button<{
  $selected: boolean
  $isHolidayHint?: boolean
  $isOtherMonth?: boolean
}>`
  height: 32px;
  border-radius: 7px;
  border: 1px solid
    ${(p) =>
      p.$selected
        ? '#f59e0b'
        : p.$isHolidayHint
        ? 'rgba(239, 68, 68, 0.45)'
        : 'rgba(255, 255, 255, 0.08)'};
  background: ${(p) =>
    p.$selected
      ? 'rgba(245, 158, 11, 0.3)'
      : p.$isOtherMonth
      ? 'rgba(15, 23, 42, 0.3)'
      : 'rgba(15, 23, 42, 0.7)'};
  color: ${(p) => (p.$selected ? '#fde68a' : p.$isOtherMonth ? '#475569' : '#e2e8f0')};
  font-size: 11.5px;
  font-weight: ${(p) => (p.$selected ? 700 : 500)};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: all 0.15s ease;

  &:hover {
    border-color: #f59e0b;
    background: rgba(245, 158, 11, 0.2);
  }
`

const RosterTableWrapper = styled.div`
  overflow-x: auto;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.7);
`

const RosterTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  min-width: 580px;

  th,
  td {
    border: 1px solid rgba(255, 255, 255, 0.07);
    padding: 6px;
    font-size: 11px;
    vertical-align: top;
  }

  th {
    background: rgba(30, 41, 59, 0.9);
    color: #cbd5e1;
    font-weight: 700;
    text-align: center;
  }
`

const darkInputSx = {
  '& .MuiOutlinedInput-root': {
    color: '#f8fafc',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.18)' },
    '&:hover fieldset': { borderColor: 'rgba(52, 211, 153, 0.5)' },
    '&.Mui-focused fieldset': { borderColor: '#34d399' },
  },
  '& .MuiInputLabel-root': { color: '#94a3b8' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#34d399' },
  '& input::-webkit-calendar-picker-indicator': { filter: 'invert(1)' },
}

const darkMenuProps = {
  PaperProps: {
    sx: {
      bgcolor: '#1e293b',
      color: '#f8fafc',
      border: '1px solid rgba(255,255,255,0.14)',
      maxHeight: 300,
    },
  },
}

interface Props {
  users?: WorkspaceUser[]
}

export default function ShiftManagementDialog({ users = [] }: Props) {
  const dispatch = useAppDispatch()
  const isOpen = useAppSelector((state) => state.shift.isShiftDialogOpen)
  const activeTab = useAppSelector((state) => state.shift.activeTab)
  const shiftTypes = useAppSelector((state) => state.shift.shiftTypes)
  const holidayTypes = useAppSelector((state) => state.shift.holidayTypes)
  const workShifts = useAppSelector((state) => state.shift.workShifts)
  const shiftAssignments = useAppSelector((state) => state.shift.shiftAssignments)
  const attendanceRecords = useAppSelector((state) => state.shift.attendanceRecords)

  const roomId = useAppSelector((state) => state.room.roomId)
  const currentUserId = useAppSelector((state) => state.user.userId)
  const currentUserName = useAppSelector((state) => state.user.playerName)

  // Đảm bảo danh sách nhân viên luôn có ít nhất user hiện tại nếu Workspace chưa cấu hình thêm user
  const effectiveUsers = useMemo<WorkspaceUser[]>(() => {
    const map = new Map<string, WorkspaceUser>()
    users.forEach((u) => {
      if (u && u.id) map.set(u.id, u)
    })
    if (map.size === 0 && currentUserId) {
      map.set(currentUserId, {
        id: currentUserId,
        name: currentUserName || 'Tôi',
        username: (currentUserName || 'user').toLowerCase().replace(/\s+/g, ''),
        role: 'Thành viên',
        status: 'active',
      })
    }
    return Array.from(map.values())
  }, [users, currentUserId, currentUserName])

  // Tắt phím di chuyển Phaser khi đang mở modal nhập liệu
  useEffect(() => {
    const game = phaserGame?.scene?.keys?.game as Game | undefined
    if (isOpen) {
      game?.disableKeys?.()
    } else {
      game?.enableKeys?.()
    }
  }, [isOpen])

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const notifyError = (text: string) => {
    setFeedback({ type: 'error', text })
    dispatch(setErrorNotice(text))
  }

  const notifySuccess = (text: string) => {
    setFeedback({ type: 'success', text })
    dispatch(setSuccessNotice(text))
  }

  useEffect(() => {
    if (!feedback) return
    const t = setTimeout(() => setFeedback(null), 4000)
    return () => clearTimeout(t)
  }, [feedback])

  // ================= TAB 0: LOẠI CA LÀM =================
  const [editingShiftTypeId, setEditingShiftTypeId] = useState<string | null>(null)
  const [stName, setStName] = useState('')
  const [stStartTime, setStStartTime] = useState('08:00')
  const [stEndTime, setStEndTime] = useState('17:00')
  const [stLateGrace, setStLateGrace] = useState<number>(0)
  const [stEarlyGrace, setStEarlyGrace] = useState<number>(0)
  const [stDefaultHolidayId, setStDefaultHolidayId] = useState('')
  const [stColor, setStColor] = useState(SHIFT_COLOR_PRESETS[0])
  const [stDesc, setStDesc] = useState('')

  const resetShiftTypeForm = () => {
    setEditingShiftTypeId(null)
    setStName('')
    setStStartTime('08:00')
    setStEndTime('17:00')
    setStLateGrace(0)
    setStEarlyGrace(0)
    setStDefaultHolidayId('')
    setStColor(SHIFT_COLOR_PRESETS[0])
    setStDesc('')
  }

  const handleSaveShiftType = async () => {
    if (!roomId) return
    if (!stName.trim()) {
      notifyError('Vui lòng nhập tên loại ca làm!')
      return
    }
    if (!stStartTime || !stEndTime) {
      notifyError('Vui lòng chọn thời gian bắt đầu và kết thúc!')
      return
    }
    try {
      const res = await fetch(`/api/workspaces/${roomId}/shift-types`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingShiftTypeId || undefined,
          name: stName.trim(),
          startTime: stStartTime,
          endTime: stEndTime,
          lateEntryGraceMinutes: Math.max(0, Number(stLateGrace) || 0),
          earlyExitGraceMinutes: Math.max(0, Number(stEarlyGrace) || 0),
          defaultHolidayTypeId: stDefaultHolidayId || undefined,
          color: stColor,
          description: stDesc.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể lưu loại ca làm')
        return
      }
      dispatch(setShiftData(data))
      notifySuccess(editingShiftTypeId ? 'Đã cập nhật loại ca làm' : 'Đã thêm loại ca làm')
      resetShiftTypeForm()
    } catch (err) {
      notifyError('Lỗi kết nối khi lưu loại ca làm')
    }
  }

  const handleDeleteShiftType = async (itemId: string) => {
    if (!roomId) return
    try {
      const res = await fetch(`/api/workspaces/${roomId}/shift-types/${itemId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        dispatch(setShiftData(data))
        notifySuccess('Đã xóa loại ca làm')
        if (editingShiftTypeId === itemId) resetShiftTypeForm()
      }
    } catch (err) {
      notifyError('Lỗi khi xóa loại ca làm')
    }
  }

  // ================= TAB 1: LOẠI NGÀY NGHỈ =================
  const [editingHolidayId, setEditingHolidayId] = useState<string | null>(null)
  const [htName, setHtName] = useState('')
  const [htDates, setHtDates] = useState<string[]>([])
  const [htDefaultVN, setHtDefaultVN] = useState(false)
  const [htDesc, setHtDesc] = useState('')
  const [quickDateInput, setQuickDateInput] = useState(toLocalDateString())
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear())
  const [pickerMonth, setPickerMonth] = useState(() => new Date().getMonth()) // 0..11

  const vnHolidayLabelMap = useMemo(
    () => getVietnamHolidayLabelMap([pickerYear - 1, pickerYear, pickerYear + 1, 2025, 2026, 2027, 2028]),
    [pickerYear]
  )

  const resetHolidayForm = () => {
    setEditingHolidayId(null)
    setHtName('')
    setHtDates([])
    setHtDefaultVN(false)
    setHtDesc('')
  }

  const toggleDateInHoliday = (dateStr: string) => {
    setHtDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr].sort()
    )
  }

  const handleToggleDefaultVNHolidays = (checked: boolean) => {
    setHtDefaultVN(checked)
    const vnDatesThisYear = getVietnamMandatoryHolidays(pickerYear).map((h) => h.date)
    const vnDatesNextYear = getVietnamMandatoryHolidays(pickerYear + 1).map((h) => h.date)
    const allVnDates = Array.from(new Set([...vnDatesThisYear, ...vnDatesNextYear]))

    if (checked) {
      setHtDates((prev) => Array.from(new Set([...prev, ...allVnDates])).sort())
      if (!htName.trim()) {
        setHtName(`Ngày lễ Việt Nam ${pickerYear}`)
      }
    } else {
      const vnSet = new Set(allVnDates)
      setHtDates((prev) => prev.filter((d) => !vnSet.has(d)))
    }
  }

  const handleSaveHolidayType = async () => {
    if (!roomId) return
    if (!htName.trim()) {
      notifyError('Vui lòng nhập tên loại ngày nghỉ!')
      return
    }
    try {
      const res = await fetch(`/api/workspaces/${roomId}/holiday-types`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingHolidayId || undefined,
          name: htName.trim(),
          dates: htDates,
          isDefaultVietnamHolidays: htDefaultVN,
          description: htDesc.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể lưu loại ngày nghỉ')
        return
      }
      dispatch(setShiftData(data))
      notifySuccess(editingHolidayId ? 'Đã cập nhật loại ngày nghỉ' : 'Đã thêm loại ngày nghỉ')
      resetHolidayForm()
    } catch (err) {
      notifyError('Lỗi kết nối khi lưu loại ngày nghỉ')
    }
  }

  const handleDeleteHolidayType = async (itemId: string) => {
    if (!roomId) return
    try {
      const res = await fetch(`/api/workspaces/${roomId}/holiday-types/${itemId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        dispatch(setShiftData(data))
        notifySuccess('Đã xóa loại ngày nghỉ')
        if (editingHolidayId === itemId) resetHolidayForm()
      }
    } catch (err) {
      notifyError('Lỗi khi xóa loại ngày nghỉ')
    }
  }

  // Lưới lịch chọn nhiều ngày trong Tab Loại ngày nghỉ
  const pickerCells = useMemo(() => {
    const firstDay = new Date(pickerYear, pickerMonth, 1)
    const startWeekday = (firstDay.getDay() + 6) % 7 // T2=0 .. CN=6
    const daysInMonth = new Date(pickerYear, pickerMonth + 1, 0).getDate()
    const cells: { dateStr: string; day: number; isOtherMonth: boolean }[] = []

    const prevMonthLast = new Date(pickerYear, pickerMonth, 0).getDate()
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = prevMonthLast - i
      const dt = new Date(pickerYear, pickerMonth - 1, d)
      cells.push({ dateStr: toLocalDateString(dt), day: d, isOtherMonth: true })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(pickerYear, pickerMonth, d)
      cells.push({ dateStr: toLocalDateString(dt), day: d, isOtherMonth: false })
    }
    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - (startWeekday + daysInMonth) + 1
      const dt = new Date(pickerYear, pickerMonth + 1, nextDay)
      cells.push({ dateStr: toLocalDateString(dt), day: dt.getDate(), isOtherMonth: true })
    }
    return cells
  }, [pickerYear, pickerMonth])

  // ================= TAB 2: CA LÀM =================
  const [editingWorkShiftId, setEditingWorkShiftId] = useState<string | null>(null)
  const [wsName, setWsName] = useState('')
  const [wsIsFlexible, setWsIsFlexible] = useState(false)
  const [wsShiftTypeId, setWsShiftTypeId] = useState('')
  const [wsWorkingDays, setWsWorkingDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [wsHolidayTypeId, setWsHolidayTypeId] = useState('')

  const resetWorkShiftForm = () => {
    setEditingWorkShiftId(null)
    setWsName('')
    setWsIsFlexible(false)
    setWsShiftTypeId('')
    setWsWorkingDays([1, 2, 3, 4, 5])
    setWsHolidayTypeId('')
  }

  const toggleWorkShiftDay = (dayVal: number) => {
    setWsWorkingDays((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal]
    )
  }

  const handleSaveWorkShift = async () => {
    if (!roomId) return
    if (!wsName.trim()) {
      notifyError('Vui lòng nhập tên ca làm!')
      return
    }
    if (!wsIsFlexible && !wsShiftTypeId) {
      notifyError('Vui lòng chọn loại ca làm hoặc tích chọn Chấm công tự do!')
      return
    }
    if (wsWorkingDays.length === 0) {
      notifyError('Vui lòng chọn ít nhất 1 ngày làm trong tuần!')
      return
    }
    try {
      const res = await fetch(`/api/workspaces/${roomId}/work-shifts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingWorkShiftId || undefined,
          name: wsName.trim(),
          isFlexible: wsIsFlexible,
          shiftTypeId: wsIsFlexible ? undefined : wsShiftTypeId,
          workingDays: wsWorkingDays,
          holidayTypeId: wsHolidayTypeId || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể lưu ca làm')
        return
      }
      dispatch(setShiftData(data))
      notifySuccess(editingWorkShiftId ? 'Đã cập nhật ca làm' : 'Đã tạo ca làm mới')
      resetWorkShiftForm()
    } catch (err) {
      notifyError('Lỗi kết nối khi lưu ca làm')
    }
  }

  const handleDeleteWorkShift = async (itemId: string) => {
    if (!roomId) return
    try {
      const res = await fetch(`/api/workspaces/${roomId}/work-shifts/${itemId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        dispatch(setShiftData(data))
        notifySuccess('Đã xóa ca làm')
        if (editingWorkShiftId === itemId) resetWorkShiftForm()
      }
    } catch (err) {
      notifyError('Lỗi khi xóa ca làm')
    }
  }

  // ================= TAB 3: PHÂN CA LÀM =================
  const todayStr = toLocalDateString()
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null)
  const [saUserIds, setSaUserIds] = useState<string[]>([])
  const [saWorkShiftId, setSaWorkShiftId] = useState('')
  const [saStartDate, setSaStartDate] = useState(todayStr)
  const [saEndDate, setSaEndDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 30)
    return toLocalDateString(d)
  })
  const [saNote, setSaNote] = useState('')
  const [saStatus, setSaStatus] = useState<'Active' | 'Inactive'>('Active')
  const [attFilterUserId, setAttFilterUserId] = useState<string>('ALL')
  const [attFilterDate, setAttFilterDate] = useState<string>('')

  const selectedAssignmentWorkShift = useMemo(
    () => workShifts.find((w) => w.id === saWorkShiftId),
    [workShifts, saWorkShiftId]
  )

  const resetAssignmentForm = () => {
    setEditingAssignmentId(null)
    setSaUserIds([])
    setSaWorkShiftId('')
    setSaStartDate(toLocalDateString())
    const d = new Date()
    d.setDate(d.getDate() + 30)
    setSaEndDate(toLocalDateString(d))
    setSaNote('')
    setSaStatus('Active')
  }

  const handleSaveAssignment = async () => {
    if (!roomId) return
    if (saUserIds.length === 0) {
      notifyError('Vui lòng chọn ít nhất một nhân viên để phân ca!')
      return
    }
    if (!selectedAssignmentWorkShift) {
      notifyError('Vui lòng chọn ca làm để gán cho nhân viên!')
      return
    }
    if (!saStartDate || !saEndDate || saStartDate > saEndDate) {
      notifyError('Ngày bắt đầu hiệu lực phải nhỏ hơn hoặc bằng ngày hết hiệu lực!')
      return
    }

    const selectedNames = saUserIds.map(
      (uid) => effectiveUsers.find((u) => u.id === uid)?.name || uid
    )

    try {
      const res = await fetch(`/api/workspaces/${roomId}/shift-assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingAssignmentId || undefined,
          userIds: saUserIds,
          userNames: selectedNames,
          workShiftId: selectedAssignmentWorkShift.id,
          isFlexible: selectedAssignmentWorkShift.isFlexible,
          shiftTypeId: selectedAssignmentWorkShift.isFlexible
            ? undefined
            : selectedAssignmentWorkShift.shiftTypeId,
          holidayTypeId: selectedAssignmentWorkShift.holidayTypeId || undefined,
          workingDays: selectedAssignmentWorkShift.workingDays,
          startDate: saStartDate,
          endDate: saEndDate,
          status: saStatus,
          note: saNote.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể lưu phân ca làm')
        return
      }
      dispatch(setShiftData(data))
      notifySuccess(editingAssignmentId ? 'Đã cập nhật phân ca làm' : 'Đã phân ca làm thành công')
      resetAssignmentForm()
    } catch (err) {
      notifyError('Lỗi kết nối khi lưu phân ca làm')
    }
  }

  const handleDeleteAssignment = async (itemId: string) => {
    if (!roomId) return
    try {
      const res = await fetch(`/api/workspaces/${roomId}/shift-assignments/${itemId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        dispatch(setShiftData(data))
        notifySuccess('Đã xóa phân ca làm')
        if (editingAssignmentId === itemId) resetAssignmentForm()
      }
    } catch (err) {
      notifyError('Lỗi khi xóa phân ca làm')
    }
  }

  // ================= TAB 4: BẢNG PHÂN CA (NGÀY / TUẦN / THÁNG) =================
  const [rosterView, setRosterView] = useState<'day' | 'week' | 'month'>('week')
  const [rosterCursorDate, setRosterCursorDate] = useState<string>(todayStr)
  const [rosterFilterUserId, setRosterFilterUserId] = useState<string>('ALL')

  const rosterEmployees = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>()
    effectiveUsers.forEach((u) => map.set(u.id, { id: u.id, name: u.name }))
    shiftAssignments.forEach((a) => {
      a.userIds.forEach((uid, idx) => {
        if (!map.has(uid)) {
          map.set(uid, { id: uid, name: a.userNames?.[idx] || uid })
        }
      })
    })
    const list = Array.from(map.values())
    if (rosterFilterUserId === 'ALL') return list
    return list.filter((e) => e.id === rosterFilterUserId)
  }, [effectiveUsers, shiftAssignments, rosterFilterUserId])

  const shiftRosterCursor = (delta: number) => {
    const [y, m, d] = rosterCursorDate.split('-').map(Number)
    const dt = new Date(y, m - 1, d)
    if (rosterView === 'day') {
      dt.setDate(dt.getDate() + delta)
    } else if (rosterView === 'week') {
      dt.setDate(dt.getDate() + delta * 7)
    } else {
      dt.setMonth(dt.getMonth() + delta)
    }
    setRosterCursorDate(toLocalDateString(dt))
  }

  const weekDates = useMemo(() => {
    const [y, m, d] = rosterCursorDate.split('-').map(Number)
    const dt = new Date(y, m - 1, d)
    const offsetToMonday = (dt.getDay() + 6) % 7
    dt.setDate(dt.getDate() - offsetToMonday)
    return Array.from({ length: 7 }, (_, i) => {
      const item = new Date(dt)
      item.setDate(dt.getDate() + i)
      return {
        dateStr: toLocalDateString(item),
        dayNum: item.getDate(),
        monthNum: item.getMonth() + 1,
        label: WEEKDAY_LABELS[i].full,
        short: WEEKDAY_LABELS[i].short,
      }
    })
  }, [rosterCursorDate])

  const monthGridCells = useMemo(() => {
    const [y, m] = rosterCursorDate.split('-').map(Number)
    const first = new Date(y, m - 1, 1)
    const startOffset = (first.getDay() + 6) % 7
    const daysInMonth = new Date(y, m, 0).getDate()
    const cells: { dateStr: string; day: number; isOtherMonth: boolean }[] = []

    const prevLast = new Date(y, m - 1, 0).getDate()
    for (let i = startOffset - 1; i >= 0; i--) {
      const dt = new Date(y, m - 2, prevLast - i)
      cells.push({ dateStr: toLocalDateString(dt), day: dt.getDate(), isOtherMonth: true })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(y, m - 1, d)
      cells.push({ dateStr: toLocalDateString(dt), day: d, isOtherMonth: false })
    }
    while (cells.length % 7 !== 0) {
      const dt = new Date(y, m, cells.length - (startOffset + daysInMonth) + 1)
      cells.push({ dateStr: toLocalDateString(dt), day: dt.getDate(), isOtherMonth: true })
    }
    return cells
  }, [rosterCursorDate])

  const rosterShiftsByEmpAndDate = useMemo(() => {
    const map = new Map<string, EvaluatedDayShift[]>()
    if (activeTab !== 4) return map
    const now = new Date()
    const targetDates =
      rosterView === 'day'
        ? [rosterCursorDate]
        : rosterView === 'week'
        ? weekDates.map((w) => w.dateStr)
        : monthGridCells.map((c) => c.dateStr)
    const uniqueDates = Array.from(new Set(targetDates))

    rosterEmployees.forEach((emp) => {
      const empNameLower = emp.name.toLowerCase()
      const matchingAssignments = shiftAssignments.filter(
        (a) =>
          a.userIds.includes(emp.id) ||
          Boolean(a.userNames?.some((n) => n.toLowerCase() === empNameLower))
      )
      uniqueDates.forEach((dateStr) => {
        const results: EvaluatedDayShift[] = []
        matchingAssignments.forEach((a) => {
          const evaluated = evaluateAssignmentForDate(
            a,
            dateStr,
            now,
            shiftTypes,
            holidayTypes,
            workShifts
          )
          if (evaluated) results.push(evaluated)
        })
        map.set(`${emp.id}::${dateStr}`, results)
      })
    })
    return map
  }, [
    activeTab,
    rosterView,
    rosterCursorDate,
    weekDates,
    monthGridCells,
    rosterEmployees,
    shiftAssignments,
    shiftTypes,
    holidayTypes,
    workShifts,
  ])

  const attendanceByEmpAndDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord[]>()
    if (activeTab !== 4) return map
    rosterEmployees.forEach((emp) => {
      const empNameLower = emp.name.toLowerCase()
      attendanceRecords.forEach((r) => {
        if (r.userId === emp.id || r.userName.toLowerCase() === empNameLower) {
          const key = `${emp.id}::${r.date}`
          const list = map.get(key)
          if (list) list.push(r)
          else map.set(key, [r])
        }
      })
    })
    return map
  }, [activeTab, rosterEmployees, attendanceRecords])

  const getEmployeeShiftsOnDate = (empId: string, _empName: string, dateStr: string) =>
    rosterShiftsByEmpAndDate.get(`${empId}::${dateStr}`) || []

  return (
    <Dialog
      open={isOpen}
      onClose={() => dispatch(closeShiftDialog())}
      maxWidth={false}
      fullWidth
      sx={{
        '& .MuiDialog-container': {
          '@media (min-width: 960px)': {
            paddingLeft: '268px',
            paddingRight: '16px',
          },
        },
      }}
      PaperProps={{
        sx: {
          backgroundColor: '#0f172a',
          color: '#f8fafc',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
          overflow: 'hidden',
          maxWidth: '700px',
          width: '100%',
          margin: '16px auto',
        },
      }}
    >
      <DialogHeader>
        <div className="title-group">
          <div className="icon-box">
            <WorkHistoryIcon />
          </div>
          <div>
            <h2>Quản Lý Ca Làm &amp; Chấm Công</h2>
            <span>Thiết lập loại ca, ngày nghỉ, phân ca nhân sự và theo dõi bảng phân ca</span>
          </div>
        </div>
        <IconButton
          size="small"
          onClick={() => dispatch(closeShiftDialog())}
          sx={{ color: '#94a3b8', '&:hover': { color: '#ffffff' } }}
        >
          <CloseIcon />
        </IconButton>
      </DialogHeader>

      <TabContainer>
        <Tabs
          value={activeTab}
          onChange={(_, val) => dispatch(setShiftActiveTab(val))}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab icon={<AccessTimeIcon sx={{ fontSize: 17 }} />} iconPosition="start" label={`Loại ca làm (${shiftTypes.length})`} />
          <Tab icon={<EventBusyIcon sx={{ fontSize: 17 }} />} iconPosition="start" label={`Loại ngày nghỉ (${holidayTypes.length})`} />
          <Tab icon={<WorkHistoryIcon sx={{ fontSize: 17 }} />} iconPosition="start" label={`Ca làm (${workShifts.length})`} />
          <Tab icon={<AssignmentIndIcon sx={{ fontSize: 17 }} />} iconPosition="start" label={`Phân ca làm (${shiftAssignments.length})`} />
          <Tab icon={<CalendarMonthIcon sx={{ fontSize: 17 }} />} iconPosition="start" label="Bảng phân ca" />
          <Tab icon={<FactCheckIcon sx={{ fontSize: 17 }} />} iconPosition="start" label={`Chấm công (${attendanceRecords.length})`} />
        </Tabs>
      </TabContainer>

      <ContentWrapper>
        {feedback && (
          <Alert
            severity={feedback.type}
            onClose={() => setFeedback(null)}
            sx={{
              mb: 2,
              bgcolor: feedback.type === 'error' ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.16)',
              color: feedback.type === 'error' ? '#fecaca' : '#a7f3d0',
              border: `1px solid ${
                feedback.type === 'error' ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'
              }`,
            }}
          >
            {feedback.text}
          </Alert>
        )}
        {/* ================= TAB 0: LOẠI CA LÀM ================= */}
        {activeTab === 0 && (
          <>
            <PanelCard>
              <SectionTitle>
                <span>{editingShiftTypeId ? 'Cập nhật loại ca làm' : 'Tạo loại ca làm mới'}</span>
                {editingShiftTypeId && (
                  <Button size="small" onClick={resetShiftTypeForm} sx={{ color: '#94a3b8', textTransform: 'none' }}>
                    Hủy sửa
                  </Button>
                )}
              </SectionTitle>
              <FormGrid $cols={3}>
                <TextField
                  label="Tên loại ca làm"
                  placeholder="VD: Ca hành chính, Ca sáng..."
                  size="small"
                  value={stName}
                  onChange={(e) => setStName(e.target.value)}
                  sx={darkInputSx}
                />
                <TextField
                  label="Thời gian bắt đầu"
                  type="time"
                  size="small"
                  value={stStartTime}
                  onChange={(e) => setStStartTime(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={darkInputSx}
                />
                <TextField
                  label="Thời gian kết thúc"
                  type="time"
                  size="small"
                  value={stEndTime}
                  onChange={(e) => setStEndTime(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={darkInputSx}
                />
              </FormGrid>

              <FormGrid $cols={3} style={{ marginTop: 12 }}>
                <TextField
                  label="Cho phép đi muộn (phút)"
                  type="number"
                  size="small"
                  inputProps={{ min: 0, max: 180 }}
                  value={stLateGrace}
                  onChange={(e) => setStLateGrace(Math.max(0, Number(e.target.value) || 0))}
                  sx={darkInputSx}
                />
                <TextField
                  label="Cho phép về sớm (phút)"
                  type="number"
                  size="small"
                  inputProps={{ min: 0, max: 180 }}
                  value={stEarlyGrace}
                  onChange={(e) => setStEarlyGrace(Math.max(0, Number(e.target.value) || 0))}
                  sx={darkInputSx}
                />
                <FormControl size="small" fullWidth sx={darkInputSx}>
                  <InputLabel>Bộ ngày nghỉ mặc định (Holiday List)</InputLabel>
                  <Select
                    value={stDefaultHolidayId}
                    label="Bộ ngày nghỉ mặc định (Holiday List)"
                    onChange={(e) => setStDefaultHolidayId(e.target.value)}
                    MenuProps={darkMenuProps}
                  >
                    <MenuItem value="">-- Không mặc định --</MenuItem>
                    {holidayTypes.map((ht) => (
                      <MenuItem key={ht.id} value={ht.id}>
                        {ht.name} ({(ht.dates || []).length} ngày)
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </FormGrid>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginTop: 12 }}>
                <TextField
                  label="Mô tả (tùy chọn)"
                  size="small"
                  value={stDesc}
                  onChange={(e) => setStDesc(e.target.value)}
                  sx={{ ...darkInputSx, flex: 1, minWidth: 220 }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>Màu:</span>
                  {SHIFT_COLOR_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setStColor(c)}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        backgroundColor: c,
                        border: stColor === c ? '2px solid #ffffff' : '2px solid transparent',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
                <Button
                  variant="contained"
                  startIcon={editingShiftTypeId ? <SaveIcon /> : <AddCircleOutlineIcon />}
                  onClick={handleSaveShiftType}
                  sx={{
                    bgcolor: '#10b981',
                    color: '#0f172a',
                    fontWeight: 700,
                    textTransform: 'none',
                    '&:hover': { bgcolor: '#34d399' },
                  }}
                >
                  {editingShiftTypeId ? 'Lưu cập nhật' : 'Thêm loại ca làm'}
                </Button>
              </div>
            </PanelCard>

            <PanelCard>
              <SectionTitle>Danh sách loại ca làm ({shiftTypes.length})</SectionTitle>
              {shiftTypes.length === 0 ? (
                <Alert severity="info" sx={{ bgcolor: 'rgba(56,189,248,0.1)', color: '#bae6fd' }}>
                  Chưa có loại ca làm nào. Hãy tạo loại ca làm đầu tiên ở trên (ví dụ: Ca hành chính 08:00 - 17:00).
                </Alert>
              ) : (
                shiftTypes.map((st) => {
                  const startMin = parseTimeToMinutes(st.startTime)
                  const checkInFrom = startMin !== null ? formatMinutesToHHmm(Math.max(0, startMin - 30)) : st.startTime
                  return (
                    <ItemRow key={st.id} $accent={st.color || '#38bdf8'}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 14, color: '#f8fafc' }}>{st.name}</strong>
                          <Chip
                            size="small"
                            label={`${st.startTime} - ${st.endTime}`}
                            sx={{
                              height: 22,
                              bgcolor: `${st.color || '#38bdf8'}22`,
                              color: st.color || '#38bdf8',
                              fontWeight: 700,
                            }}
                          />
                          <Chip
                            size="small"
                            label={`Chấm công: ${checkInFrom} - 23:59`}
                            sx={{
                              height: 22,
                              bgcolor: 'rgba(16, 185, 129, 0.14)',
                              color: '#6ee7b7',
                              fontSize: 11,
                            }}
                          />
                          {(st.lateEntryGraceMinutes || 0) > 0 && (
                            <Chip
                              size="small"
                              label={`Trễ cho phép: ${st.lateEntryGraceMinutes}p`}
                              sx={{ height: 22, bgcolor: 'rgba(245,158,11,0.14)', color: '#fbbf24', fontSize: 11 }}
                            />
                          )}
                          {(st.earlyExitGraceMinutes || 0) > 0 && (
                            <Chip
                              size="small"
                              label={`Về sớm cho phép: ${st.earlyExitGraceMinutes}p`}
                              sx={{ height: 22, bgcolor: 'rgba(168,85,247,0.14)', color: '#d8b4fe', fontSize: 11 }}
                            />
                          )}
                        </div>
                        {st.description && (
                          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>{st.description}</div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <Tooltip title="Chỉnh sửa">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setEditingShiftTypeId(st.id)
                              setStName(st.name)
                              setStStartTime(st.startTime)
                              setStEndTime(st.endTime)
                              setStLateGrace(st.lateEntryGraceMinutes || 0)
                              setStEarlyGrace(st.earlyExitGraceMinutes || 0)
                              setStDefaultHolidayId(st.defaultHolidayTypeId || '')
                              setStColor(st.color || SHIFT_COLOR_PRESETS[0])
                              setStDesc(st.description || '')
                            }}
                            sx={{ color: '#38bdf8' }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Xóa">
                          <IconButton size="small" onClick={() => handleDeleteShiftType(st.id)} sx={{ color: '#f87171' }}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    </ItemRow>
                  )
                })
              )}
            </PanelCard>
          </>
        )}

        {/* ================= TAB 1: LOẠI NGÀY NGHỈ ================= */}
        {activeTab === 1 && (
          <>
            <PanelCard>
              <SectionTitle>
                <span>{editingHolidayId ? 'Cập nhật loại ngày nghỉ' : 'Tạo loại ngày nghỉ mới'}</span>
                {editingHolidayId && (
                  <Button size="small" onClick={resetHolidayForm} sx={{ color: '#94a3b8', textTransform: 'none' }}>
                    Hủy sửa
                  </Button>
                )}
              </SectionTitle>

              <FormGrid $cols={2}>
                <TextField
                  label="Tên loại ngày nghỉ"
                  placeholder="VD: Ngày lễ Việt Nam, Nghỉ bảo trì..."
                  size="small"
                  value={htName}
                  onChange={(e) => setHtName(e.target.value)}
                  sx={darkInputSx}
                />
                <TextField
                  label="Ghi chú / Mô tả"
                  size="small"
                  value={htDesc}
                  onChange={(e) => setHtDesc(e.target.value)}
                  sx={darkInputSx}
                />
              </FormGrid>

              <div style={{ marginTop: 10 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={htDefaultVN}
                      onChange={(e) => handleToggleDefaultVNHolidays(e.target.checked)}
                      sx={{ color: '#f59e0b', '&.Mui-checked': { color: '#f59e0b' } }}
                    />
                  }
                  label={
                    <span style={{ fontSize: 13, color: '#fde68a', fontWeight: 600 }}>
                      Ngày nghỉ mặc định (Tự động cập nhật các ngày nghỉ bắt buộc của Việt Nam vào danh sách)
                    </span>
                  }
                />
              </div>

              {/* Date Picker cho phép chọn nhiều ngày */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: 14,
                  marginTop: 10,
                }}
              >
                <div
                  style={{
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 10,
                    padding: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <IconButton
                      size="small"
                      onClick={() => {
                        if (pickerMonth === 0) {
                          setPickerMonth(11)
                          setPickerYear((y) => y - 1)
                        } else {
                          setPickerMonth((m) => m - 1)
                        }
                      }}
                      sx={{ color: '#cbd5e1' }}
                    >
                      <ChevronLeftIcon fontSize="small" />
                    </IconButton>
                    <strong style={{ fontSize: 13 }}>
                      Tháng {String(pickerMonth + 1).padStart(2, '0')} / {pickerYear}
                    </strong>
                    <IconButton
                      size="small"
                      onClick={() => {
                        if (pickerMonth === 11) {
                          setPickerMonth(0)
                          setPickerYear((y) => y + 1)
                        } else {
                          setPickerMonth((m) => m + 1)
                        }
                      }}
                      sx={{ color: '#cbd5e1' }}
                    >
                      <ChevronRightIcon fontSize="small" />
                    </IconButton>
                  </div>

                  <MiniCalendarGrid style={{ marginBottom: 4 }}>
                    {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
                      <div key={w} style={{ textAlign: 'center', fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>
                        {w}
                      </div>
                    ))}
                  </MiniCalendarGrid>
                  <MiniCalendarGrid>
                    {pickerCells.map((c) => {
                      const selected = htDates.includes(c.dateStr)
                      const vnLabel = vnHolidayLabelMap[c.dateStr]
                      return (
                        <Tooltip key={c.dateStr} title={vnLabel ? `${formatDisplayDate(c.dateStr)} • ${vnLabel}` : formatDisplayDate(c.dateStr)}>
                          <MiniDayCell
                            type="button"
                            $selected={selected}
                            $isHolidayHint={Boolean(vnLabel)}
                            $isOtherMonth={c.isOtherMonth}
                            onClick={() => toggleDateInHoliday(c.dateStr)}
                          >
                            {c.day}
                          </MiniDayCell>
                        </Tooltip>
                      )
                    })}
                  </MiniCalendarGrid>

                  <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                    <TextField
                      type="date"
                      size="small"
                      value={quickDateInput}
                      onChange={(e) => setQuickDateInput(e.target.value)}
                      sx={{ ...darkInputSx, flex: 1 }}
                    />
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        if (quickDateInput && !htDates.includes(quickDateInput)) {
                          setHtDates((prev) => [...prev, quickDateInput].sort())
                        }
                      }}
                      sx={{ borderColor: '#f59e0b', color: '#fbbf24', textTransform: 'none' }}
                    >
                      + Thêm
                    </Button>
                  </div>
                </div>

                <div
                  style={{
                    background: 'rgba(15, 23, 42, 0.55)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 10,
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <strong style={{ fontSize: 13, color: '#fbbf24' }}>
                        Danh sách ngày nghỉ đã chọn ({htDates.length} ngày)
                      </strong>
                      {htDates.length > 0 && (
                        <Button
                          size="small"
                          onClick={() => setHtDates([])}
                          sx={{ color: '#f87171', fontSize: 11, textTransform: 'none' }}
                        >
                          Xóa tất cả
                        </Button>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 205, overflowY: 'auto' }}>
                      {htDates.length === 0 ? (
                        <span style={{ fontSize: 12, color: '#64748b' }}>
                          Bấm trực tiếp lên lịch bên trái để chọn nhiều ngày nghỉ, hoặc tích chọn &quot;Ngày nghỉ mặc định&quot;.
                        </span>
                      ) : (
                        htDates.map((d) => {
                          const vnLabel = vnHolidayLabelMap[d]
                          return (
                            <Chip
                              key={d}
                              size="small"
                              label={vnLabel ? `${formatDisplayDate(d)} • ${vnLabel}` : formatDisplayDate(d)}
                              onDelete={() => toggleDateInHoliday(d)}
                              sx={{
                                bgcolor: vnLabel ? 'rgba(239, 68, 68, 0.18)' : 'rgba(245, 158, 11, 0.18)',
                                color: vnLabel ? '#fca5a5' : '#fde68a',
                                border: `1px solid ${vnLabel ? 'rgba(239,68,68,0.4)' : 'rgba(245,158,11,0.35)'}`,
                                '& .MuiChip-deleteIcon': { color: 'inherit' },
                              }}
                            />
                          )
                        })
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                    <Button
                      variant="contained"
                      startIcon={editingHolidayId ? <SaveIcon /> : <AddCircleOutlineIcon />}
                      onClick={handleSaveHolidayType}
                      sx={{
                        bgcolor: '#f59e0b',
                        color: '#0f172a',
                        fontWeight: 700,
                        textTransform: 'none',
                        '&:hover': { bgcolor: '#fbbf24' },
                      }}
                    >
                      {editingHolidayId ? 'Lưu loại ngày nghỉ' : 'Thêm loại ngày nghỉ'}
                    </Button>
                  </div>
                </div>
              </div>
            </PanelCard>

            <PanelCard>
              <SectionTitle>Danh sách loại ngày nghỉ ({holidayTypes.length})</SectionTitle>
              {holidayTypes.length === 0 ? (
                <Alert severity="info" sx={{ bgcolor: 'rgba(245,158,11,0.1)', color: '#fde68a' }}>
                  Chưa có loại ngày nghỉ nào được thiết lập.
                </Alert>
              ) : (
                holidayTypes.map((ht) => (
                  <ItemRow key={ht.id} $accent="#f59e0b">
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 14 }}>{ht.name}</strong>
                        <Chip
                          size="small"
                          label={`${ht.dates.length} ngày`}
                          sx={{ height: 21, bgcolor: 'rgba(245, 158, 11, 0.18)', color: '#fbbf24', fontWeight: 700 }}
                        />
                        {ht.isDefaultVietnamHolidays && (
                          <Chip
                            size="small"
                            label="Ngày lễ bắt buộc VN"
                            sx={{ height: 21, bgcolor: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5', fontSize: 11 }}
                          />
                        )}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                        {ht.dates.slice(0, 10).map((d) => (
                          <span
                            key={d}
                            style={{
                              fontSize: 11,
                              padding: '1px 6px',
                              borderRadius: 6,
                              background: 'rgba(255,255,255,0.06)',
                              color: '#cbd5e1',
                            }}
                          >
                            {formatDisplayDate(d)}
                          </span>
                        ))}
                        {ht.dates.length > 10 && (
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>+{ht.dates.length - 10} ngày khác</span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Tooltip title="Chỉnh sửa">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setEditingHolidayId(ht.id)
                            setHtName(ht.name)
                            setHtDates(ht.dates || [])
                            setHtDefaultVN(Boolean(ht.isDefaultVietnamHolidays))
                            setHtDesc(ht.description || '')
                          }}
                          sx={{ color: '#38bdf8' }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Xóa">
                        <IconButton size="small" onClick={() => handleDeleteHolidayType(ht.id)} sx={{ color: '#f87171' }}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </ItemRow>
                ))
              )}
            </PanelCard>
          </>
        )}

        {/* ================= TAB 2: CA LÀM ================= */}
        {activeTab === 2 && (
          <>
            <PanelCard>
              <SectionTitle>
                <span>{editingWorkShiftId ? 'Cập nhật ca làm' : 'Tạo ca làm mới'}</span>
                {editingWorkShiftId && (
                  <Button size="small" onClick={resetWorkShiftForm} sx={{ color: '#94a3b8', textTransform: 'none' }}>
                    Hủy sửa
                  </Button>
                )}
              </SectionTitle>

              <FormGrid $cols={2}>
                <TextField
                  label="Tên ca làm"
                  placeholder="VD: Ca hành chính T2-T6, Ca linh hoạt..."
                  size="small"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  sx={darkInputSx}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={wsIsFlexible}
                      onChange={(e) => {
                        setWsIsFlexible(e.target.checked)
                        if (e.target.checked) setWsShiftTypeId('')
                      }}
                      sx={{ color: '#34d399', '&.Mui-checked': { color: '#34d399' } }}
                    />
                  }
                  label={
                    <span style={{ fontSize: 13, color: '#6ee7b7', fontWeight: 600 }}>
                      Chấm công tự do (Không cần chọn loại ca làm)
                    </span>
                  }
                />
              </FormGrid>

              <FormGrid $cols={2} style={{ marginTop: 12 }}>
                <FormControl size="small" fullWidth disabled={wsIsFlexible} sx={darkInputSx}>
                  <InputLabel>Loại ca làm {wsIsFlexible ? '(Không cần khi chấm công tự do)' : ''}</InputLabel>
                  <Select
                    value={wsShiftTypeId}
                    label={`Loại ca làm ${wsIsFlexible ? '(Không cần khi chấm công tự do)' : ''}`}
                    onChange={(e) => {
                      const nextId = e.target.value
                      setWsShiftTypeId(nextId)
                      const picked = shiftTypes.find((s) => s.id === nextId)
                      if (picked?.defaultHolidayTypeId && !wsHolidayTypeId) {
                        setWsHolidayTypeId(picked.defaultHolidayTypeId)
                      }
                    }}
                    MenuProps={darkMenuProps}
                  >
                    {shiftTypes.map((st) => (
                      <MenuItem key={st.id} value={st.id}>
                        {st.name} ({st.startTime} - {st.endTime})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl size="small" fullWidth sx={darkInputSx}>
                  <InputLabel>Loại ngày nghỉ</InputLabel>
                  <Select
                    value={wsHolidayTypeId}
                    label="Loại ngày nghỉ"
                    onChange={(e) => setWsHolidayTypeId(e.target.value)}
                    MenuProps={darkMenuProps}
                  >
                    <MenuItem value="">Không áp dụng</MenuItem>
                    {holidayTypes.map((ht) => (
                      <MenuItem key={ht.id} value={ht.id}>
                        {ht.name} ({ht.dates.length} ngày)
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </FormGrid>

              <div style={{ marginTop: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: '#cbd5e1' }}>Ngày làm trong tuần:</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Button size="small" onClick={() => setWsWorkingDays([1, 2, 3, 4, 5])} sx={{ fontSize: 11, color: '#38bdf8', textTransform: 'none' }}>
                      T2 - T6
                    </Button>
                    <Button size="small" onClick={() => setWsWorkingDays([1, 2, 3, 4, 5, 6])} sx={{ fontSize: 11, color: '#38bdf8', textTransform: 'none' }}>
                      T2 - T7
                    </Button>
                    <Button size="small" onClick={() => setWsWorkingDays([1, 2, 3, 4, 5, 6, 0])} sx={{ fontSize: 11, color: '#38bdf8', textTransform: 'none' }}>
                      Cả tuần
                    </Button>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {WEEKDAY_LABELS.map((wd) => (
                      <WeekdayBtn
                        key={wd.value}
                        type="button"
                        $active={wsWorkingDays.includes(wd.value)}
                        onClick={() => toggleWorkShiftDay(wd.value)}
                      >
                        {wd.full}
                      </WeekdayBtn>
                    ))}
                  </div>
                  <Button
                    variant="contained"
                    startIcon={editingWorkShiftId ? <SaveIcon /> : <AddCircleOutlineIcon />}
                    onClick={handleSaveWorkShift}
                    sx={{
                      bgcolor: '#10b981',
                      color: '#0f172a',
                      fontWeight: 700,
                      textTransform: 'none',
                      '&:hover': { bgcolor: '#34d399' },
                    }}
                  >
                    {editingWorkShiftId ? 'Lưu ca làm' : 'Thêm ca làm'}
                  </Button>
                </div>
              </div>
            </PanelCard>

            <PanelCard>
              <SectionTitle>Danh sách ca làm ({workShifts.length})</SectionTitle>
              {workShifts.length === 0 ? (
                <Alert severity="info" sx={{ bgcolor: 'rgba(16,185,129,0.1)', color: '#a7f3d0' }}>
                  Chưa có ca làm nào. Hãy tạo ca làm (chọn loại ca làm hoặc chấm công tự do, ngày làm trong tuần và loại ngày nghỉ).
                </Alert>
              ) : (
                workShifts.map((ws) => {
                  const st = ws.shiftTypeId ? shiftTypes.find((x) => x.id === ws.shiftTypeId) : undefined
                  const ht = ws.holidayTypeId ? holidayTypes.find((x) => x.id === ws.holidayTypeId) : undefined
                  const dayLabels = WEEKDAY_LABELS.filter((w) => ws.workingDays.includes(w.value)).map((w) => w.short)
                  return (
                    <ItemRow key={ws.id} $accent={ws.isFlexible ? '#a855f7' : st?.color || '#10b981'}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 14 }}>{ws.name}</strong>
                          {ws.isFlexible ? (
                            <Chip
                              size="small"
                              label="Chấm công tự do"
                              sx={{ height: 22, bgcolor: 'rgba(168, 85, 247, 0.2)', color: '#d8b4fe', fontWeight: 700 }}
                            />
                          ) : st ? (
                            <Chip
                              size="small"
                              label={`${st.name} (${st.startTime} - ${st.endTime})`}
                              sx={{ height: 22, bgcolor: 'rgba(56, 189, 248, 0.18)', color: '#38bdf8', fontWeight: 700 }}
                            />
                          ) : (
                            <Chip size="small" label="Loại ca đã xóa" color="error" sx={{ height: 22 }} />
                          )}
                          <Chip
                            size="small"
                            label={`Làm: ${dayLabels.join(', ') || 'Chưa chọn'}`}
                            sx={{ height: 22, bgcolor: 'rgba(255,255,255,0.08)', color: '#e2e8f0' }}
                          />
                          {ht && (
                            <Chip
                              size="small"
                              label={`Nghỉ: ${ht.name}`}
                              sx={{ height: 22, bgcolor: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24' }}
                            />
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <Tooltip title="Chỉnh sửa">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setEditingWorkShiftId(ws.id)
                              setWsName(ws.name)
                              setWsIsFlexible(ws.isFlexible)
                              setWsShiftTypeId(ws.shiftTypeId || '')
                              setWsWorkingDays(ws.workingDays || [1, 2, 3, 4, 5])
                              setWsHolidayTypeId(ws.holidayTypeId || '')
                            }}
                            sx={{ color: '#38bdf8' }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Xóa">
                          <IconButton size="small" onClick={() => handleDeleteWorkShift(ws.id)} sx={{ color: '#f87171' }}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    </ItemRow>
                  )
                })
              )}
            </PanelCard>
          </>
        )}

        {/* ================= TAB 3: PHÂN CA LÀM ================= */}
        {activeTab === 3 && (
          <>
            <PanelCard>
              <SectionTitle>
                <span>{editingAssignmentId ? 'Cập nhật phân ca làm' : 'Phân ca làm cho nhân viên'}</span>
                {editingAssignmentId && (
                  <Button size="small" onClick={resetAssignmentForm} sx={{ color: '#94a3b8', textTransform: 'none' }}>
                    Hủy sửa
                  </Button>
                )}
              </SectionTitle>

              <FormGrid $cols={2}>
                <FormControl size="small" fullWidth sx={darkInputSx}>
                  <InputLabel>Chọn nhân viên (nhiều user)</InputLabel>
                  <Select
                    multiple
                    value={saUserIds}
                    onChange={(e) => {
                      const val = e.target.value
                      setSaUserIds(typeof val === 'string' ? val.split(',') : val)
                    }}
                    input={<OutlinedInput label="Chọn nhân viên (nhiều user)" />}
                    renderValue={(selected) =>
                      (selected as string[])
                        .map((id) => effectiveUsers.find((u) => u.id === id)?.name || id)
                        .join(', ')
                    }
                    MenuProps={darkMenuProps}
                  >
                    {effectiveUsers.map((u) => (
                      <MenuItem key={u.id} value={u.id}>
                        <Checkbox
                          checked={saUserIds.includes(u.id)}
                          sx={{ color: '#34d399', '&.Mui-checked': { color: '#34d399' } }}
                        />
                        <ListItemText
                          primary={u.name}
                          secondary={u.role ? `${u.username} • ${u.role}` : u.username}
                          secondaryTypographyProps={{ sx: { color: '#94a3b8', fontSize: 11 } }}
                        />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl size="small" fullWidth sx={darkInputSx}>
                  <InputLabel>Chọn Ca làm</InputLabel>
                  <Select
                    value={saWorkShiftId}
                    label="Chọn Ca làm"
                    onChange={(e) => setSaWorkShiftId(e.target.value)}
                    MenuProps={darkMenuProps}
                  >
                    {workShifts.length === 0 ? (
                      <MenuItem value="" disabled>
                        Chưa có ca làm nào — hãy tạo ở tab Ca làm
                      </MenuItem>
                    ) : (
                      workShifts.map((ws) => (
                        <MenuItem key={ws.id} value={ws.id}>
                          {ws.name} {ws.isFlexible ? '(Chấm công tự do)' : ''}
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </FormControl>
              </FormGrid>

              <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Button
                    size="small"
                    onClick={() => setSaUserIds(effectiveUsers.map((u) => u.id))}
                    sx={{ fontSize: 11, color: '#38bdf8', textTransform: 'none' }}
                  >
                    Chọn tất cả user ({effectiveUsers.length})
                  </Button>
                  {saUserIds.length > 0 && (
                    <Button
                      size="small"
                      onClick={() => setSaUserIds([])}
                      sx={{ fontSize: 11, color: '#94a3b8', textTransform: 'none' }}
                    >
                      Bỏ chọn
                    </Button>
                  )}
                </div>
                {workShifts.length === 0 && (
                  <Button
                    size="small"
                    onClick={() => dispatch(setShiftActiveTab(2))}
                    sx={{ fontSize: 11, color: '#34d399', textTransform: 'none' }}
                  >
                    + Đi tới tạo Ca làm
                  </Button>
                )}
              </div>

              {/* Thông tin ca làm ở chế độ chỉ đọc (Read-only) */}
              {(() => {
                const roShiftType =
                  selectedAssignmentWorkShift && !selectedAssignmentWorkShift.isFlexible && selectedAssignmentWorkShift.shiftTypeId
                    ? shiftTypes.find((st) => st.id === selectedAssignmentWorkShift.shiftTypeId)
                    : undefined
                const roHolidayType =
                  selectedAssignmentWorkShift && selectedAssignmentWorkShift.holidayTypeId
                    ? holidayTypes.find((ht) => ht.id === selectedAssignmentWorkShift.holidayTypeId)
                    : undefined
                const roShiftTypeText = !selectedAssignmentWorkShift
                  ? '— Chưa chọn ca làm —'
                  : selectedAssignmentWorkShift.isFlexible
                  ? 'Chấm công tự do (Không theo loại ca cố định)'
                  : roShiftType
                  ? `${roShiftType.name} (${roShiftType.startTime} - ${roShiftType.endTime})`
                  : 'Loại ca làm không tồn tại'
                const roHolidayText = !selectedAssignmentWorkShift
                  ? '— Chưa chọn ca làm —'
                  : roHolidayType
                  ? `${roHolidayType.name} (${roHolidayType.dates.length} ngày)`
                  : 'Không áp dụng'
                const roWorkingDays = selectedAssignmentWorkShift?.workingDays || []

                return (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.5)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8 }}>
                      Thông tin ca làm (Chỉ đọc)
                    </div>
                    <FormGrid $cols={2}>
                      <TextField
                        label="Loại ca làm / Chế độ chấm công"
                        size="small"
                        value={roShiftTypeText}
                        InputProps={{ readOnly: true }}
                        disabled
                        sx={darkInputSx}
                      />
                      <TextField
                        label="Loại ngày nghỉ"
                        size="small"
                        value={roHolidayText}
                        InputProps={{ readOnly: true }}
                        disabled
                        sx={darkInputSx}
                      />
                    </FormGrid>
                    <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                      <span style={{ fontSize: 11.5, color: '#94a3b8', marginRight: 4 }}>Ngày làm trong tuần:</span>
                      {selectedAssignmentWorkShift ? (
                        WEEKDAY_LABELS.map((wd) => {
                          const active = roWorkingDays.includes(wd.value)
                          return (
                            <Chip
                              key={wd.value}
                              size="small"
                              label={wd.short}
                              sx={{
                                height: 22,
                                fontSize: 11,
                                fontWeight: 700,
                                bgcolor: active ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                                color: active ? '#6ee7b7' : '#475569',
                                border: active ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid rgba(255, 255, 255, 0.08)',
                              }}
                            />
                          )
                        })
                      ) : (
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>—</span>
                      )}
                    </div>
                  </div>
                )
              })()}

              <FormGrid $cols={4} style={{ marginTop: 12 }}>
                <TextField
                  label="Thời gian hiệu lực (Start)"
                  type="date"
                  size="small"
                  value={saStartDate}
                  onChange={(e) => setSaStartDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={darkInputSx}
                />
                <TextField
                  label="Thời gian hết hiệu lực (End)"
                  type="date"
                  size="small"
                  value={saEndDate}
                  onChange={(e) => setSaEndDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={darkInputSx}
                />
                <FormControl size="small" fullWidth sx={darkInputSx}>
                  <InputLabel>Trạng thái</InputLabel>
                  <Select
                    value={saStatus}
                    label="Trạng thái"
                    onChange={(e) => setSaStatus(e.target.value as 'Active' | 'Inactive')}
                    MenuProps={darkMenuProps}
                  >
                    <MenuItem value="Active">Active (Hiệu lực)</MenuItem>
                    <MenuItem value="Inactive">Inactive (Tạm ngưng)</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Ghi chú (tùy chọn)"
                  size="small"
                  value={saNote}
                  onChange={(e) => setSaNote(e.target.value)}
                  sx={darkInputSx}
                />
              </FormGrid>

              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="contained"
                  startIcon={editingAssignmentId ? <SaveIcon /> : <AddCircleOutlineIcon />}
                  onClick={handleSaveAssignment}
                  sx={{
                    bgcolor: '#38bdf8',
                    color: '#0f172a',
                    fontWeight: 700,
                    textTransform: 'none',
                    '&:hover': { bgcolor: '#7dd3fc' },
                  }}
                >
                  {editingAssignmentId ? 'Lưu phân ca' : 'Xác nhận phân ca'}
                </Button>
              </div>
            </PanelCard>

            <PanelCard>
              <SectionTitle>Danh sách phân ca làm ({shiftAssignments.length})</SectionTitle>
              {shiftAssignments.length === 0 ? (
                <Alert severity="info" sx={{ bgcolor: 'rgba(56,189,248,0.1)', color: '#bae6fd' }}>
                  Chưa có nhân viên nào được phân ca. Hãy phân ca ở biểu mẫu phía trên.
                </Alert>
              ) : (
                shiftAssignments.map((sa) => {
                  const st = sa.shiftTypeId ? shiftTypes.find((x) => x.id === sa.shiftTypeId) : undefined
                  const ws = sa.workShiftId ? workShifts.find((x) => x.id === sa.workShiftId) : undefined
                  const ht = sa.holidayTypeId ? holidayTypes.find((x) => x.id === sa.holidayTypeId) : undefined
                  const userLabels = (sa.userIds || []).map(
                    (uid, idx) => effectiveUsers.find((u) => u.id === uid)?.name || sa.userNames?.[idx] || uid
                  )
                  const isInactive = sa.status === 'Inactive'
                  const isActiveNow = !isInactive && todayStr >= sa.startDate && todayStr <= sa.endDate
                  const isExpired = !isInactive && todayStr > sa.endDate

                  return (
                    <ItemRow key={sa.id} $accent={isInactive ? '#ef4444' : isActiveNow ? '#10b981' : isExpired ? '#64748b' : '#f59e0b'}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <Chip
                            size="small"
                            label={
                              isInactive
                                ? 'Inactive'
                                : isActiveNow
                                ? 'Đang hiệu lực'
                                : isExpired
                                ? 'Hết hiệu lực'
                                : 'Sắp có hiệu lực'
                            }
                            sx={{
                              height: 21,
                              fontWeight: 700,
                              bgcolor: isInactive
                                ? 'rgba(239,68,68,0.2)'
                                : isActiveNow
                                ? 'rgba(16,185,129,0.2)'
                                : isExpired
                                ? 'rgba(100,116,139,0.25)'
                                : 'rgba(245,158,11,0.2)',
                              color: isInactive ? '#fca5a5' : isActiveNow ? '#6ee7b7' : isExpired ? '#94a3b8' : '#fde68a',
                            }}
                          />
                          {sa.isFlexible ? (
                            <Chip
                              size="small"
                              label={`${ws ? ws.name + ' • ' : ''}Chấm công tự do`}
                              sx={{ height: 21, bgcolor: 'rgba(168,85,247,0.2)', color: '#d8b4fe', fontWeight: 700 }}
                            />
                          ) : (
                            <Chip
                              size="small"
                              label={`${ws ? ws.name + ' • ' : ''}${st ? `${st.name} (${st.startTime}-${st.endTime})` : 'Loại ca'}`}
                              sx={{ height: 21, bgcolor: 'rgba(56,189,248,0.2)', color: '#38bdf8', fontWeight: 700 }}
                            />
                          )}
                          <span style={{ fontSize: 12, color: '#cbd5e1', fontWeight: 600 }}>
                            {formatDisplayDate(sa.startDate)} → {formatDisplayDate(sa.endDate)}
                          </span>
                          {ht && (
                            <Chip
                              size="small"
                              label={`Ngày nghỉ: ${ht.name}`}
                              sx={{ height: 21, bgcolor: 'rgba(245,158,11,0.14)', color: '#fbbf24' }}
                            />
                          )}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                          {userLabels.map((name, i) => (
                            <Chip
                              key={`${sa.id}_u_${i}`}
                              size="small"
                              label={name}
                              sx={{ height: 20, fontSize: 11, bgcolor: 'rgba(255,255,255,0.08)', color: '#f1f5f9' }}
                            />
                          ))}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <Tooltip title="Chỉnh sửa">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setEditingAssignmentId(sa.id)
                              setSaUserIds(sa.userIds || [])
                              setSaWorkShiftId(sa.workShiftId || '')
                              setSaStartDate(sa.startDate)
                              setSaEndDate(sa.endDate)
                              setSaStatus(sa.status || 'Active')
                              setSaNote(sa.note || '')
                            }}
                            sx={{ color: '#38bdf8' }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Xóa">
                          <IconButton size="small" onClick={() => handleDeleteAssignment(sa.id)} sx={{ color: '#f87171' }}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    </ItemRow>
                  )
                })
              )}
            </PanelCard>
          </>
        )}

        {/* ================= TAB 4: BẢNG PHÂN CA (NGÀY / TUẦN / THÁNG) ================= */}
        {activeTab === 4 && (
          <>
            <PanelCard style={{ padding: '12px 14px' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                {/* Chuyển chế độ Ngày / Tuần / Tháng */}
                <div style={{ display: 'flex', gap: 6 }}>
                  {(
                    [
                      { key: 'day', label: 'Theo Ngày' },
                      { key: 'week', label: 'Theo Tuần' },
                      { key: 'month', label: 'Theo Tháng' },
                    ] as const
                  ).map((mode) => (
                    <Button
                      key={mode.key}
                      size="small"
                      variant={rosterView === mode.key ? 'contained' : 'outlined'}
                      onClick={() => setRosterView(mode.key)}
                      sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        bgcolor: rosterView === mode.key ? '#10b981' : 'transparent',
                        color: rosterView === mode.key ? '#0f172a' : '#cbd5e1',
                        borderColor: 'rgba(255,255,255,0.18)',
                        '&:hover': {
                          bgcolor: rosterView === mode.key ? '#34d399' : 'rgba(255,255,255,0.08)',
                        },
                      }}
                    >
                      {mode.label}
                    </Button>
                  ))}
                </div>

                {/* Điều hướng thời gian */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IconButton size="small" onClick={() => shiftRosterCursor(-1)} sx={{ color: '#cbd5e1' }}>
                    <ChevronLeftIcon />
                  </IconButton>
                  <Button
                    size="small"
                    startIcon={<TodayIcon sx={{ fontSize: 15 }} />}
                    onClick={() => setRosterCursorDate(todayStr)}
                    sx={{ color: '#38bdf8', textTransform: 'none', fontWeight: 600 }}
                  >
                    Hôm nay
                  </Button>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc', minWidth: 155, textAlign: 'center' }}>
                    {rosterView === 'day' && `Ngày ${formatDisplayDate(rosterCursorDate)}`}
                    {rosterView === 'week' &&
                      `${formatDisplayDate(weekDates[0].dateStr).slice(0, 5)} - ${formatDisplayDate(weekDates[6].dateStr)}`}
                    {rosterView === 'month' &&
                      `Tháng ${rosterCursorDate.slice(5, 7)} / ${rosterCursorDate.slice(0, 4)}`}
                  </span>
                  <IconButton size="small" onClick={() => shiftRosterCursor(1)} sx={{ color: '#cbd5e1' }}>
                    <ChevronRightIcon />
                  </IconButton>
                </div>

                {/* Lọc theo nhân viên */}
                <FormControl size="small" sx={{ ...darkInputSx, minWidth: 190 }}>
                  <InputLabel>Lọc nhân viên</InputLabel>
                  <Select
                    value={rosterFilterUserId}
                    label="Lọc nhân viên"
                    onChange={(e) => setRosterFilterUserId(e.target.value)}
                    MenuProps={darkMenuProps}
                  >
                    <MenuItem value="ALL">Tất cả nhân viên</MenuItem>
                    {effectiveUsers.map((u) => (
                      <MenuItem key={u.id} value={u.id}>
                        {u.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </div>
            </PanelCard>

            {/* VIEW 1: THEO NGÀY (TIMELINE GIỜ) */}
            {rosterView === 'day' && (
              <RosterTableWrapper>
                <RosterTable>
                  <thead>
                    <tr>
                      <th style={{ width: 170, textAlign: 'left' }}>Nhân viên</th>
                      <th style={{ textAlign: 'left' }}>
                        Khung giờ làm việc trong ngày {formatDisplayDate(rosterCursorDate)} (00:00 - 23:59)
                      </th>
                      <th style={{ width: 165 }}>Chấm công</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rosterEmployees.map((emp) => {
                      const items = getEmployeeShiftsOnDate(emp.id, emp.name, rosterCursorDate)
                      const dayRecords = attendanceByEmpAndDate.get(`${emp.id}::${rosterCursorDate}`) || []
                      return (
                        <tr key={emp.id}>
                          <td>
                            <strong style={{ color: '#f8fafc' }}>{emp.name}</strong>
                          </td>
                          <td>
                            {items.length === 0 ? (
                              <span style={{ color: '#64748b' }}>Chưa được phân ca trong ngày này</span>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {/* Thước giờ 0h -> 24h */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, color: '#64748b' }}>
                                  <span>00:00</span>
                                  <span>06:00</span>
                                  <span>12:00</span>
                                  <span>18:00</span>
                                  <span>23:59</span>
                                </div>
                                {items.map((ev) => {
                                  if (ev.isHoliday) {
                                    return (
                                      <Chip
                                        key={ev.assignment.id}
                                        size="small"
                                        label={`Nghỉ lễ: ${ev.holidayLabel || 'Ngày nghỉ'}`}
                                        sx={{ bgcolor: 'rgba(239,68,68,0.18)', color: '#fca5a5', width: 'fit-content' }}
                                      />
                                    )
                                  }
                                  if (!ev.isWorkingDay) {
                                    return (
                                      <Chip
                                        key={ev.assignment.id}
                                        size="small"
                                        label={`${ev.shiftName} • Ngày nghỉ theo lịch tuần`}
                                        sx={{ bgcolor: 'rgba(100,116,139,0.22)', color: '#94a3b8', width: 'fit-content' }}
                                      />
                                    )
                                  }
                                  const startM = ev.isFlexible ? 0 : parseTimeToMinutes(ev.startTime) ?? 480
                                  const endM = ev.isFlexible ? 1440 : parseTimeToMinutes(ev.endTime) ?? 1020
                                  const leftPct = (startM / 1440) * 100
                                  const widthPct = Math.max(8, ((Math.max(endM, startM + 30) - startM) / 1440) * 100)
                                  const barColor = ev.isFlexible ? '#a855f7' : ev.shiftType?.color || '#10b981'

                                  return (
                                    <div
                                      key={ev.assignment.id}
                                      style={{
                                        position: 'relative',
                                        height: 26,
                                        borderRadius: 6,
                                        background: 'rgba(255,255,255,0.04)',
                                        overflow: 'hidden',
                                      }}
                                    >
                                      <div
                                        style={{
                                          position: 'absolute',
                                          left: `${leftPct}%`,
                                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                                          top: 2,
                                          bottom: 2,
                                          borderRadius: 5,
                                          background: `${barColor}33`,
                                          border: `1px solid ${barColor}`,
                                          color: '#f8fafc',
                                          fontSize: 11,
                                          fontWeight: 700,
                                          display: 'flex',
                                          alignItems: 'center',
                                          padding: '0 8px',
                                          whiteSpace: 'nowrap',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                        }}
                                      >
                                        {ev.shiftName} •{' '}
                                        {ev.isFlexible ? 'Chấm công tự do (Cả ngày)' : `${ev.startTime} - ${ev.endTime}`}
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </td>
                          <td>
                            {dayRecords.length > 0 ? (
                              dayRecords.map((rec) => (
                                <div key={rec.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                  <span style={{ color: '#34d399', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <CheckCircleIcon sx={{ fontSize: 14 }} /> Vào: {rec.checkInTime}
                                  </span>
                                  {rec.checkOutTime && (
                                    <span style={{ color: '#fbbf24', fontSize: 11 }}>Ra: {rec.checkOutTime}</span>
                                  )}
                                </div>
                              ))
                            ) : (
                              <span style={{ color: '#64748b' }}>Chưa chấm công</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </RosterTable>
              </RosterTableWrapper>
            )}

            {/* VIEW 2: THEO TUẦN */}
            {rosterView === 'week' && (
              <RosterTableWrapper>
                <RosterTable>
                  <thead>
                    <tr>
                      <th style={{ width: 150, textAlign: 'left' }}>Nhân viên</th>
                      {weekDates.map((wd) => {
                        const isToday = wd.dateStr === todayStr
                        return (
                          <th
                            key={wd.dateStr}
                            style={{
                              background: isToday ? 'rgba(16, 185, 129, 0.22)' : undefined,
                              color: isToday ? '#6ee7b7' : undefined,
                            }}
                          >
                            <div>{wd.label}</div>
                            <div style={{ fontSize: 10.5, fontWeight: 500 }}>
                              {String(wd.dayNum).padStart(2, '0')}/{String(wd.monthNum).padStart(2, '0')}
                            </div>
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {rosterEmployees.map((emp) => (
                      <tr key={emp.id}>
                        <td>
                          <strong style={{ color: '#f8fafc' }}>{emp.name}</strong>
                        </td>
                        {weekDates.map((wd) => {
                          const items = getEmployeeShiftsOnDate(emp.id, emp.name, wd.dateStr)
                          const rec = attendanceByEmpAndDate.get(`${emp.id}::${wd.dateStr}`)?.[0]
                          return (
                            <td
                              key={wd.dateStr}
                              onClick={() => {
                                setRosterCursorDate(wd.dateStr)
                                setRosterView('day')
                              }}
                              style={{ cursor: 'pointer', minWidth: 110 }}
                            >
                              {items.length === 0 ? (
                                <span style={{ color: '#475569' }}>—</span>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                  {items.map((ev) => {
                                    if (ev.isHoliday) {
                                      return (
                                        <div
                                          key={ev.assignment.id}
                                          style={{
                                            padding: '3px 6px',
                                            borderRadius: 6,
                                            background: 'rgba(239,68,68,0.16)',
                                            border: '1px solid rgba(239,68,68,0.35)',
                                            color: '#fca5a5',
                                            fontSize: 10.5,
                                          }}
                                        >
                                          Nghỉ: {ev.holidayLabel || 'Ngày lễ'}
                                        </div>
                                      )
                                    }
                                    if (!ev.isWorkingDay) {
                                      return (
                                        <div
                                          key={ev.assignment.id}
                                          style={{
                                            padding: '3px 6px',
                                            borderRadius: 6,
                                            background: 'rgba(100,116,139,0.16)',
                                            color: '#94a3b8',
                                            fontSize: 10.5,
                                          }}
                                        >
                                          Nghỉ tuần
                                        </div>
                                      )
                                    }
                                    const accent = ev.isFlexible ? '#a855f7' : ev.shiftType?.color || '#10b981'
                                    return (
                                      <div
                                        key={ev.assignment.id}
                                        style={{
                                          padding: '4px 6px',
                                          borderRadius: 6,
                                          background: `${accent}22`,
                                          border: `1px solid ${accent}88`,
                                          color: '#f8fafc',
                                          fontSize: 10.5,
                                        }}
                                      >
                                        <div style={{ fontWeight: 700 }}>{ev.shiftName}</div>
                                        <div style={{ color: '#cbd5e1', fontSize: 10 }}>
                                          {ev.isFlexible ? 'Tự do' : `${ev.startTime} - ${ev.endTime}`}
                                        </div>
                                      </div>
                                    )
                                  })}
                                  {rec && (
                                    <span style={{ fontSize: 10, color: '#34d399', fontWeight: 700 }}>
                                      ✓ {rec.checkInTime.slice(0, 5)}
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </RosterTable>
              </RosterTableWrapper>
            )}

            {/* VIEW 3: THEO THÁNG */}
            {rosterView === 'month' && (
              <div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                    gap: 6,
                    marginBottom: 6,
                  }}
                >
                  {WEEKDAY_LABELS.map((w) => (
                    <div
                      key={w.value}
                      style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: '#94a3b8' }}
                    >
                      {w.full}
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                    gap: 6,
                  }}
                >
                  {monthGridCells.map((cell) => {
                    const isToday = cell.dateStr === todayStr
                    const dayItems: { empName: string; ev: NonNullable<ReturnType<typeof evaluateAssignmentForDate>> }[] = []
                    rosterEmployees.forEach((emp) => {
                      getEmployeeShiftsOnDate(emp.id, emp.name, cell.dateStr).forEach((ev) => {
                        dayItems.push({ empName: emp.name, ev })
                      })
                    })
                    const vnHint = vnHolidayLabelMap[cell.dateStr]
                    return (
                      <div
                        key={cell.dateStr}
                        onClick={() => {
                          setRosterCursorDate(cell.dateStr)
                          setRosterView('day')
                        }}
                        style={{
                          minHeight: 88,
                          padding: 6,
                          borderRadius: 9,
                          background: isToday
                            ? 'rgba(16, 185, 129, 0.14)'
                            : cell.isOtherMonth
                            ? 'rgba(15, 23, 42, 0.35)'
                            : 'rgba(30, 41, 59, 0.55)',
                          border: isToday
                            ? '1.5px solid #34d399'
                            : vnHint
                            ? '1px solid rgba(239, 68, 68, 0.4)'
                            : '1px solid rgba(255, 255, 255, 0.08)',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span
                            style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: isToday ? '#34d399' : cell.isOtherMonth ? '#475569' : '#e2e8f0',
                            }}
                          >
                            {cell.day}
                          </span>
                          {vnHint && (
                            <Tooltip title={vnHint}>
                              <span style={{ fontSize: 9.5, color: '#fca5a5', fontWeight: 700 }}>Lễ VN</span>
                            </Tooltip>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          {dayItems.slice(0, 3).map(({ empName, ev }, idx) => {
                            const accent = ev.isHoliday
                              ? '#ef4444'
                              : !ev.isWorkingDay
                              ? '#64748b'
                              : ev.isFlexible
                              ? '#a855f7'
                              : ev.shiftType?.color || '#10b981'
                            return (
                              <div
                                key={`${cell.dateStr}_${idx}`}
                                style={{
                                  fontSize: 10,
                                  padding: '2px 5px',
                                  borderRadius: 4,
                                  background: `${accent}24`,
                                  borderLeft: `2px solid ${accent}`,
                                  color: '#f1f5f9',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                                title={`${empName}: ${
                                  ev.isHoliday
                                    ? `Nghỉ (${ev.holidayLabel})`
                                    : !ev.isWorkingDay
                                    ? 'Nghỉ tuần'
                                    : ev.isFlexible
                                    ? `${ev.shiftName} (Tự do)`
                                    : `${ev.shiftName} (${ev.startTime}-${ev.endTime})`
                                }`}
                              >
                                <strong>{empName}</strong>:{' '}
                                {ev.isHoliday
                                  ? 'Nghỉ lễ'
                                  : !ev.isWorkingDay
                                  ? 'Nghỉ'
                                  : ev.isFlexible
                                  ? 'Tự do'
                                  : `${ev.startTime}-${ev.endTime}`}
                              </div>
                            )
                          })}
                          {dayItems.length > 3 && (
                            <span style={{ fontSize: 9.5, color: '#94a3b8' }}>+{dayItems.length - 3} mục nữa</span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= TAB 5: CHẤM CÔNG (ATTENDANCE LOG) ================= */}
        {activeTab === 5 && (
          <>
            <PanelCard>
              <SectionTitle>
                <span>Nhật ký Chấm công (Attendance — Chuẩn Frappe HRMS)</span>
              </SectionTitle>
              <FormGrid $cols={3}>
                <FormControl size="small" fullWidth sx={darkInputSx}>
                  <InputLabel>Lọc nhân viên</InputLabel>
                  <Select
                    value={attFilterUserId}
                    label="Lọc nhân viên"
                    onChange={(e) => setAttFilterUserId(e.target.value)}
                    MenuProps={darkMenuProps}
                  >
                    <MenuItem value="ALL">Tất cả nhân viên</MenuItem>
                    {effectiveUsers.map((u) => (
                      <MenuItem key={u.id} value={u.id}>
                        {u.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Lọc theo ngày"
                  type="date"
                  size="small"
                  value={attFilterDate}
                  onChange={(e) => setAttFilterDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={darkInputSx}
                />
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {attFilterDate && (
                    <Button
                      size="small"
                      onClick={() => setAttFilterDate('')}
                      sx={{ color: '#94a3b8', textTransform: 'none' }}
                    >
                      Xóa lọc ngày
                    </Button>
                  )}
                </div>
              </FormGrid>
            </PanelCard>

            <PanelCard>
              {(() => {
                const filteredAtt = (attendanceRecords || [])
                  .filter((r) => (attFilterUserId === 'ALL' ? true : r.userId === attFilterUserId))
                  .filter((r) => (attFilterDate ? r.date === attFilterDate : true))
                  .slice()
                  .sort((a, b) => (b.checkInTimestamp || 0) - (a.checkInTimestamp || 0))

                if (filteredAtt.length === 0) {
                  return (
                    <Alert severity="info" sx={{ bgcolor: 'rgba(56,189,248,0.1)', color: '#bae6fd' }}>
                      Chưa có bản ghi chấm công nào phù hợp bộ lọc.
                    </Alert>
                  )
                }

                return filteredAtt.map((rec) => {
                  const isLate = rec.lateEntry || rec.status === 'Late'
                  return (
                    <ItemRow key={rec.id} $accent={isLate ? '#f59e0b' : '#10b981'}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 14, color: '#f8fafc' }}>{rec.userName}</strong>
                          <Chip
                            size="small"
                            label={formatDisplayDate(rec.date)}
                            sx={{ height: 21, bgcolor: 'rgba(56,189,248,0.16)', color: '#38bdf8', fontWeight: 700 }}
                          />
                          <Chip
                            size="small"
                            label={rec.shiftName || 'Ca làm'}
                            sx={{ height: 21, bgcolor: 'rgba(168,85,247,0.18)', color: '#d8b4fe', fontWeight: 600 }}
                          />
                          <Chip
                            size="small"
                            label={isLate ? 'Đi muộn (Late)' : 'Đúng giờ (Present)'}
                            sx={{
                              height: 21,
                              bgcolor: isLate ? 'rgba(245,158,11,0.2)' : 'rgba(16,185,129,0.2)',
                              color: isLate ? '#fde68a' : '#6ee7b7',
                              fontWeight: 700,
                            }}
                          />
                          {rec.earlyExit && (
                            <Chip
                              size="small"
                              label="Về sớm (Early Exit)"
                              sx={{ height: 21, bgcolor: 'rgba(244,63,94,0.2)', color: '#fda4af', fontWeight: 700 }}
                            />
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 5, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                          <span>Check-in: <strong style={{ color: '#6ee7b7' }}>{rec.checkInTime}</strong></span>
                          <span>Check-out: <strong style={{ color: rec.checkOutTime ? '#fbbf24' : '#64748b' }}>{rec.checkOutTime || 'Chưa check-out'}</strong></span>
                          {typeof rec.workingHours === 'number' && (
                            <span>Tổng giờ làm: <strong style={{ color: '#38bdf8' }}>{rec.workingHours}h</strong></span>
                          )}
                        </div>
                      </div>
                    </ItemRow>
                  )
                })
              })()}
            </PanelCard>
          </>
        )}
      </ContentWrapper>
    </Dialog>
  )
}
