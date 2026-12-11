import React, { useEffect, useMemo, useState } from 'react'
import styled from 'styled-components'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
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
import Alert from '@mui/material/Alert'
import InputAdornment from '@mui/material/InputAdornment'

import CloseIcon from '@mui/icons-material/Close'
import BeachAccessIcon from '@mui/icons-material/BeachAccess'
import CategoryIcon from '@mui/icons-material/Category'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import NoteAddIcon from '@mui/icons-material/NoteAdd'
import FactCheckIcon from '@mui/icons-material/FactCheck'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import SearchIcon from '@mui/icons-material/Search'

import { useAppDispatch, useAppSelector } from '../hooks'
import {
  closeLeaveDialog,
  setLeaveActiveTab,
  setLeaveData,
} from '../stores/LeaveStore'
import { setErrorNotice, setSuccessNotice } from '../stores/WorkspaceStore'
import {
  LeaveAllocation,
  LeaveApplication,
  LeavePeriodUnit,
  LeaveType,
  WorkspaceCompany,
  WorkspaceUser,
} from '../types/core'
import {
  StyledConfigDialog,
  FormPopupDialog,
  DialogHeaderRow as HeaderRow,
  DialogHeaderLeft as HeaderLeft,
  DialogHeaderIconBox,
  DialogTitleGroup as TitleGroup,
  DialogSectionCard as SectionCard,
  DialogCardTitle as CardTitle,
  DialogFormGrid as FormGrid,
} from './shared/DialogPrimitives'

const LEAVE_COLOR_PRESETS = [
  '#fb923c',
  '#f59e0b',
  '#10b981',
  '#38bdf8',
  '#a855f7',
  '#ec4899',
]

const PERIOD_UNIT_LABELS: Record<LeavePeriodUnit, string> = {
  week: 'Tuần',
  month: 'Tháng',
  quarter: 'Quý',
  year: 'Năm',
}

const StyledDialog = styled(StyledConfigDialog)``

const HeaderIconBox = styled(DialogHeaderIconBox)`
  background: linear-gradient(135deg, rgba(251, 146, 60, 0.2), rgba(245, 158, 11, 0.2));
  border-color: rgba(251, 146, 60, 0.4);
  color: #fb923c;
`

const TabContainer = styled.div`
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 0 16px;

  .MuiTab-root {
    color: #94a3b8;
    text-transform: none;
    font-weight: 600;
    font-size: 13px;
    min-height: 44px;
  }

  .Mui-selected {
    color: #fb923c !important;
  }

  .MuiTabs-indicator {
    background-color: #fb923c;
  }
`

const ItemList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 390px;
  overflow-y: auto;
  padding-right: 4px;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.16);
    border-radius: 4px;
  }
`

const ItemCard = styled.div<{ $accent?: string }>`
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-left: 3px solid ${(props) => props.$accent || '#fb923c'};
  border-radius: 10px;
  padding: 12px 14px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  transition: border-color 0.2s;

  &:hover {
    border-color: rgba(251, 146, 60, 0.35);
  }
`

const textFieldStyles = {
  '& .MuiOutlinedInput-root': {
    color: '#f8fafc',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: '8px',
    fontSize: '13px',
    '& fieldset': { borderColor: 'rgba(148, 163, 184, 0.25)' },
    '&:hover fieldset': { borderColor: 'rgba(251, 146, 60, 0.5)' },
    '&.Mui-focused fieldset': { borderColor: '#fb923c' },
    '& input[type="date"]': {
      colorScheme: 'dark',
    },
  },
  '& .MuiInputLabel-root': {
    color: '#94a3b8',
    fontSize: '13px',
  },
  '& .MuiInputLabel-root.Mui-focused': {
    color: '#fb923c',
  },
}

const selectMenuProps = {
  PaperProps: {
    sx: {
      bgcolor: '#1e293b',
      color: '#f8fafc',
      border: '1px solid rgba(255,255,255,0.12)',
    },
  },
}

function getTodayDateString(): string {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function getEndOfYearDateString(): string {
  return `${new Date().getFullYear()}-12-31`
}

function formatDateVi(dateStr?: string): string {
  if (!dateStr) return '--'
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

function calculateInclusiveDays(fromDate: string, toDate: string): number {
  if (!fromDate || !toDate || fromDate > toDate) return 0
  const start = new Date(`${fromDate}T00:00:00`)
  const end = new Date(`${toDate}T00:00:00`)
  const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1
  return Math.max(1, diff)
}

interface Props {
  company: WorkspaceCompany
  users: WorkspaceUser[]
}

export default function LeaveManagementDialog({ company, users }: Props) {
  const dispatch = useAppDispatch()
  const open = useAppSelector((state) => state.leave.isLeaveDialogOpen)
  const activeTab = useAppSelector((state) => state.leave.activeTab)
  const leaveTypes = useAppSelector((state) => state.leave.leaveTypes)
  const leaveAllocations = useAppSelector((state) => state.leave.leaveAllocations)
  const leaveApplications = useAppSelector((state) => state.leave.leaveApplications)

  const roomId = useAppSelector((state) => state.room.roomId)
  const currentUserName = useAppSelector((state) => state.user.playerName)
  const currentUserId = useAppSelector((state) => state.user.userId)

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [approvalFilter, setApprovalFilter] = useState<'ALL' | 'Pending' | 'Approved' | 'Rejected'>('ALL')

  // Tab 0: Leave Type Form Popup
  const [ltPopupOpen, setLtPopupOpen] = useState(false)
  const [editingLtId, setEditingLtId] = useState<string | null>(null)
  const [ltName, setLtName] = useState('')
  const [ltCode, setLtCode] = useState('')
  const [ltIsPaid, setLtIsPaid] = useState(true)
  const [ltColor, setLtColor] = useState(LEAVE_COLOR_PRESETS[0])
  const [ltDesc, setLtDesc] = useState('')

  // Tab 1: Leave Allocation Form Popup
  const [laPopupOpen, setLaPopupOpen] = useState(false)
  const [editingLaId, setEditingLaId] = useState<string | null>(null)
  const [laCompanyId, setLaCompanyId] = useState('')
  const [laDepartmentId, setLaDepartmentId] = useState('')
  const [laLeaveTypeId, setLaLeaveTypeId] = useState('')
  const [laTotalDays, setLaTotalDays] = useState('12')
  const [laPeriodUnit, setLaPeriodUnit] = useState<LeavePeriodUnit>('year')
  const [laAllowCarryForward, setLaAllowCarryForward] = useState(false)
  const [laAllowEncashment, setLaAllowEncashment] = useState(false)
  const [laFromDate, setLaFromDate] = useState(getTodayDateString())
  const [laToDate, setLaToDate] = useState(getEndOfYearDateString())
  const [laNote, setLaNote] = useState('')

  // Tab 2: Leave Application Form Popup
  const [appPopupOpen, setAppPopupOpen] = useState(false)
  const [editingAppId, setEditingAppId] = useState<string | null>(null)
  const [appUserId, setAppUserId] = useState('')
  const [appDepartmentId, setAppDepartmentId] = useState('')
  const [appLeaveTypeId, setAppLeaveTypeId] = useState('')
  const [appFromDate, setAppFromDate] = useState(getTodayDateString())
  const [appToDate, setAppToDate] = useState(getTodayDateString())
  const [appTotalDays, setAppTotalDays] = useState('1')
  const [appReason, setAppReason] = useState('')

  // Tab 3: Review Popup
  const [reviewTarget, setReviewTarget] = useState<LeaveApplication | null>(null)
  const [reviewAction, setReviewAction] = useState<'Approved' | 'Rejected'>('Approved')
  const [reviewNote, setReviewNote] = useState('')

  const notifySuccess = (msg: string) => {
    setFeedback({ type: 'success', text: msg })
    dispatch(setSuccessNotice(msg))
  }

  const notifyError = (msg: string) => {
    setFeedback({ type: 'error', text: msg })
    dispatch(setErrorNotice(msg))
  }

  useEffect(() => {
    if (!open || !roomId) return
    setFeedback(null)
    fetch(`/api/workspaces/${roomId}/leave-data`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) dispatch(setLeaveData(data))
      })
      .catch(() => {})
  }, [open, roomId, dispatch])

  const departments = company?.departments || []

  const currentWorkspaceUser = useMemo(() => {
    return (
      users.find(
        (u) =>
          (currentUserId && u.id === currentUserId) ||
          (currentUserName && u.name.toLowerCase() === currentUserName.toLowerCase())
      ) || users[0]
    )
  }, [users, currentUserId, currentUserName])

  // ================= TAB 0: LOẠI NGÀY NGHỈ =================
  const openAddLeaveType = () => {
    setEditingLtId(null)
    setLtName('')
    setLtCode('')
    setLtIsPaid(true)
    setLtColor(LEAVE_COLOR_PRESETS[0])
    setLtDesc('')
    setLtPopupOpen(true)
  }

  const openEditLeaveType = (lt: LeaveType) => {
    setEditingLtId(lt.id)
    setLtName(lt.name)
    setLtCode(lt.code || '')
    setLtIsPaid(lt.isPaid !== false)
    setLtColor(lt.color || LEAVE_COLOR_PRESETS[0])
    setLtDesc(lt.description || '')
    setLtPopupOpen(true)
  }

  const handleSaveLeaveType = async () => {
    if (!roomId) return
    if (!ltName.trim()) {
      notifyError('Vui lòng nhập tên loại ngày nghỉ!')
      return
    }
    try {
      const res = await fetch(`/api/workspaces/${roomId}/leave-types`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingLtId || undefined,
          name: ltName.trim(),
          code: ltCode.trim(),
          isPaid: ltIsPaid,
          color: ltColor,
          description: ltDesc.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể lưu loại ngày nghỉ')
        return
      }
      dispatch(setLeaveData(data))
      setLtPopupOpen(false)
      notifySuccess(editingLtId ? 'Đã cập nhật loại ngày nghỉ' : 'Đã thêm loại ngày nghỉ mới')
    } catch {
      notifyError('Lỗi kết nối khi lưu loại ngày nghỉ')
    }
  }

  const handleDeleteLeaveType = async (itemId: string) => {
    if (!roomId) return
    try {
      const res = await fetch(`/api/workspaces/${roomId}/leave-types/${itemId}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể xóa loại ngày nghỉ')
        return
      }
      dispatch(setLeaveData(data))
      notifySuccess('Đã xóa loại ngày nghỉ')
    } catch {
      notifyError('Lỗi kết nối khi xóa loại ngày nghỉ')
    }
  }

  // ================= TAB 1: THIẾT LẬP NGÀY NGHỈ =================
  const openAddAllocation = () => {
    setEditingLaId(null)
    setLaCompanyId(company?.id || '')
    setLaDepartmentId('')
    setLaLeaveTypeId(leaveTypes[0]?.id || '')
    setLaTotalDays('12')
    setLaPeriodUnit('year')
    setLaAllowCarryForward(false)
    setLaAllowEncashment(false)
    setLaFromDate(getTodayDateString())
    setLaToDate(getEndOfYearDateString())
    setLaNote('')
    setLaPopupOpen(true)
  }

  const openEditAllocation = (la: LeaveAllocation) => {
    setEditingLaId(la.id)
    setLaCompanyId(la.companyId || company?.id || '')
    setLaDepartmentId(la.departmentId || '')
    setLaLeaveTypeId(la.leaveTypeId)
    setLaTotalDays(String(la.totalDays))
    setLaPeriodUnit(la.periodUnit || 'year')
    setLaAllowCarryForward(Boolean(la.allowCarryForward))
    setLaAllowEncashment(Boolean(la.allowEncashment))
    setLaFromDate(la.fromDate)
    setLaToDate(la.toDate)
    setLaNote(la.note || '')
    setLaPopupOpen(true)
  }

  const handleSaveAllocation = async () => {
    if (!roomId) return
    if (!laLeaveTypeId) {
      notifyError('Vui lòng chọn loại ngày nghỉ!')
      return
    }
    const daysNum = Number(laTotalDays)
    if (!Number.isFinite(daysNum) || daysNum <= 0) {
      notifyError('Số ngày nghỉ phải lớn hơn 0!')
      return
    }
    if (!laFromDate || !laToDate || laFromDate > laToDate) {
      notifyError('Ngày áp dụng Từ - Đến không hợp lệ!')
      return
    }
    const pickedDept = departments.find((d) => d.id === laDepartmentId)
    const pickedLt = leaveTypes.find((lt) => lt.id === laLeaveTypeId)
    try {
      const res = await fetch(`/api/workspaces/${roomId}/leave-allocations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingLaId || undefined,
          companyId: laCompanyId || company?.id || '',
          companyName: laCompanyId ? company?.name : company?.name || 'Mặc định Workspace',
          departmentId: laDepartmentId || '',
          departmentName: pickedDept ? pickedDept.name : 'Tất cả phòng ban',
          leaveTypeId: laLeaveTypeId,
          leaveTypeName: pickedLt?.name || '',
          totalDays: daysNum,
          periodUnit: laPeriodUnit,
          allowCarryForward: laAllowCarryForward,
          allowEncashment: laAllowEncashment,
          fromDate: laFromDate,
          toDate: laToDate,
          note: laNote.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể lưu thiết lập ngày nghỉ')
        return
      }
      dispatch(setLeaveData(data))
      setLaPopupOpen(false)
      notifySuccess(editingLaId ? 'Đã cập nhật thiết lập ngày nghỉ' : 'Đã thêm thiết lập ngày nghỉ')
    } catch {
      notifyError('Lỗi kết nối khi lưu thiết lập ngày nghỉ')
    }
  }

  const handleDeleteAllocation = async (itemId: string) => {
    if (!roomId) return
    try {
      const res = await fetch(`/api/workspaces/${roomId}/leave-allocations/${itemId}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể xóa thiết lập ngày nghỉ')
        return
      }
      dispatch(setLeaveData(data))
      notifySuccess('Đã xóa thiết lập ngày nghỉ')
    } catch {
      notifyError('Lỗi kết nối khi xóa thiết lập ngày nghỉ')
    }
  }

  // ================= TAB 2: ĐƠN XIN NGHỈ PHÉP =================
  const openAddApplication = () => {
    setEditingAppId(null)
    const defaultUser = currentWorkspaceUser
    setAppUserId(defaultUser?.id || '')
    setAppDepartmentId(defaultUser?.departmentId || '')
    setAppLeaveTypeId(leaveTypes[0]?.id || '')
    const today = getTodayDateString()
    setAppFromDate(today)
    setAppToDate(today)
    setAppTotalDays('1')
    setAppReason('')
    setAppPopupOpen(true)
  }

  const openEditApplication = (app: LeaveApplication) => {
    setEditingAppId(app.id)
    setAppUserId(app.userId)
    setAppDepartmentId(app.departmentId || '')
    setAppLeaveTypeId(app.leaveTypeId)
    setAppFromDate(app.fromDate)
    setAppToDate(app.toDate)
    setAppTotalDays(String(app.totalDays))
    setAppReason(app.reason)
    setAppPopupOpen(true)
  }

  const handleAppDatesChange = (nextFrom: string, nextTo: string) => {
    setAppFromDate(nextFrom)
    setAppToDate(nextTo)
    const calc = calculateInclusiveDays(nextFrom, nextTo)
    if (calc > 0) {
      setAppTotalDays(String(calc))
    }
  }

  const handleSaveApplication = async () => {
    if (!roomId) return
    if (!appUserId) {
      notifyError('Vui lòng chọn nhân viên xin nghỉ!')
      return
    }
    if (!appLeaveTypeId) {
      notifyError('Vui lòng chọn loại ngày nghỉ!')
      return
    }
    if (!appFromDate || !appToDate || appFromDate > appToDate) {
      notifyError('Khoảng thời gian nghỉ Từ - Đến không hợp lệ!')
      return
    }
    const daysNum = Number(appTotalDays)
    if (!Number.isFinite(daysNum) || daysNum <= 0) {
      notifyError('Số ngày nghỉ phải lớn hơn 0!')
      return
    }
    if (!appReason.trim()) {
      notifyError('Vui lòng nhập lý do xin nghỉ phép!')
      return
    }
    const pickedUser = users.find((u) => u.id === appUserId)
    const pickedDept = departments.find(
      (d) => d.id === (appDepartmentId || pickedUser?.departmentId)
    )
    const pickedLt = leaveTypes.find((lt) => lt.id === appLeaveTypeId)

    try {
      const res = await fetch(`/api/workspaces/${roomId}/leave-applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingAppId || undefined,
          userId: appUserId,
          userName: pickedUser?.name || currentUserName || 'Nhân viên',
          companyId: company?.id || '',
          departmentId: appDepartmentId || pickedUser?.departmentId || '',
          departmentName: pickedDept?.name || 'Chưa phân phòng ban',
          leaveTypeId: appLeaveTypeId,
          leaveTypeName: pickedLt?.name || '',
          fromDate: appFromDate,
          toDate: appToDate,
          totalDays: daysNum,
          reason: appReason.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể gửi đơn xin nghỉ phép')
        return
      }
      dispatch(setLeaveData(data))
      setAppPopupOpen(false)
      notifySuccess(editingAppId ? 'Đã cập nhật đơn xin nghỉ phép' : 'Đã gửi đơn xin nghỉ phép')
    } catch {
      notifyError('Lỗi kết nối khi gửi đơn xin nghỉ phép')
    }
  }

  const handleDeleteApplication = async (itemId: string) => {
    if (!roomId) return
    try {
      const res = await fetch(`/api/workspaces/${roomId}/leave-applications/${itemId}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể xóa đơn xin nghỉ phép')
        return
      }
      dispatch(setLeaveData(data))
      notifySuccess('Đã xóa đơn xin nghỉ phép')
    } catch {
      notifyError('Lỗi kết nối khi xóa đơn xin nghỉ phép')
    }
  }

  // ================= TAB 3: DUYỆT ĐƠN XIN NGHỈ PHÉP =================
  const openReviewPopup = (app: LeaveApplication, action: 'Approved' | 'Rejected') => {
    setReviewTarget(app)
    setReviewAction(action)
    setReviewNote(app.approvalNote || '')
  }

  const handleConfirmReview = async () => {
    if (!roomId || !reviewTarget) return
    try {
      const res = await fetch(
        `/api/workspaces/${roomId}/leave-applications/${reviewTarget.id}/review`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: reviewAction,
            approverId: currentWorkspaceUser?.id || currentUserId || '',
            approverName: currentUserName || currentWorkspaceUser?.name || 'Quản lý',
            approvalNote: reviewNote.trim(),
          }),
        }
      )
      const data = await res.json()
      if (!res.ok || !data.success) {
        notifyError(data.message || 'Không thể cập nhật trạng thái duyệt đơn')
        return
      }
      dispatch(setLeaveData(data))
      setReviewTarget(null)
      notifySuccess(
        reviewAction === 'Approved'
          ? `Đã duyệt đơn nghỉ phép của ${reviewTarget.userName}`
          : `Đã từ chối đơn nghỉ phép của ${reviewTarget.userName}`
      )
    } catch {
      notifyError('Lỗi kết nối khi duyệt đơn xin nghỉ phép')
    }
  }

  const q = searchTerm.trim().toLowerCase()
  const filteredLeaveTypes = leaveTypes.filter(
    (lt) =>
      !q ||
      lt.name.toLowerCase().includes(q) ||
      (lt.code && lt.code.toLowerCase().includes(q)) ||
      (lt.description && lt.description.toLowerCase().includes(q))
  )

  const filteredAllocations = leaveAllocations.filter(
    (la) =>
      !q ||
      (la.companyName && la.companyName.toLowerCase().includes(q)) ||
      (la.departmentName && la.departmentName.toLowerCase().includes(q)) ||
      (la.leaveTypeName && la.leaveTypeName.toLowerCase().includes(q))
  )

  const filteredApplications = leaveApplications.filter((app) => {
    const matchText =
      !q ||
      app.userName.toLowerCase().includes(q) ||
      (app.leaveTypeName && app.leaveTypeName.toLowerCase().includes(q)) ||
      (app.departmentName && app.departmentName.toLowerCase().includes(q)) ||
      app.reason.toLowerCase().includes(q)
    return matchText
  })

  const filteredApprovalApps = filteredApplications.filter(
    (app) => approvalFilter === 'ALL' || app.status === approvalFilter
  )

  const pendingCount = leaveApplications.filter((a) => a.status === 'Pending').length

  const renderStatusChip = (status: LeaveApplication['status']) => {
    if (status === 'Approved') {
      return (
        <Chip
          label="Đã duyệt"
          size="small"
          sx={{
            height: 20,
            fontSize: '11px',
            fontWeight: 700,
            bgcolor: 'rgba(16, 185, 129, 0.18)',
            color: '#34d399',
          }}
        />
      )
    }
    if (status === 'Rejected') {
      return (
        <Chip
          label="Từ chối"
          size="small"
          sx={{
            height: 20,
            fontSize: '11px',
            fontWeight: 700,
            bgcolor: 'rgba(239, 68, 68, 0.18)',
            color: '#f87171',
          }}
        />
      )
    }
    return (
      <Chip
        label="Chờ duyệt"
        size="small"
        sx={{
          height: 20,
          fontSize: '11px',
          fontWeight: 700,
          bgcolor: 'rgba(245, 158, 11, 0.18)',
          color: '#fbbf24',
        }}
      />
    )
  }

  return (
    <StyledDialog
      open={open}
      onClose={() => dispatch(closeLeaveDialog())}
      $maxWidth="920px"
      maxWidth={false}
    >
      <HeaderRow>
        <HeaderLeft>
          <HeaderIconBox>
            <BeachAccessIcon />
          </HeaderIconBox>
          <TitleGroup>
            <span className="title">Quản Lý Nghỉ Phép</span>
            <span className="subtitle">
              Loại ngày nghỉ, thiết lập quỹ phép, đơn xin nghỉ phép và phê duyệt
            </span>
          </TitleGroup>
        </HeaderLeft>
        <IconButton
          size="small"
          onClick={() => dispatch(closeLeaveDialog())}
          sx={{ color: '#94a3b8', '&:hover': { color: '#fff' } }}
        >
          <CloseIcon />
        </IconButton>
      </HeaderRow>

      <TabContainer>
        <Tabs
          value={activeTab}
          onChange={(_, val) => {
            dispatch(setLeaveActiveTab(val))
            setFeedback(null)
          }}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab
            icon={<CategoryIcon sx={{ fontSize: 17 }} />}
            iconPosition="start"
            label={`Loại ngày nghỉ (${leaveTypes.length})`}
          />
          <Tab
            icon={<EventAvailableIcon sx={{ fontSize: 17 }} />}
            iconPosition="start"
            label={`Thiết lập ngày nghỉ (${leaveAllocations.length})`}
          />
          <Tab
            icon={<NoteAddIcon sx={{ fontSize: 17 }} />}
            iconPosition="start"
            label={`Đơn xin nghỉ phép (${leaveApplications.length})`}
          />
          <Tab
            icon={<FactCheckIcon sx={{ fontSize: 17 }} />}
            iconPosition="start"
            label={`Duyệt đơn (${pendingCount} chờ)`}
          />
        </Tabs>
      </TabContainer>

      <DialogContent sx={{ p: '18px 24px', color: '#f1f5f9' }}>
        {feedback && (
          <Alert
            severity={feedback.type}
            onClose={() => setFeedback(null)}
            sx={{
              mb: 2,
              bgcolor:
                feedback.type === 'error'
                  ? 'rgba(239, 68, 68, 0.16)'
                  : 'rgba(16, 185, 129, 0.16)',
              color: feedback.type === 'error' ? '#fecaca' : '#a7f3d0',
              border: `1px solid ${
                feedback.type === 'error'
                  ? 'rgba(239, 68, 68, 0.4)'
                  : 'rgba(16, 185, 129, 0.4)'
              }`,
            }}
          >
            {feedback.text}
          </Alert>
        )}

        {/* Toolbar tìm kiếm + nút thêm */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 14,
            flexWrap: 'wrap',
          }}
        >
          <TextField
            placeholder="Tìm kiếm nhanh..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            size="small"
            sx={{ ...textFieldStyles, width: '260px' }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#94a3b8', fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
          />

          {activeTab === 0 && (
            <Button
              variant="contained"
              startIcon={<AddCircleOutlineIcon />}
              onClick={openAddLeaveType}
              sx={{
                background: '#ea580c',
                color: '#fff',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '13px',
                '&:hover': { background: '#c2410c' },
              }}
            >
              Thêm Loại Ngày Nghỉ
            </Button>
          )}

          {activeTab === 1 && (
            <Button
              variant="contained"
              startIcon={<AddCircleOutlineIcon />}
              onClick={openAddAllocation}
              sx={{
                background: '#d97706',
                color: '#fff',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '13px',
                '&:hover': { background: '#b45309' },
              }}
            >
              Thiết Lập Ngày Nghỉ Mới
            </Button>
          )}

          {activeTab === 2 && (
            <Button
              variant="contained"
              startIcon={<AddCircleOutlineIcon />}
              onClick={openAddApplication}
              sx={{
                background: '#0284c7',
                color: '#fff',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '13px',
                '&:hover': { background: '#0369a1' },
              }}
            >
              Tạo Đơn Xin Nghỉ Phép
            </Button>
          )}

          {activeTab === 3 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  { key: 'ALL', label: `Tất cả (${leaveApplications.length})` },
                  { key: 'Pending', label: `Chờ duyệt (${pendingCount})` },
                  {
                    key: 'Approved',
                    label: `Đã duyệt (${leaveApplications.filter((a) => a.status === 'Approved').length})`,
                  },
                  {
                    key: 'Rejected',
                    label: `Từ chối (${leaveApplications.filter((a) => a.status === 'Rejected').length})`,
                  },
                ] as const
              ).map((f) => (
                <Chip
                  key={f.key}
                  label={f.label}
                  onClick={() => setApprovalFilter(f.key)}
                  size="small"
                  sx={{
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '12px',
                    bgcolor:
                      approvalFilter === f.key
                        ? 'rgba(251, 146, 60, 0.28)'
                        : 'rgba(30, 41, 59, 0.85)',
                    color: approvalFilter === f.key ? '#fb923c' : '#94a3b8',
                    border:
                      approvalFilter === f.key
                        ? '1px solid rgba(251, 146, 60, 0.6)'
                        : '1px solid rgba(255,255,255,0.08)',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* ================= TAB 0: LOẠI NGÀY NGHỈ ================= */}
        {activeTab === 0 && (
          <SectionCard style={{ marginBottom: 0 }}>
            <CardTitle $color="#fb923c">
              <CategoryIcon fontSize="small" /> Danh sách Loại ngày nghỉ ({filteredLeaveTypes.length})
            </CardTitle>
            {filteredLeaveTypes.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: 13, padding: '12px 0' }}>
                Chưa có loại ngày nghỉ nào. Bấm &quot;Thêm Loại Ngày Nghỉ&quot; để khởi tạo.
              </div>
            ) : (
              <ItemList>
                {filteredLeaveTypes.map((lt) => (
                  <ItemCard key={lt.id} $accent={lt.color || '#fb923c'}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: '#f8fafc' }}>
                          {lt.name}
                        </span>
                        {lt.code && (
                          <Chip
                            label={lt.code}
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: '10px',
                              fontWeight: 700,
                              bgcolor: 'rgba(148, 163, 184, 0.16)',
                              color: '#cbd5e1',
                            }}
                          />
                        )}
                        <Chip
                          label={lt.isPaid ? 'Có hưởng lương' : 'Không lương'}
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: '10px',
                            fontWeight: 600,
                            bgcolor: lt.isPaid
                              ? 'rgba(16, 185, 129, 0.16)'
                              : 'rgba(239, 68, 68, 0.16)',
                            color: lt.isPaid ? '#34d399' : '#fca5a5',
                          }}
                        />
                      </div>
                      {lt.description && (
                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                          {lt.description}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Tooltip title="Chỉnh sửa">
                        <IconButton
                          size="small"
                          onClick={() => openEditLeaveType(lt)}
                          sx={{ color: '#38bdf8' }}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Xóa">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteLeaveType(lt.id)}
                          sx={{ color: '#f87171' }}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </ItemCard>
                ))}
              </ItemList>
            )}
          </SectionCard>
        )}

        {/* ================= TAB 1: THIẾT LẬP NGÀY NGHỈ ================= */}
        {activeTab === 1 && (
          <SectionCard style={{ marginBottom: 0 }}>
            <CardTitle $color="#f59e0b">
              <EventAvailableIcon fontSize="small" /> Danh sách Thiết lập ngày nghỉ (
              {filteredAllocations.length})
            </CardTitle>
            {filteredAllocations.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: 13, padding: '12px 0' }}>
                Chưa có thiết lập ngày nghỉ nào. Bấm &quot;Thiết Lập Ngày Nghỉ Mới&quot; để cấu hình theo công ty / phòng ban.
              </div>
            ) : (
              <ItemList>
                {filteredAllocations.map((la) => (
                  <ItemCard key={la.id} $accent="#f59e0b">
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: '#f8fafc' }}>
                          {la.leaveTypeName || 'Loại nghỉ phép'}
                        </span>
                        <Chip
                          label={`${la.totalDays} ngày / ${PERIOD_UNIT_LABELS[la.periodUnit || 'year']}`}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '11px',
                            fontWeight: 700,
                            bgcolor: 'rgba(245, 158, 11, 0.2)',
                            color: '#fbbf24',
                          }}
                        />
                        <Chip
                          label={la.companyName || company?.name || 'Mặc định'}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '11px',
                            bgcolor: 'rgba(56, 189, 248, 0.15)',
                            color: '#7dd3fc',
                          }}
                        />
                        <Chip
                          label={la.departmentName || 'Tất cả phòng ban'}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '11px',
                            bgcolor: 'rgba(168, 85, 247, 0.15)',
                            color: '#d8b4fe',
                          }}
                        />
                        {la.allowCarryForward && (
                          <Chip
                            label="Cộng dồn"
                            size="small"
                            sx={{
                              height: 20,
                              fontSize: '11px',
                              fontWeight: 600,
                              bgcolor: 'rgba(16, 185, 129, 0.16)',
                              color: '#34d399',
                            }}
                          />
                        )}
                        {la.allowEncashment && (
                          <Chip
                            label="Cộng lương ngày công"
                            size="small"
                            sx={{
                              height: 20,
                              fontSize: '11px',
                              fontWeight: 600,
                              bgcolor: 'rgba(251, 146, 60, 0.18)',
                              color: '#fdba74',
                            }}
                          />
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6 }}>
                        Áp dụng: <strong>{formatDateVi(la.fromDate)}</strong> →{' '}
                        <strong>{formatDateVi(la.toDate)}</strong>
                      </div>
                      {la.note && (
                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>{la.note}</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Tooltip title="Chỉnh sửa">
                        <IconButton
                          size="small"
                          onClick={() => openEditAllocation(la)}
                          sx={{ color: '#38bdf8' }}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Xóa">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteAllocation(la.id)}
                          sx={{ color: '#f87171' }}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </ItemCard>
                ))}
              </ItemList>
            )}
          </SectionCard>
        )}

        {/* ================= TAB 2: ĐƠN XIN NGHỈ PHÉP ================= */}
        {activeTab === 2 && (
          <SectionCard style={{ marginBottom: 0 }}>
            <CardTitle $color="#38bdf8">
              <NoteAddIcon fontSize="small" /> Danh sách Đơn xin nghỉ phép (
              {filteredApplications.length})
            </CardTitle>
            {filteredApplications.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: 13, padding: '12px 0' }}>
                Chưa có đơn xin nghỉ phép nào. Bấm &quot;Tạo Đơn Xin Nghỉ Phép&quot; để nộp đơn.
              </div>
            ) : (
              <ItemList>
                {filteredApplications.map((app) => (
                  <ItemCard
                    key={app.id}
                    $accent={
                      app.status === 'Approved'
                        ? '#10b981'
                        : app.status === 'Rejected'
                        ? '#ef4444'
                        : '#38bdf8'
                    }
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: '#f8fafc' }}>
                          {app.userName}
                        </span>
                        {renderStatusChip(app.status)}
                        <Chip
                          label={app.leaveTypeName || 'Nghỉ phép'}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '11px',
                            bgcolor: 'rgba(251, 146, 60, 0.16)',
                            color: '#fdba74',
                          }}
                        />
                        <Chip
                          label={`${app.totalDays} ngày`}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '11px',
                            fontWeight: 700,
                            bgcolor: 'rgba(56, 189, 248, 0.16)',
                            color: '#7dd3fc',
                          }}
                        />
                        {app.departmentName && (
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>
                            ({app.departmentName})
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6 }}>
                        Thời gian: <strong>{formatDateVi(app.fromDate)}</strong> →{' '}
                        <strong>{formatDateVi(app.toDate)}</strong>
                      </div>
                      <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                        Lý do: {app.reason}
                      </div>
                      {app.status !== 'Pending' && (
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                          Người duyệt: <strong>{app.approverName || 'Quản lý'}</strong>
                          {app.approvalNote ? ` • Ghi chú: ${app.approvalNote}` : ''}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {app.status === 'Pending' && (
                        <Tooltip title="Chỉnh sửa">
                          <IconButton
                            size="small"
                            onClick={() => openEditApplication(app)}
                            sx={{ color: '#38bdf8' }}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Xóa đơn">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteApplication(app.id)}
                          sx={{ color: '#f87171' }}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </ItemCard>
                ))}
              </ItemList>
            )}
          </SectionCard>
        )}

        {/* ================= TAB 3: DUYỆT ĐƠN XIN NGHỈ PHÉP ================= */}
        {activeTab === 3 && (
          <SectionCard style={{ marginBottom: 0 }}>
            <CardTitle $color="#10b981">
              <FactCheckIcon fontSize="small" /> Phê duyệt Đơn xin nghỉ phép (
              {filteredApprovalApps.length})
            </CardTitle>
            {filteredApprovalApps.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: 13, padding: '12px 0' }}>
                Không có đơn xin nghỉ phép nào phù hợp bộ lọc.
              </div>
            ) : (
              <ItemList>
                {filteredApprovalApps.map((app) => (
                  <ItemCard
                    key={app.id}
                    $accent={
                      app.status === 'Approved'
                        ? '#10b981'
                        : app.status === 'Rejected'
                        ? '#ef4444'
                        : '#f59e0b'
                    }
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: '#f8fafc' }}>
                          {app.userName}
                        </span>
                        {renderStatusChip(app.status)}
                        <Chip
                          label={app.leaveTypeName || 'Nghỉ phép'}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '11px',
                            bgcolor: 'rgba(251, 146, 60, 0.16)',
                            color: '#fdba74',
                          }}
                        />
                        <Chip
                          label={`${app.totalDays} ngày`}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '11px',
                            fontWeight: 700,
                            bgcolor: 'rgba(56, 189, 248, 0.16)',
                            color: '#7dd3fc',
                          }}
                        />
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6 }}>
                        Nghỉ từ <strong>{formatDateVi(app.fromDate)}</strong> đến{' '}
                        <strong>{formatDateVi(app.toDate)}</strong>
                        {app.departmentName ? ` • Phòng: ${app.departmentName}` : ''}
                      </div>
                      <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                        Lý do: {app.reason}
                      </div>
                      {app.status !== 'Pending' && (
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                          Đã xử lý bởi <strong>{app.approverName || 'Quản lý'}</strong>
                          {app.approvalNote ? ` • Phản hồi: ${app.approvalNote}` : ''}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<CheckCircleIcon sx={{ fontSize: 15 }} />}
                        onClick={() => openReviewPopup(app, 'Approved')}
                        disabled={app.status === 'Approved'}
                        sx={{
                          background: '#059669',
                          color: '#fff',
                          textTransform: 'none',
                          fontWeight: 600,
                          fontSize: '12px',
                          '&:hover': { background: '#047857' },
                          '&.Mui-disabled': {
                            bgcolor: 'rgba(16, 185, 129, 0.12)',
                            color: 'rgba(52, 211, 153, 0.45)',
                          },
                        }}
                      >
                        Duyệt
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<CancelIcon sx={{ fontSize: 15 }} />}
                        onClick={() => openReviewPopup(app, 'Rejected')}
                        disabled={app.status === 'Rejected'}
                        sx={{
                          borderColor: 'rgba(239, 68, 68, 0.5)',
                          color: '#f87171',
                          textTransform: 'none',
                          fontWeight: 600,
                          fontSize: '12px',
                          '&:hover': {
                            borderColor: '#ef4444',
                            bgcolor: 'rgba(239, 68, 68, 0.1)',
                          },
                          '&.Mui-disabled': {
                            borderColor: 'rgba(239, 68, 68, 0.18)',
                            color: 'rgba(248, 113, 113, 0.4)',
                          },
                        }}
                      >
                        Từ chối
                      </Button>
                    </div>
                  </ItemCard>
                ))}
              </ItemList>
            )}
          </SectionCard>
        )}
      </DialogContent>

      {/* POPUP 0: THÊM / SỬA LOẠI NGÀY NGHỈ */}
      <FormPopupDialog
        open={ltPopupOpen}
        onClose={() => setLtPopupOpen(false)}
        maxWidth={false}
      >
        <DialogContent sx={{ p: '20px 24px', color: '#f1f5f9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <CardTitle $color="#fb923c" style={{ marginBottom: 0 }}>
              <CategoryIcon fontSize="small" />
              {editingLtId ? 'Chỉnh sửa Loại ngày nghỉ' : 'Thêm Loại ngày nghỉ mới'}
            </CardTitle>
            <IconButton size="small" onClick={() => setLtPopupOpen(false)} sx={{ color: '#94a3b8' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
          <FormGrid>
            <TextField
              label="Tên loại ngày nghỉ *"
              value={ltName}
              onChange={(e) => setLtName(e.target.value)}
              size="small"
              fullWidth
              placeholder="VD: Nghỉ phép năm, Nghỉ ốm..."
              sx={textFieldStyles}
            />
            <TextField
              label="Mã viết tắt"
              value={ltCode}
              onChange={(e) => setLtCode(e.target.value)}
              size="small"
              fullWidth
              placeholder="VD: AL, SL, UL"
              sx={textFieldStyles}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>Màu:</span>
              {LEAVE_COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setLtColor(c)}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: c,
                    border: ltColor === c ? '2px solid #fff' : '2px solid transparent',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
            <FormControlLabel
              control={
                <Checkbox
                  checked={ltIsPaid}
                  onChange={(e) => setLtIsPaid(e.target.checked)}
                  sx={{ color: '#94a3b8', '&.Mui-checked': { color: '#10b981' } }}
                />
              }
              label={<span style={{ fontSize: 13, color: '#e2e8f0' }}>Có hưởng lương</span>}
            />
            <TextField
              label="Mô tả"
              value={ltDesc}
              onChange={(e) => setLtDesc(e.target.value)}
              size="small"
              fullWidth
              multiline
              rows={2}
              sx={{ ...textFieldStyles, gridColumn: 'span 2' }}
            />
          </FormGrid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(148, 163, 184, 0.12)', gap: 1 }}>
          <Button onClick={() => setLtPopupOpen(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
            Hủy
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveLeaveType}
            disabled={!ltName.trim()}
            sx={{
              background: '#ea580c',
              color: '#fff',
              textTransform: 'none',
              fontWeight: 700,
              '&:hover': { background: '#c2410c' },
            }}
          >
            {editingLtId ? 'Cập Nhật' : 'Lưu Loại Ngày Nghỉ'}
          </Button>
        </DialogActions>
      </FormPopupDialog>

      {/* POPUP 1: THIẾT LẬP NGÀY NGHỈ (CÔNG TY, PHÒNG BAN, LOẠI NGÀY NGHỈ, SỐ NGÀY, TỪ - ĐẾN) */}
      <FormPopupDialog
        open={laPopupOpen}
        onClose={() => setLaPopupOpen(false)}
        maxWidth={false}
      >
        <DialogContent sx={{ p: '20px 24px', color: '#f1f5f9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <CardTitle $color="#f59e0b" style={{ marginBottom: 0 }}>
              <EventAvailableIcon fontSize="small" />
              {editingLaId ? 'Chỉnh sửa Thiết lập ngày nghỉ' : 'Thiết lập ngày nghỉ mới'}
            </CardTitle>
            <IconButton size="small" onClick={() => setLaPopupOpen(false)} sx={{ color: '#94a3b8' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
          <FormGrid>
            <FormControl size="small" fullWidth sx={textFieldStyles}>
              <InputLabel>Công ty</InputLabel>
              <Select
                label="Công ty"
                value={laCompanyId}
                onChange={(e) => setLaCompanyId(e.target.value)}
                MenuProps={selectMenuProps}
              >
                {company?.id ? (
                  <MenuItem value={company.id}>{company.name || 'Công ty hiện tại'}</MenuItem>
                ) : (
                  <MenuItem value="">Mặc định Workspace</MenuItem>
                )}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth sx={textFieldStyles}>
              <InputLabel>Phòng ban</InputLabel>
              <Select
                label="Phòng ban"
                value={laDepartmentId}
                onChange={(e) => setLaDepartmentId(e.target.value)}
                MenuProps={selectMenuProps}
              >
                <MenuItem value="">Tất cả phòng ban</MenuItem>
                {departments.map((d) => (
                  <MenuItem key={d.id} value={d.id}>
                    {d.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth sx={textFieldStyles}>
              <InputLabel>Loại ngày nghỉ *</InputLabel>
              <Select
                label="Loại ngày nghỉ *"
                value={laLeaveTypeId}
                onChange={(e) => setLaLeaveTypeId(e.target.value)}
                MenuProps={selectMenuProps}
              >
                {leaveTypes.length === 0 ? (
                  <MenuItem value="" disabled>
                    Chưa có loại ngày nghỉ (tạo ở Tab 1)
                  </MenuItem>
                ) : (
                  leaveTypes.map((lt) => (
                    <MenuItem key={lt.id} value={lt.id}>
                      {lt.name}
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth sx={textFieldStyles}>
              <InputLabel>Tính theo *</InputLabel>
              <Select
                label="Tính theo *"
                value={laPeriodUnit}
                onChange={(e) => setLaPeriodUnit(e.target.value as LeavePeriodUnit)}
                MenuProps={selectMenuProps}
              >
                <MenuItem value="week">Tuần</MenuItem>
                <MenuItem value="month">Tháng</MenuItem>
                <MenuItem value="quarter">Quý</MenuItem>
                <MenuItem value="year">Năm</MenuItem>
              </Select>
            </FormControl>

            <TextField
              label={`Số ngày nghỉ / ${PERIOD_UNIT_LABELS[laPeriodUnit]} *`}
              type="number"
              value={laTotalDays}
              onChange={(e) => setLaTotalDays(e.target.value)}
              size="small"
              fullWidth
              inputProps={{ min: 0.5, step: 0.5 }}
              sx={textFieldStyles}
            />

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={laAllowCarryForward}
                    onChange={(e) => setLaAllowCarryForward(e.target.checked)}
                    sx={{ color: '#94a3b8', '&.Mui-checked': { color: '#10b981' } }}
                  />
                }
                label={
                  <span style={{ fontSize: 12.5, color: '#e2e8f0' }}>
                    Cho phép cộng dồn sang mốc sau
                  </span>
                }
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={laAllowEncashment}
                    onChange={(e) => setLaAllowEncashment(e.target.checked)}
                    sx={{ color: '#94a3b8', '&.Mui-checked': { color: '#fb923c' } }}
                  />
                }
                label={
                  <span style={{ fontSize: 12.5, color: '#e2e8f0' }}>
                    Cộng lương ngày công tương ứng nếu chưa nghỉ
                  </span>
                }
              />
            </div>

            <TextField
              label="Áp dụng từ ngày *"
              type="date"
              value={laFromDate}
              onChange={(e) => setLaFromDate(e.target.value)}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
              sx={textFieldStyles}
            />

            <TextField
              label="Áp dụng đến ngày *"
              type="date"
              value={laToDate}
              onChange={(e) => setLaToDate(e.target.value)}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
              sx={textFieldStyles}
            />

            <TextField
              label="Ghi chú"
              value={laNote}
              onChange={(e) => setLaNote(e.target.value)}
              size="small"
              fullWidth
              placeholder="VD: Chính sách phép năm 2026..."
              sx={{ ...textFieldStyles, gridColumn: 'span 2' }}
            />
          </FormGrid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(148, 163, 184, 0.12)', gap: 1 }}>
          <Button onClick={() => setLaPopupOpen(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
            Hủy
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveAllocation}
            disabled={!laLeaveTypeId || !laFromDate || !laToDate}
            sx={{
              background: '#d97706',
              color: '#fff',
              textTransform: 'none',
              fontWeight: 700,
              '&:hover': { background: '#b45309' },
            }}
          >
            {editingLaId ? 'Cập Nhật' : 'Lưu Thiết Lập'}
          </Button>
        </DialogActions>
      </FormPopupDialog>

      {/* POPUP 2: ĐƠN XIN NGHỈ PHÉP */}
      <FormPopupDialog
        open={appPopupOpen}
        onClose={() => setAppPopupOpen(false)}
        maxWidth={false}
      >
        <DialogContent sx={{ p: '20px 24px', color: '#f1f5f9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <CardTitle $color="#38bdf8" style={{ marginBottom: 0 }}>
              <NoteAddIcon fontSize="small" />
              {editingAppId ? 'Chỉnh sửa Đơn xin nghỉ phép' : 'Tạo Đơn xin nghỉ phép'}
            </CardTitle>
            <IconButton size="small" onClick={() => setAppPopupOpen(false)} sx={{ color: '#94a3b8' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
          <FormGrid>
            <FormControl size="small" fullWidth sx={textFieldStyles}>
              <InputLabel>Nhân viên *</InputLabel>
              <Select
                label="Nhân viên *"
                value={appUserId}
                onChange={(e) => {
                  const uid = e.target.value
                  setAppUserId(uid)
                  const u = users.find((x) => x.id === uid)
                  if (u?.departmentId) setAppDepartmentId(u.departmentId)
                }}
                MenuProps={selectMenuProps}
              >
                {users.length === 0 ? (
                  <MenuItem value="" disabled>
                    Chưa có nhân sự trong Workspace
                  </MenuItem>
                ) : (
                  users.map((u) => {
                    const deptName = departments.find((d) => d.id === u.departmentId)?.name
                    return (
                      <MenuItem key={u.id} value={u.id}>
                        {u.name} {deptName ? `(${deptName})` : ''}
                      </MenuItem>
                    )
                  })
                )}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth sx={textFieldStyles}>
              <InputLabel>Phòng ban</InputLabel>
              <Select
                label="Phòng ban"
                value={appDepartmentId}
                onChange={(e) => setAppDepartmentId(e.target.value)}
                MenuProps={selectMenuProps}
              >
                <MenuItem value="">Chưa phân phòng ban</MenuItem>
                {departments.map((d) => (
                  <MenuItem key={d.id} value={d.id}>
                    {d.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth sx={textFieldStyles}>
              <InputLabel>Loại ngày nghỉ *</InputLabel>
              <Select
                label="Loại ngày nghỉ *"
                value={appLeaveTypeId}
                onChange={(e) => setAppLeaveTypeId(e.target.value)}
                MenuProps={selectMenuProps}
              >
                {leaveTypes.length === 0 ? (
                  <MenuItem value="" disabled>
                    Chưa có loại ngày nghỉ (tạo ở Tab 1)
                  </MenuItem>
                ) : (
                  leaveTypes.map((lt) => (
                    <MenuItem key={lt.id} value={lt.id}>
                      {lt.name}
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>

            <TextField
              label="Số ngày nghỉ *"
              type="number"
              value={appTotalDays}
              onChange={(e) => setAppTotalDays(e.target.value)}
              size="small"
              fullWidth
              inputProps={{ min: 0.5, step: 0.5 }}
              sx={textFieldStyles}
            />

            <TextField
              label="Nghỉ từ ngày *"
              type="date"
              value={appFromDate}
              onChange={(e) => handleAppDatesChange(e.target.value, appToDate)}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
              sx={textFieldStyles}
            />

            <TextField
              label="Đến ngày *"
              type="date"
              value={appToDate}
              onChange={(e) => handleAppDatesChange(appFromDate, e.target.value)}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
              sx={textFieldStyles}
            />

            <TextField
              label="Lý do xin nghỉ *"
              value={appReason}
              onChange={(e) => setAppReason(e.target.value)}
              size="small"
              fullWidth
              multiline
              rows={2}
              placeholder="Nhập lý do xin nghỉ phép..."
              sx={{ ...textFieldStyles, gridColumn: 'span 2' }}
            />
          </FormGrid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(148, 163, 184, 0.12)', gap: 1 }}>
          <Button onClick={() => setAppPopupOpen(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
            Hủy
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveApplication}
            disabled={!appUserId || !appLeaveTypeId || !appReason.trim()}
            sx={{
              background: '#0284c7',
              color: '#fff',
              textTransform: 'none',
              fontWeight: 700,
              '&:hover': { background: '#0369a1' },
            }}
          >
            {editingAppId ? 'Cập Nhật Đơn' : 'Gửi Đơn Xin Nghỉ'}
          </Button>
        </DialogActions>
      </FormPopupDialog>

      {/* POPUP 3: DUYỆT / TỪ CHỐI ĐƠN XIN NGHỈ PHÉP */}
      <FormPopupDialog
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        maxWidth={false}
        $maxWidth="500px"
      >
        <DialogContent sx={{ p: '20px 24px', color: '#f1f5f9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <CardTitle
              $color={reviewAction === 'Approved' ? '#10b981' : '#f87171'}
              style={{ marginBottom: 0 }}
            >
              <FactCheckIcon fontSize="small" />
              {reviewAction === 'Approved' ? 'Xác nhận Duyệt đơn' : 'Xác nhận Từ chối đơn'}
            </CardTitle>
            <IconButton size="small" onClick={() => setReviewTarget(null)} sx={{ color: '#94a3b8' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
          {reviewTarget && (
            <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 14, lineHeight: 1.6 }}>
              <div>
                Nhân viên: <strong>{reviewTarget.userName}</strong>
              </div>
              <div>
                Loại nghỉ: <strong>{reviewTarget.leaveTypeName}</strong> ({reviewTarget.totalDays}{' '}
                ngày)
              </div>
              <div>
                Thời gian: <strong>{formatDateVi(reviewTarget.fromDate)}</strong> →{' '}
                <strong>{formatDateVi(reviewTarget.toDate)}</strong>
              </div>
              <div>Lý do: {reviewTarget.reason}</div>
            </div>
          )}
          <TextField
            label="Ghi chú phê duyệt (tùy chọn)"
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            size="small"
            fullWidth
            multiline
            rows={2}
            placeholder="Nhập lời nhắn hoặc lý do duyệt/từ chối..."
            sx={textFieldStyles}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(148, 163, 184, 0.12)', gap: 1 }}>
          <Button onClick={() => setReviewTarget(null)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
            Hủy
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmReview}
            sx={{
              background: reviewAction === 'Approved' ? '#059669' : '#dc2626',
              color: '#fff',
              textTransform: 'none',
              fontWeight: 700,
              '&:hover': {
                background: reviewAction === 'Approved' ? '#047857' : '#b91c1c',
              },
            }}
          >
            {reviewAction === 'Approved' ? 'Xác Nhận Duyệt' : 'Xác Nhận Từ Chối'}
          </Button>
        </DialogActions>
      </FormPopupDialog>
    </StyledDialog>
  )
}
