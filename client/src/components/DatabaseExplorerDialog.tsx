import React, { useCallback, useEffect, useMemo, useState } from 'react'
import styled from 'styled-components'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Chip from '@mui/material/Chip'
import Alert from '@mui/material/Alert'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import MuiTableContainer from '@mui/material/TableContainer'

import StorageIcon from '@mui/icons-material/Storage'
import CloseIcon from '@mui/icons-material/Close'
import RefreshIcon from '@mui/icons-material/Refresh'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep'
import DeleteForeverIcon from '@mui/icons-material/DeleteForever'
import VisibilityIcon from '@mui/icons-material/Visibility'
import SearchIcon from '@mui/icons-material/Search'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import FolderSpecialIcon from '@mui/icons-material/FolderSpecial'
import ApartmentIcon from '@mui/icons-material/Apartment'
import PeopleIcon from '@mui/icons-material/People'
import NotificationsIcon from '@mui/icons-material/Notifications'
import DnsIcon from '@mui/icons-material/Dns'
import WebAssetIcon from '@mui/icons-material/WebAsset'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

const StyledDbDialog = styled(Dialog)`
  .MuiDialog-paper {
    background: #0f172a;
    color: #f8fafc;
    border-radius: 16px;
    border: 1px solid rgba(56, 189, 248, 0.25);
    box-shadow: 0 24px 50px rgba(0, 0, 0, 0.72);
    max-width: 980px;
    width: 95vw;
    margin: 16px auto;
  }
`

const HeaderBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 22px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(15, 23, 42, 0.96);
`

const HeaderTitleGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;

  .icon-box {
    width: 42px;
    height: 42px;
    border-radius: 11px;
    background: rgba(16, 185, 129, 0.14);
    border: 1px solid rgba(16, 185, 129, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #34d399;
    flex-shrink: 0;
  }

  .title-main {
    font-size: 16px;
    font-weight: 700;
    color: #f8fafc;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .title-sub {
    font-size: 12px;
    color: #94a3b8;
  }
`

const ToolbarRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
`

const TableContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 420px;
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

const RecordRow = styled.div<{ $highlight?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: ${(p) => (p.$highlight ? 'rgba(245, 158, 11, 0.08)' : 'rgba(30, 41, 59, 0.6)')};
  border: 1px solid
    ${(p) => (p.$highlight ? 'rgba(245, 158, 11, 0.3)' : 'rgba(255, 255, 255, 0.08)')};
  transition: all 0.15s ease;

  &:hover {
    background: rgba(30, 41, 59, 0.9);
    border-color: rgba(56, 189, 248, 0.35);
  }
`

const RecordInfo = styled.div`
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;

  .primary-line {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 13.5px;
    font-weight: 700;
    color: #f8fafc;
  }

  .meta-line {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 11.5px;
    color: #94a3b8;
    word-break: break-all;
  }
`

const ActionGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
`

const CodePreview = styled.pre`
  margin: 0;
  padding: 14px;
  border-radius: 10px;
  background: #020617;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  max-height: 430px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
`

const NestedCollectionChips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
`

interface CollectionMeta {
  key: string
  label: string
  getSummary: (item: any, idx: number) => { key: string; title: string; subtitle: string }
}

const NESTED_COLLECTIONS: CollectionMeta[] = [
  {
    key: 'users',
    label: 'Users',
    getSummary: (u, i) => ({
      key: String(u?.id ?? i),
      title: u?.name || u?.username || `User #${i + 1}`,
      subtitle: `ID: ${u?.id || '-'} • @${u?.username || '-'} • Role: ${u?.role || '-'}`,
    }),
  },
  {
    key: 'projects',
    label: 'Projects',
    getSummary: (p, i) => ({
      key: String(p?.id ?? i),
      title: p?.name || `Project #${i + 1}`,
      subtitle: `ID: ${p?.id || '-'} • Status: ${p?.status || '-'} • Manager: ${p?.managerName || '-'}`,
    }),
  },
  {
    key: 'tasks',
    label: 'Tasks',
    getSummary: (t, i) => ({
      key: String(t?.id ?? i),
      title: t?.title || `Task #${i + 1}`,
      subtitle: `ID: ${t?.id || '-'} • Project: ${t?.projectId || '-'} • Status: ${t?.status || '-'}`,
    }),
  },
  {
    key: 'issues',
    label: 'Issues',
    getSummary: (iss, i) => ({
      key: String(iss?.id ?? i),
      title: iss?.title || `Issue #${i + 1}`,
      subtitle: `ID: ${iss?.id || '-'} • ${iss?.code || ''} • Status: ${iss?.status || '-'}`,
    }),
  },
  {
    key: 'documentTypes',
    label: 'Document Types',
    getSummary: (d, i) => ({
      key: String(d?.id ?? i),
      title: d?.name || `DocType #${i + 1}`,
      subtitle: `ID: ${d?.id || '-'} • Code: ${d?.code || '-'}`,
    }),
  },
  {
    key: 'documents',
    label: 'Documents',
    getSummary: (d, i) => ({
      key: String(d?.id ?? i),
      title: d?.title || d?.fileName || `Document #${i + 1}`,
      subtitle: `ID: ${d?.id || '-'} • Type: ${d?.typeId || '-'} • By: ${d?.uploadedBy || '-'}`,
    }),
  },
  {
    key: 'meetingRooms',
    label: 'Meeting Rooms',
    getSummary: (r, i) => ({
      key: String(r?.roomId ?? r?.id ?? i),
      title: r?.name || `Room ${r?.roomId || i + 1}`,
      subtitle: `RoomID: ${r?.roomId || '-'} • Max: ${r?.maxCapacity || '-'} • Locked: ${r?.isLocked ? 'Yes' : 'No'}`,
    }),
  },
  {
    key: 'meetingBookings',
    label: 'Meeting Bookings',
    getSummary: (b, i) => ({
      key: String(b?.id ?? i),
      title: b?.title || `Booking #${i + 1}`,
      subtitle: `ID: ${b?.id || '-'} • Room: ${b?.roomName || b?.roomId || '-'} • Date: ${b?.date || '-'} (${b?.startTime || ''}-${b?.endTime || ''})`,
    }),
  },
  {
    key: 'shiftTypes',
    label: 'Shift Types',
    getSummary: (s, i) => ({
      key: String(s?.id ?? i),
      title: s?.name || `ShiftType #${i + 1}`,
      subtitle: `ID: ${s?.id || '-'} • ${s?.startTime || ''} - ${s?.endTime || ''}`,
    }),
  },
  {
    key: 'holidayTypes',
    label: 'Holiday Types',
    getSummary: (h, i) => ({
      key: String(h?.id ?? i),
      title: h?.name || `HolidayType #${i + 1}`,
      subtitle: `ID: ${h?.id || '-'} • ${Array.isArray(h?.dates) ? h.dates.length : 0} ngày nghỉ`,
    }),
  },
  {
    key: 'workShifts',
    label: 'Work Shifts',
    getSummary: (w, i) => ({
      key: String(w?.id ?? i),
      title: w?.name || `WorkShift #${i + 1}`,
      subtitle: `ID: ${w?.id || '-'} • ${w?.isFlexible ? 'Chấm công tự do' : `ShiftType: ${w?.shiftTypeId || '-'}`}`,
    }),
  },
  {
    key: 'shiftAssignments',
    label: 'Shift Assignments',
    getSummary: (sa, i) => ({
      key: String(sa?.id ?? i),
      title: `${sa?.workShiftId || 'Shift'} → ${(sa?.userNames || sa?.userIds || []).join(', ')}`,
      subtitle: `ID: ${sa?.id || '-'} • ${sa?.startDate || ''} → ${sa?.endDate || ''}`,
    }),
  },
  {
    key: 'attendanceRecords',
    label: 'Attendance',
    getSummary: (a, i) => ({
      key: String(a?.id ?? i),
      title: `${a?.userName || a?.userId || 'User'} (${a?.date || '-'})`,
      subtitle: `ID: ${a?.id || '-'} • In: ${a?.checkInTime || '-'} • Out: ${a?.checkOutTime || '-'}`,
    }),
  },
  {
    key: 'rooms',
    label: 'Map Rooms',
    getSummary: (r, i) => ({
      key: String(r?.id ?? i),
      title: r?.name || r?.roomType || `MapRoom #${i + 1}`,
      subtitle: `ID: ${r?.id || '-'} • Floor: ${r?.floor ?? 0} • (${r?.gridX},${r?.gridY}) ${r?.width}x${r?.height}`,
    }),
  },
  {
    key: 'furnitures',
    label: 'Furnitures',
    getSummary: (f, i) => ({
      key: String(f?.id ?? i),
      title: f?.itemType || `Furniture #${i + 1}`,
      subtitle: `ID: ${f?.id || '-'} • Floor: ${f?.floor ?? 0} • (${f?.gridX},${f?.gridY})`,
    }),
  },
  {
    key: 'chatHistory',
    label: 'Chat History',
    getSummary: (c, i) => ({
      key: String(c?.id ?? i),
      title: `${c?.author || 'Unknown'}: ${String(c?.content || '').slice(0, 60)}`,
      subtitle: c?.createdAt ? new Date(c.createdAt).toLocaleString('vi-VN') : `Msg #${i + 1}`,
    }),
  },
  {
    key: 'pendingRequests',
    label: 'Pending Requests',
    getSummary: (r, i) => ({
      key: String(r?.userId ?? r?.id ?? i),
      title: r?.userName || r?.userId || `Request #${i + 1}`,
      subtitle: `UserID: ${r?.userId || '-'}`,
    }),
  },
  {
    key: 'sharedUsers',
    label: 'Shared Users',
    getSummary: (uid, i) => ({
      key: String(uid ?? i),
      title: String(uid),
      subtitle: `Shared user index #${i}`,
    }),
  },
]

interface BrowserStorageEntry {
  id: string
  storage: 'localStorage' | 'sessionStorage'
  key: string
  rawValue: string
  parsedValue: any
  sizeBytes: number
}

interface DatabaseOverview {
  workspaces: any[]
  companies: any[]
  users?: any[]
  notifications: any[]
  activeRooms: any[]
  stats: {
    workspaceCount: number
    hiddenWorkspaceCount: number
    companyCount: number
    userCount?: number
    notificationCount: number
    activeRoomCount: number
    fileSizes: {
      workspacesBytes: number
      companiesBytes: number
      accountsBytes?: number
      notificationsBytes: number
    }
  }
}

interface ConfirmDialogState {
  title: string
  message: string
  includeBrowserOption?: boolean
  onConfirm: (alsoClearBrowser: boolean) => Promise<void> | void
}

interface Props {
  open: boolean
  onClose: () => void
  currentUserId?: string
  onDataChanged?: () => void
}

function readBrowserStorageEntries(): BrowserStorageEntry[] {
  const entries: BrowserStorageEntry[] = []
  const scan = (store: Storage, storageName: 'localStorage' | 'sessionStorage') => {
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i)
      if (!key) continue
      const raw = store.getItem(key) ?? ''
      let parsed: any = raw
      try {
        parsed = JSON.parse(raw)
      } catch {
        parsed = raw
      }
      entries.push({
        id: `${storageName}:${key}`,
        storage: storageName,
        key,
        rawValue: raw,
        parsedValue: parsed,
        sizeBytes: new Blob([raw]).size,
      })
    }
  }
  try {
    scan(window.localStorage, 'localStorage')
    scan(window.sessionStorage, 'sessionStorage')
  } catch {
    // ignore storage access errors
  }
  return entries.sort((a, b) => a.key.localeCompare(b.key))
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

const darkTextFieldSx = {
  '& .MuiOutlinedInput-root': {
    color: '#f8fafc',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderRadius: '10px',
    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.14)' },
    '&:hover fieldset': { borderColor: 'rgba(56, 189, 248, 0.5)' },
    '&.Mui-focused fieldset': { borderColor: '#38bdf8' },
  },
}

export default function DatabaseExplorerDialog({
  open,
  onClose,
  currentUserId,
  onDataChanged,
}: Props) {
  const [activeTab, setActiveTab] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyHiddenWorkspaces, setOnlyHiddenWorkspaces] = useState(false)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [overview, setOverview] = useState<DatabaseOverview | null>(null)
  const [browserEntries, setBrowserEntries] = useState<BrowserStorageEntry[]>([])

  // Chi tiết 1 workspace đang mở để xem/xóa từng bảng con
  const [inspectingWorkspaceId, setInspectingWorkspaceId] = useState<string | null>(null)
  const [activeNestedCol, setActiveNestedCol] = useState<string>('users')

  // Modal "Xem" JSON cho bất kỳ record nào
  const [viewRecord, setViewRecord] = useState<{
    title: string
    subtitle?: string
    data: any
    onDelete?: () => Promise<void> | void
  } | null>(null)

  // Modal xác nhận Xóa / Xóa hết
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null)
  const [alsoClearBrowser, setAlsoClearBrowser] = useState(false)

  const showSuccess = (text: string) => {
    setNotice({ type: 'success', text })
  }

  const showError = (text: string) => {
    setNotice({ type: 'error', text })
  }

  const loadOverview = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/database/overview')
      const data = await res.json()
      if (res.ok && data.success) {
        setOverview(data)
      } else {
        showError(data.message || 'Không thể kết nối tới Database trên server')
      }
    } catch (err: any) {
      showError(err?.message || 'Lỗi kết nối Database')
    } finally {
      setBrowserEntries(readBrowserStorageEntries())
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) {
      setNotice(null)
      loadOverview()
    } else {
      setInspectingWorkspaceId(null)
      setViewRecord(null)
      setConfirmState(null)
    }
  }, [open, loadOverview])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(t)
  }, [notice])

  const syncLocalWorkspaceCache = (deletedIds?: string | string[], clearedAll = false) => {
    const idList = Array.isArray(deletedIds)
      ? deletedIds.filter(Boolean)
      : deletedIds
      ? [deletedIds]
      : []

    try {
      if (clearedAll) {
        localStorage.removeItem('saved_workspaces')
        localStorage.removeItem('skyoffice_shared_workspace_ids')
        const prefixes = [
          'skyoffice_core_company_',
          'skyoffice_core_users_',
          'skyoffice_core_workspace_config_',
          'skyoffice_projects_',
          'skyoffice_tasks_',
          'skyoffice_issues_',
          'skyoffice_doc_types_',
          'skyoffice_docs_',
        ]
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i)
          if (k && prefixes.some((p) => k.startsWith(p))) {
            localStorage.removeItem(k)
          }
        }
      } else if (idList.length > 0) {
        const idSet = new Set(idList)
        const saved = JSON.parse(localStorage.getItem('saved_workspaces') || '[]')
        if (Array.isArray(saved)) {
          localStorage.setItem(
            'saved_workspaces',
            JSON.stringify(saved.filter((w: any) => !idSet.has(w.roomId) && !idSet.has(w.id) && !idSet.has(w.name)))
          )
        }
        const shared = JSON.parse(localStorage.getItem('skyoffice_shared_workspace_ids') || '[]')
        if (Array.isArray(shared)) {
          localStorage.setItem(
            'skyoffice_shared_workspace_ids',
            JSON.stringify(shared.filter((id: string) => !idSet.has(id)))
          )
        }
        idList.forEach((wsId) => {
          localStorage.removeItem(`skyoffice_core_company_${wsId}`)
          localStorage.removeItem(`skyoffice_core_users_${wsId}`)
          localStorage.removeItem(`skyoffice_core_workspace_config_${wsId}`)
          localStorage.removeItem(`skyoffice_projects_${wsId}`)
          localStorage.removeItem(`skyoffice_tasks_${wsId}`)
          localStorage.removeItem(`skyoffice_issues_${wsId}`)
          localStorage.removeItem(`skyoffice_doc_types_${wsId}`)
          localStorage.removeItem(`skyoffice_docs_${wsId}`)
        })
      }
    } catch {
      // ignore localStorage JSON errors
    }
    onDataChanged?.()
    window.dispatchEvent(new CustomEvent('skyoffice_core_refresh'))
  }

  const clearNestedLocalCache = (wsId: string, collection: string) => {
    const map: Record<string, string[]> = {
      users: [`skyoffice_core_users_${wsId}`],
      projects: [`skyoffice_projects_${wsId}`, `skyoffice_tasks_${wsId}`, `skyoffice_issues_${wsId}`, `skyoffice_docs_${wsId}`],
      tasks: [`skyoffice_tasks_${wsId}`, `skyoffice_issues_${wsId}`],
      issues: [`skyoffice_issues_${wsId}`],
      documentTypes: [`skyoffice_doc_types_${wsId}`, `skyoffice_docs_${wsId}`],
      documents: [`skyoffice_docs_${wsId}`],
    }
    ;(map[collection] || []).forEach((k) => {
      try {
        localStorage.removeItem(k)
      } catch {
        // ignore
      }
    })
  }

  const runMutation = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      await loadOverview()
    } catch (err: any) {
      showError(err?.message || 'Thao tác thất bại')
    } finally {
      setBusy(false)
    }
  }

  const isHiddenOrOrphanedWorkspace = useCallback(
    (ws: any) =>
      ws.isParent === false ||
      Boolean(ws.parentWorkspaceId) ||
      ws.shareMode === 'ask' ||
      Boolean(ws.hasPassword) ||
      Boolean(currentUserId && ws.ownerId && ws.ownerId !== currentUserId),
    [currentUserId]
  )

  const inspectedWorkspace = useMemo(
    () =>
      inspectingWorkspaceId
        ? overview?.workspaces.find((w) => (w.id || w.name) === inspectingWorkspaceId) || null
        : null,
    [overview, inspectingWorkspaceId]
  )

  const q = searchQuery.trim().toLowerCase()

  const filteredWorkspaces = useMemo(() => {
    const list = overview?.workspaces || []
    return list.filter((w) => {
      if (onlyHiddenWorkspaces && !isHiddenOrOrphanedWorkspace(w)) return false
      if (!q) return true
      return JSON.stringify(w).toLowerCase().includes(q)
    })
  }, [overview, onlyHiddenWorkspaces, isHiddenOrOrphanedWorkspace, q])

  const filteredCompanies = useMemo(() => {
    const list = overview?.companies || []
    if (!q) return list
    return list.filter((c) => JSON.stringify(c).toLowerCase().includes(q))
  }, [overview, q])

  const filteredUsers = useMemo(() => {
    const list = (overview?.users || []).filter(
      (u) => !u.isAdmin && u.phone !== 'admin' && u.uid !== 'usr_ADMIN'
    )
    if (!q) return list
    return list.filter((u) => JSON.stringify(u).toLowerCase().includes(q))
  }, [overview, q])

  const filteredNotifications = useMemo(() => {
    const list = overview?.notifications || []
    if (!q) return list
    return list.filter((n) => JSON.stringify(n).toLowerCase().includes(q))
  }, [overview, q])

  const filteredActiveRooms = useMemo(() => {
    const list = overview?.activeRooms || []
    if (!q) return list
    return list.filter((r) => JSON.stringify(r).toLowerCase().includes(q))
  }, [overview, q])

  const filteredBrowserEntries = useMemo(() => {
    if (!q) return browserEntries
    return browserEntries.filter(
      (b) => b.key.toLowerCase().includes(q) || b.rawValue.toLowerCase().includes(q)
    )
  }, [browserEntries, q])

  // Handlers xóa từng record
  const handleDeleteWorkspace = (ws: any) => {
    const targetId = ws.id || ws.name
    setConfirmState({
      title: 'Xóa Workspace khỏi Database',
      message: `Xác nhận xóa vĩnh viễn workspace "${ws.name}" (${targetId}) cùng toàn bộ dữ liệu bên trong và ngắt phòng đang chạy?`,
      onConfirm: () =>
        runMutation(async () => {
          const res = await fetch(`/api/database/workspaces/${encodeURIComponent(targetId)}`, {
            method: 'DELETE',
          })
          const data = await res.json()
          if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi xóa workspace')
          if (inspectingWorkspaceId === targetId) setInspectingWorkspaceId(null)
          syncLocalWorkspaceCache(
            Array.isArray(data.deletedWorkspaceIds) && data.deletedWorkspaceIds.length > 0
              ? data.deletedWorkspaceIds
              : [targetId],
            false
          )
          showSuccess(`Đã xóa workspace "${ws.name}" và các dữ liệu liên quan`)
        }),
    })
  }

  const handleDeleteNestedItem = (wsId: string, collection: string, itemKey: string, label: string) => {
    setConfirmState({
      title: `Xóa bản ghi trong ${collection}`,
      message: `Xóa "${label}" khỏi collection "${collection}" của workspace này?`,
      onConfirm: () =>
        runMutation(async () => {
          const res = await fetch(
            `/api/database/workspaces/${encodeURIComponent(wsId)}/items/${encodeURIComponent(
              collection
            )}/${encodeURIComponent(itemKey)}`,
            { method: 'DELETE' }
          )
          const data = await res.json()
          if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi xóa bản ghi')
          clearNestedLocalCache(wsId, collection)
          onDataChanged?.()
          showSuccess(`Đã xóa "${label}"`)
        }),
    })
  }

  const handleClearNestedCollection = (wsId: string, collection: string, count: number) => {
    setConfirmState({
      title: `Xóa hết "${collection}"`,
      message: `Bạn có chắc chắn muốn xóa toàn bộ ${count} bản ghi trong "${collection}" của workspace "${
        inspectedWorkspace?.name || wsId
      }"?`,
      onConfirm: () =>
        runMutation(async () => {
          const res = await fetch(
            `/api/database/workspaces/${encodeURIComponent(wsId)}/items/${encodeURIComponent(
              collection
            )}/clear`,
            { method: 'POST' }
          )
          const data = await res.json()
          if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi xóa collection')
          clearNestedLocalCache(wsId, collection)
          onDataChanged?.()
          showSuccess(`Đã xóa hết "${collection}"`)
        }),
    })
  }

  const handleDeleteCompany = (comp: any) => {
    setConfirmState({
      title: 'Xóa Công ty khỏi Database',
      message: `Xóa công ty "${comp.name}" (${comp.id}) và gỡ liên kết khỏi các workspace nếu có?`,
      onConfirm: () =>
        runMutation(async () => {
          const res = await fetch(`/api/database/companies/${encodeURIComponent(comp.id)}`, {
            method: 'DELETE',
          })
          const data = await res.json()
          if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi xóa công ty')
          try {
            const cachedComps = JSON.parse(localStorage.getItem('skyoffice_companies') || '[]')
            if (Array.isArray(cachedComps)) {
              localStorage.setItem(
                'skyoffice_companies',
                JSON.stringify(cachedComps.filter((c: any) => c.id !== comp.id))
              )
            }
          } catch {
            // ignore
          }
          onDataChanged?.()
          window.dispatchEvent(new CustomEvent('skyoffice_core_refresh'))
          showSuccess(`Đã xóa công ty "${comp.name}"`)
        }),
    })
  }

  const handleDeleteUser = (usr: any) => {
    setConfirmState({
      title: 'Xóa User khỏi Database',
      message: `Xóa tài khoản "${usr.fullName || usr.username}" (UID: ${usr.uid}, Phone: ${usr.phone}) khỏi hệ thống?`,
      onConfirm: () =>
        runMutation(async () => {
          const res = await fetch(`/api/database/users/${encodeURIComponent(usr.uid)}`, {
            method: 'DELETE',
          })
          const data = await res.json()
          if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi xóa user')
          if (currentUserId && usr.uid === currentUserId) {
            localStorage.removeItem('skyoffice_account_profile')
          }
          onDataChanged?.()
          showSuccess(`Đã xóa user "${usr.username || usr.uid}"`)
        }),
    })
  }

  const handleDeleteNotification = (notif: any) => {
    setConfirmState({
      title: 'Xóa Thông báo khỏi Database',
      message: `Xóa thông báo "${notif.id}" (${notif.message || notif.type})?`,
      onConfirm: () =>
        runMutation(async () => {
          const res = await fetch(`/api/database/notifications/${encodeURIComponent(notif.id)}`, {
            method: 'DELETE',
          })
          const data = await res.json()
          if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi xóa thông báo')
          onDataChanged?.()
          showSuccess('Đã xóa thông báo')
        }),
    })
  }

  const handleDisconnectActiveRoom = (room: any) => {
    setConfirmState({
      title: 'Ngắt Active Room (RAM)',
      message: `Ngắt kết nối phòng đang chạy "${room.name}" (${room.roomId})?`,
      onConfirm: () =>
        runMutation(async () => {
          const res = await fetch(`/api/database/active-rooms/${encodeURIComponent(room.roomId)}`, {
            method: 'DELETE',
          })
          const data = await res.json()
          if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi ngắt phòng')
          onDataChanged?.()
          showSuccess(`Đã ngắt phòng "${room.name}"`)
        }),
    })
  }

  const handleDeleteBrowserKey = (entry: BrowserStorageEntry) => {
    setConfirmState({
      title: `Xóa key ${entry.storage}`,
      message: `Xóa key "${entry.key}" khỏi ${entry.storage} của trình duyệt?`,
      onConfirm: () => {
        if (entry.storage === 'localStorage') window.localStorage.removeItem(entry.key)
        else window.sessionStorage.removeItem(entry.key)
        setBrowserEntries(readBrowserStorageEntries())
        onDataChanged?.()
        showSuccess(`Đã xóa "${entry.key}"`)
      },
    })
  }

  const handleClearTable = (
    target: 'workspaces' | 'companies' | 'users' | 'notifications' | 'activeRooms' | 'browser' | 'all'
  ) => {
    const labels: Record<string, string> = {
      workspaces: 'toàn bộ Workspaces (kể cả phòng con bị ẩn & phòng đang chạy)',
      companies: 'toàn bộ Công ty (Companies)',
      users: 'toàn bộ Tài khoản người dùng (Users)',
      notifications: 'toàn bộ Thông báo (Notifications)',
      activeRooms: 'toàn bộ Active Rooms đang chạy trên server',
      browser: 'toàn bộ dữ liệu cached trong localStorage & sessionStorage',
      all: 'TOÀN BỘ DỮ LIỆU DATABASE TRÊN SERVER',
    }

    setAlsoClearBrowser(target === 'all')
    setConfirmState({
      title: target === 'all' ? 'XÓA HẾT TOÀN BỘ DATABASE' : `Xóa hết ${target}`,
      message: `CẢNH BÁO: Bạn chuẩn bị xóa vĩnh viễn ${labels[target]}. Hành động này không thể hoàn tác!`,
      includeBrowserOption: target === 'all',
      onConfirm: (clearBrowser) =>
        runMutation(async () => {
          if (target === 'browser') {
            window.localStorage.clear()
            window.sessionStorage.clear()
            onDataChanged?.()
            showSuccess('Đã xóa hết Browser Storage')
            return
          }
          const res = await fetch('/api/database/clear', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ target }),
          })
          const data = await res.json()
          if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi khi xóa hết')

          if (target === 'workspaces' || target === 'all') {
            setInspectingWorkspaceId(null)
            syncLocalWorkspaceCache(undefined, true)
          }
          if (target === 'all' && clearBrowser) {
            window.localStorage.clear()
            window.sessionStorage.clear()
          }
          onDataChanged?.()
          showSuccess(`Đã xóa hết dữ liệu (${target})`)
        }),
    })
  }

  const activeNestedMeta = useMemo(
    () => NESTED_COLLECTIONS.find((c) => c.key === activeNestedCol) || NESTED_COLLECTIONS[0],
    [activeNestedCol]
  )

  const nestedItems = useMemo(() => {
    if (!inspectedWorkspace) return []
    const raw = (inspectedWorkspace as any)[activeNestedMeta.key]
    return Array.isArray(raw) ? raw : []
  }, [inspectedWorkspace, activeNestedMeta])

  const totalServerBytes =
    (overview?.stats.fileSizes.workspacesBytes || 0) +
    (overview?.stats.fileSizes.companiesBytes || 0) +
    (overview?.stats.fileSizes.accountsBytes || 0) +
    (overview?.stats.fileSizes.notificationsBytes || 0)

  return (
    <>
      <StyledDbDialog open={open} onClose={onClose} maxWidth={false}>
        <HeaderBar>
          <HeaderTitleGroup>
            <div className="icon-box">
              <StorageIcon />
            </div>
            <div>
              <div className="title-main">
                Database Explorer & Cleaner
                <Chip
                  size="small"
                  label={overview ? 'Connected' : loading ? 'Connecting...' : 'Disconnected'}
                  sx={{
                    height: 20,
                    fontSize: 11,
                    fontWeight: 700,
                    backgroundColor: overview ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.2)',
                    color: overview ? '#34d399' : '#fbbf24',
                  }}
                />
                {overview && (
                  <Chip
                    size="small"
                    label={`DB Size: ${formatBytes(totalServerBytes)}`}
                    sx={{
                      height: 20,
                      fontSize: 11,
                      backgroundColor: 'rgba(56, 189, 248, 0.14)',
                      color: '#38bdf8',
                    }}
                  />
                )}
              </div>
              <div className="title-sub">
                Truy cập toàn bộ dữ liệu dự án (Server JSON, Colyseus RAM & Browser Storage) để Xem, Xóa hoặc Xóa hết dữ liệu ẩn
              </div>
            </div>
          </HeaderTitleGroup>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadOverview}
              disabled={loading || busy}
              sx={{
                color: '#38bdf8',
                borderColor: 'rgba(56, 189, 248, 0.4)',
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Làm mới
            </Button>
            <IconButton onClick={onClose} sx={{ color: '#94a3b8', '&:hover': { color: '#ffffff' } }}>
              <CloseIcon />
            </IconButton>
          </div>
        </HeaderBar>

        <Tabs
          value={activeTab}
          onChange={(_e, v) => {
            setActiveTab(v)
            setInspectingWorkspaceId(null)
          }}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            px: 2,
            background: 'rgba(15, 23, 42, 0.7)',
            '& .MuiTab-root': {
              color: '#94a3b8',
              textTransform: 'none',
              fontWeight: 600,
              fontSize: 13,
              minHeight: 46,
            },
            '& .Mui-selected': { color: '#38bdf8 !important' },
            '& .MuiTabs-indicator': { backgroundColor: '#38bdf8' },
          }}
        >
          <Tab
            icon={<FolderSpecialIcon sx={{ fontSize: 17 }} />}
            iconPosition="start"
            label={`Workspaces (${overview?.stats.workspaceCount ?? 0})`}
          />
          <Tab
            icon={<ApartmentIcon sx={{ fontSize: 17 }} />}
            iconPosition="start"
            label={`Companies (${overview?.stats.companyCount ?? 0})`}
          />
          <Tab
            icon={<PeopleIcon sx={{ fontSize: 17 }} />}
            iconPosition="start"
            label={`Users (${overview?.stats.userCount ?? 0})`}
          />
        </Tabs>

        <DialogContent sx={{ p: '18px 22px' }}>
          {notice && (
            <Alert
              severity={notice.type}
              onClose={() => setNotice(null)}
              sx={{
                mb: 2,
                backgroundColor:
                  notice.type === 'success' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.15)',
                color: notice.type === 'success' ? '#6ee7b7' : '#fca5a5',
                border:
                  notice.type === 'success'
                    ? '1px solid rgba(16, 185, 129, 0.35)'
                    : '1px solid rgba(239, 68, 68, 0.35)',
              }}
            >
              {notice.text}
            </Alert>
          )}

          {/* Thanh tìm kiếm & nút xóa hết theo tab */}
          {!inspectedWorkspace && (
            <ToolbarRow>
              <TextField
                size="small"
                placeholder="Tìm kiếm theo ID, tên, owner hoặc nội dung JSON..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                sx={{ ...darkTextFieldSx, minWidth: 280, flex: 1 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#64748b', fontSize: 18 }} />
                    </InputAdornment>
                  ),
                }}
              />

              {activeTab === 0 && (
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={onlyHiddenWorkspaces}
                      onChange={(e) => setOnlyHiddenWorkspaces(e.target.checked)}
                      sx={{ color: '#fbbf24', '&.Mui-checked': { color: '#fbbf24' } }}
                    />
                  }
                  label={
                    <span style={{ fontSize: 12.5, color: '#e2e8f0' }}>
                      Chỉ dữ liệu ẩn / phòng con ({overview?.stats.hiddenWorkspaceCount ?? 0})
                    </span>
                  }
                />
              )}

              <Button
                size="small"
                variant="outlined"
                color="error"
                startIcon={<DeleteSweepIcon />}
                disabled={busy}
                onClick={() => {
                  const targets = ['workspaces', 'companies', 'users'] as const
                  handleClearTable(targets[activeTab] || 'workspaces')
                }}
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  borderColor: 'rgba(239, 68, 68, 0.5)',
                  color: '#fca5a5',
                  '&:hover': {
                    borderColor: '#ef4444',
                    background: 'rgba(239, 68, 68, 0.14)',
                  },
                }}
              >
                Xóa hết bảng này
              </Button>
            </ToolbarRow>
          )}

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
              <CircularProgress size={32} sx={{ color: '#38bdf8' }} />
            </div>
          ) : (
            <>
              {/* TAB 0: WORKSPACES */}
              {activeTab === 0 && !inspectedWorkspace && (
                <TableContainer>
                  {filteredWorkspaces.length === 0 ? (
                    <Alert severity="info" sx={{ background: 'rgba(30,41,59,0.7)', color: '#cbd5e1' }}>
                      Không có bản ghi Workspace nào khớp điều kiện.
                    </Alert>
                  ) : (
                    filteredWorkspaces.map((ws) => {
                      const targetId = ws.id || ws.name
                      const isHidden = isHiddenOrOrphanedWorkspace(ws)
                      const nestedCount = NESTED_COLLECTIONS.reduce(
                        (sum, c) => sum + (Array.isArray(ws[c.key]) ? ws[c.key].length : 0),
                        0
                      )
                      return (
                        <RecordRow key={targetId} $highlight={isHidden}>
                          <RecordInfo>
                            <div className="primary-line">
                              <span>{ws.name}</span>
                              <Chip
                                size="small"
                                label={`ID: ${targetId}`}
                                sx={{
                                  height: 19,
                                  fontSize: 10.5,
                                  bgcolor: 'rgba(56,189,248,0.14)',
                                  color: '#38bdf8',
                                }}
                              />
                              {ws.isParent === false && (
                                <Chip
                                  size="small"
                                  label={`Phòng con (Ẩn)${ws.parentWorkspaceId ? ` ← ${ws.parentWorkspaceId}` : ''}`}
                                  sx={{
                                    height: 19,
                                    fontSize: 10.5,
                                    bgcolor: 'rgba(245,158,11,0.18)',
                                    color: '#fbbf24',
                                  }}
                                />
                              )}
                              {ws.hasPassword && (
                                <Chip
                                  size="small"
                                  label="Có mật khẩu"
                                  sx={{
                                    height: 19,
                                    fontSize: 10.5,
                                    bgcolor: 'rgba(168,85,247,0.18)',
                                    color: '#d8b4fe',
                                  }}
                                />
                              )}
                              {ws.shareMode === 'ask' && (
                                <Chip
                                  size="small"
                                  label="Ask mode"
                                  sx={{
                                    height: 19,
                                    fontSize: 10.5,
                                    bgcolor: 'rgba(236,72,153,0.18)',
                                    color: '#f9a8d4',
                                  }}
                                />
                              )}
                            </div>
                            <div className="meta-line">
                              <span>Owner: {ws.ownerName || '-'} ({ws.ownerId || 'none'})</span>
                              <span>• {ws.sizeType || `${ws.width || 50}x${ws.height || 50}`}</span>
                              <span>• Tổng {nestedCount} bản ghi con (Users/Projects/Tasks/Docs/Shifts/Map/Chat)</span>
                            </div>
                          </RecordInfo>
                          <ActionGroup>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<VisibilityIcon sx={{ fontSize: 16 }} />}
                              onClick={() => {
                                setInspectingWorkspaceId(targetId)
                                setActiveNestedCol('users')
                              }}
                              sx={{
                                textTransform: 'none',
                                fontSize: 12,
                                color: '#38bdf8',
                                borderColor: 'rgba(56,189,248,0.4)',
                              }}
                            >
                              Xem
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<DeleteOutlineIcon sx={{ fontSize: 16 }} />}
                              disabled={busy}
                              onClick={() => handleDeleteWorkspace(ws)}
                              sx={{
                                textTransform: 'none',
                                fontSize: 12,
                                color: '#fca5a5',
                                borderColor: 'rgba(239,68,68,0.45)',
                              }}
                            >
                              Xóa
                            </Button>
                          </ActionGroup>
                        </RecordRow>
                      )
                    })
                  )}
                </TableContainer>
              )}

              {/* CHI TIẾT 1 WORKSPACE + 17 COLLECTIONS CON */}
              {activeTab === 0 && inspectedWorkspace && (
                <div>
                  <ToolbarRow>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Button
                        size="small"
                        startIcon={<ArrowBackIcon />}
                        onClick={() => setInspectingWorkspaceId(null)}
                        sx={{ color: '#cbd5e1', textTransform: 'none' }}
                      >
                        Quay lại danh sách
                      </Button>
                      <strong style={{ fontSize: 14, color: '#f8fafc' }}>
                        {inspectedWorkspace.name} ({inspectedWorkspace.id || inspectedWorkspace.name})
                      </strong>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<VisibilityIcon />}
                        onClick={() =>
                          setViewRecord({
                            title: `JSON Workspace: ${inspectedWorkspace.name}`,
                            subtitle: `ID: ${inspectedWorkspace.id || inspectedWorkspace.name}`,
                            data: inspectedWorkspace,
                            onDelete: () => handleDeleteWorkspace(inspectedWorkspace),
                          })
                        }
                        sx={{ textTransform: 'none', color: '#38bdf8', borderColor: 'rgba(56,189,248,0.4)' }}
                      >
                        Xem Full JSON
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<DeleteSweepIcon />}
                        disabled={busy || nestedItems.length === 0}
                        onClick={() =>
                          handleClearNestedCollection(
                            inspectedWorkspace.id || inspectedWorkspace.name,
                            activeNestedMeta.key,
                            nestedItems.length
                          )
                        }
                        sx={{ textTransform: 'none', color: '#fca5a5', borderColor: 'rgba(239,68,68,0.45)' }}
                      >
                        Xóa hết {activeNestedMeta.label} ({nestedItems.length})
                      </Button>
                    </div>
                  </ToolbarRow>

                  <NestedCollectionChips>
                    {NESTED_COLLECTIONS.map((col) => {
                      const arr = Array.isArray((inspectedWorkspace as any)[col.key])
                        ? (inspectedWorkspace as any)[col.key]
                        : []
                      const selected = activeNestedCol === col.key
                      return (
                        <Chip
                          key={col.key}
                          size="small"
                          clickable
                          onClick={() => setActiveNestedCol(col.key)}
                          label={`${col.label} (${arr.length})`}
                          sx={{
                            fontWeight: selected ? 700 : 500,
                            backgroundColor: selected
                              ? 'rgba(56, 189, 248, 0.24)'
                              : 'rgba(30, 41, 59, 0.7)',
                            color: selected ? '#38bdf8' : arr.length > 0 ? '#e2e8f0' : '#64748b',
                            border: selected
                              ? '1px solid #38bdf8'
                              : '1px solid rgba(255, 255, 255, 0.08)',
                          }}
                        />
                      )
                    })}
                  </NestedCollectionChips>

                  <TableContainer>
                    {nestedItems.length === 0 ? (
                      <Alert severity="info" sx={{ background: 'rgba(30,41,59,0.7)', color: '#cbd5e1' }}>
                        Collection "{activeNestedMeta.label}" hiện đang trống.
                      </Alert>
                    ) : (
                      nestedItems.map((item: any, idx: number) => {
                        const info = activeNestedMeta.getSummary(item, idx)
                        const wsId = inspectedWorkspace.id || inspectedWorkspace.name
                        return (
                          <RecordRow key={`${info.key}_${idx}`}>
                            <RecordInfo>
                              <div className="primary-line">{info.title}</div>
                              <div className="meta-line">{info.subtitle}</div>
                            </RecordInfo>
                            <ActionGroup>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<VisibilityIcon sx={{ fontSize: 15 }} />}
                                onClick={() =>
                                  setViewRecord({
                                    title: `${activeNestedMeta.label}: ${info.title}`,
                                    subtitle: info.subtitle,
                                    data: item,
                                    onDelete: () =>
                                      handleDeleteNestedItem(wsId, activeNestedMeta.key, info.key, info.title),
                                  })
                                }
                                sx={{ textTransform: 'none', fontSize: 11.5, color: '#38bdf8', borderColor: 'rgba(56,189,248,0.4)' }}
                              >
                                Xem
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                startIcon={<DeleteOutlineIcon sx={{ fontSize: 15 }} />}
                                disabled={busy}
                                onClick={() =>
                                  handleDeleteNestedItem(wsId, activeNestedMeta.key, info.key, info.title)
                                }
                                sx={{ textTransform: 'none', fontSize: 11.5, color: '#fca5a5', borderColor: 'rgba(239,68,68,0.45)' }}
                              >
                                Xóa
                              </Button>
                            </ActionGroup>
                          </RecordRow>
                        )
                      })
                    )}
                  </TableContainer>
                </div>
              )}

              {/* TAB 1: COMPANIES */}
              {activeTab === 1 && (
                <TableContainer>
                  {filteredCompanies.length === 0 ? (
                    <Alert severity="info" sx={{ background: 'rgba(30,41,59,0.7)', color: '#cbd5e1' }}>
                      Không có công ty nào trong companies.json.
                    </Alert>
                  ) : (
                    filteredCompanies.map((comp) => (
                      <RecordRow key={comp.id}>
                        <RecordInfo>
                          <div className="primary-line">
                            <span>{comp.name}</span>
                            <Chip
                              size="small"
                              label={comp.abbr || comp.id}
                              sx={{ height: 19, fontSize: 10.5, bgcolor: 'rgba(56,189,248,0.14)', color: '#38bdf8' }}
                            />
                          </div>
                          <div className="meta-line">
                            <span>ID: {comp.id}</span>
                            <span>• {Array.isArray(comp.departments) ? comp.departments.length : 0} phòng ban</span>
                            <span>• {comp.country || '-'} ({comp.currency || '-'})</span>
                          </div>
                        </RecordInfo>
                        <ActionGroup>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<VisibilityIcon sx={{ fontSize: 16 }} />}
                            onClick={() =>
                              setViewRecord({
                                title: `Company: ${comp.name}`,
                                subtitle: `ID: ${comp.id}`,
                                data: comp,
                                onDelete: () => handleDeleteCompany(comp),
                              })
                            }
                            sx={{ textTransform: 'none', fontSize: 12, color: '#38bdf8', borderColor: 'rgba(56,189,248,0.4)' }}
                          >
                            Xem
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<DeleteOutlineIcon sx={{ fontSize: 16 }} />}
                            disabled={busy}
                            onClick={() => handleDeleteCompany(comp)}
                            sx={{ textTransform: 'none', fontSize: 12, color: '#fca5a5', borderColor: 'rgba(239,68,68,0.45)' }}
                          >
                            Xóa
                          </Button>
                        </ActionGroup>
                      </RecordRow>
                    ))
                  )}
                </TableContainer>
              )}

              {/* TAB 2: USERS */}
              {activeTab === 2 && (
                <TableContainer>
                  {filteredUsers.length === 0 ? (
                    <Alert severity="info" sx={{ background: 'rgba(30,41,59,0.7)', color: '#cbd5e1' }}>
                      Chưa có tài khoản người dùng nào trong accounts.json.
                    </Alert>
                  ) : (
                    <MuiTableContainer
                      sx={{
                        background: 'rgba(15, 23, 42, 0.55)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '10px',
                      }}
                    >
                      <Table size="small">
                        <TableHead>
                          <TableRow
                            sx={{
                              background: 'rgba(30, 41, 59, 0.85)',
                              '& th': {
                                color: '#94a3b8',
                                fontWeight: 700,
                                fontSize: '12px',
                                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                                py: 1.25,
                              },
                            }}
                          >
                            <TableCell>UID</TableCell>
                            <TableCell>Full Name</TableCell>
                            <TableCell>Username</TableCell>
                            <TableCell align="right">Action</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {filteredUsers.map((usr) => (
                            <TableRow
                              key={usr.uid}
                              sx={{
                                '&:hover': { background: 'rgba(30, 41, 59, 0.5)' },
                                '& td': {
                                  color: '#f8fafc',
                                  fontSize: '13px',
                                  borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                                  py: 1.1,
                                },
                              }}
                            >
                              <TableCell>
                                <code
                                  style={{
                                    background: 'rgba(168, 85, 247, 0.16)',
                                    color: '#d8b4fe',
                                    padding: '2px 7px',
                                    borderRadius: 5,
                                    fontSize: 12,
                                    fontWeight: 700,
                                  }}
                                >
                                  {usr.uid}
                                </code>
                              </TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>{usr.fullName || '-'}</TableCell>
                              <TableCell sx={{ color: '#38bdf8 !important', fontWeight: 600 }}>
                                {usr.username || '-'}
                              </TableCell>
                              <TableCell align="right">
                                <ActionGroup style={{ justifyContent: 'flex-end' }}>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<VisibilityIcon sx={{ fontSize: 16 }} />}
                                    onClick={() =>
                                      setViewRecord({
                                        title: `User: ${usr.fullName || usr.username}`,
                                        subtitle: `UID: ${usr.uid} • Phone: ${usr.phone || '-'}`,
                                        data: usr,
                                        onDelete: () => handleDeleteUser(usr),
                                      })
                                    }
                                    sx={{
                                      textTransform: 'none',
                                      fontSize: 12,
                                      color: '#38bdf8',
                                      borderColor: 'rgba(56,189,248,0.4)',
                                    }}
                                  >
                                    Xem
                                  </Button>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    startIcon={<DeleteOutlineIcon sx={{ fontSize: 16 }} />}
                                    disabled={busy}
                                    onClick={() => handleDeleteUser(usr)}
                                    sx={{
                                      textTransform: 'none',
                                      fontSize: 12,
                                      color: '#fca5a5',
                                      borderColor: 'rgba(239,68,68,0.45)',
                                    }}
                                  >
                                    Xóa
                                  </Button>
                                </ActionGroup>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </MuiTableContainer>
                  )}
                </TableContainer>
              )}
            </>
          )}
        </DialogContent>
      </StyledDbDialog>

      {/* Dialog "Xem" JSON chi tiết */}
      <Dialog
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            background: '#0f172a',
            color: '#f8fafc',
            borderRadius: '14px',
            border: '1px solid rgba(56, 189, 248, 0.28)',
          },
        }}
      >
        <HeaderBar style={{ padding: '14px 20px' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{viewRecord?.title}</div>
            {viewRecord?.subtitle && (
              <div style={{ fontSize: 12, color: '#94a3b8' }}>{viewRecord.subtitle}</div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Tooltip title="Copy JSON">
              <IconButton
                size="small"
                onClick={() => {
                  navigator.clipboard?.writeText(JSON.stringify(viewRecord?.data, null, 2))
                  showSuccess('Đã copy JSON vào clipboard')
                }}
                sx={{ color: '#38bdf8' }}
              >
                <ContentCopyIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <IconButton size="small" onClick={() => setViewRecord(null)} sx={{ color: '#94a3b8' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
        </HeaderBar>
        <DialogContent sx={{ p: 2 }}>
          <CodePreview>{JSON.stringify(viewRecord?.data, null, 2)}</CodePreview>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          {viewRecord?.onDelete && (
            <Button
              color="error"
              variant="outlined"
              startIcon={<DeleteOutlineIcon />}
              onClick={() => {
                const del = viewRecord.onDelete
                setViewRecord(null)
                del?.()
              }}
              sx={{ textTransform: 'none' }}
            >
              Xóa bản ghi này
            </Button>
          )}
          <Button onClick={() => setViewRecord(null)} sx={{ color: '#cbd5e1', textTransform: 'none' }}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Xác nhận Xóa / Xóa hết */}
      <Dialog
        open={Boolean(confirmState)}
        onClose={() => !busy && setConfirmState(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            background: '#0f172a',
            color: '#f8fafc',
            borderRadius: '14px',
            border: '1px solid rgba(239, 68, 68, 0.4)',
          },
        }}
      >
        <DialogContent sx={{ pt: 2.5 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <WarningAmberIcon sx={{ color: '#ef4444' }} />
            <strong style={{ fontSize: 15 }}>{confirmState?.title}</strong>
          </div>
          <div style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.5 }}>
            {confirmState?.message}
          </div>
          {confirmState?.includeBrowserOption && (
            <FormControlLabel
              sx={{ mt: 1.5 }}
              control={
                <Checkbox
                  size="small"
                  checked={alsoClearBrowser}
                  onChange={(e) => setAlsoClearBrowser(e.target.checked)}
                  sx={{ color: '#ef4444', '&.Mui-checked': { color: '#ef4444' } }}
                />
              }
              label={
                <span style={{ fontSize: 12, color: '#fca5a5' }}>
                  Đồng thời xóa sạch Browser Storage (localStorage & sessionStorage)
                </span>
              }
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button
            disabled={busy}
            onClick={() => setConfirmState(null)}
            sx={{ color: '#94a3b8', textTransform: 'none' }}
          >
            Hủy
          </Button>
          <Button
            disabled={busy}
            variant="contained"
            color="error"
            onClick={async () => {
              const fn = confirmState?.onConfirm
              setConfirmState(null)
              await fn?.(alsoClearBrowser)
            }}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Xác nhận xóa
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
