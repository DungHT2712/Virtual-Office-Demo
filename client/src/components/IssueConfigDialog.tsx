import React, { useState, useEffect } from 'react'
import styled from 'styled-components'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import Alert from '@mui/material/Alert'
import InputAdornment from '@mui/material/InputAdornment'

import BugReportIcon from '@mui/icons-material/BugReport'
import CloseIcon from '@mui/icons-material/Close'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import SaveIcon from '@mui/icons-material/Save'
import SearchIcon from '@mui/icons-material/Search'

import {
  WorkspaceIssue,
  WorkspaceProject,
  WorkspaceTask,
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
  DialogCardTitle,
  DialogFormGrid as FormGrid,
} from './shared/DialogPrimitives'

const StyledDialog = styled(StyledConfigDialog)``

const HeaderIconBox = styled(DialogHeaderIconBox)`
  background: rgba(244, 63, 94, 0.15);
  border-color: rgba(244, 63, 94, 0.3);
  color: #fb7185;
`

const CardTitle = styled(DialogCardTitle)`
  color: #fb7185;
`

const IssueList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 360px;
  overflow-y: auto;
  padding-right: 4px;

  &::-webkit-scrollbar {
    width: 5px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.15);
    border-radius: 4px;
  }
`

const IssueItem = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 12px 14px;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(244, 63, 94, 0.45);
    background: rgba(15, 23, 42, 0.85);
  }
`

interface Props {
  open: boolean
  onClose: () => void
  roomId: string
  roomName?: string
  issues: WorkspaceIssue[]
  projects: WorkspaceProject[]
  tasks: WorkspaceTask[]
  users: WorkspaceUser[]
  currentUserId: string
  currentUserName: string
  onSave: (updatedIssues: WorkspaceIssue[]) => void
}

export default function IssueConfigDialog({
  open,
  onClose,
  roomId,
  roomName,
  issues,
  projects,
  tasks,
  users,
  currentUserId,
  currentUserName,
  onSave,
}: Props) {
  const [issueList, setIssueList] = useState<WorkspaceIssue[]>(issues)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [projectFilter, setProjectFilter] = useState<string>('All')

  // Form state
  const [isEditing, setIsEditing] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [formTitle, setFormTitle] = useState('')
  const [formCode, setFormCode] = useState('')
  const [formIssueType, setFormIssueType] = useState<WorkspaceIssue['issueType']>('Bug')
  const [formStatus, setFormStatus] = useState<WorkspaceIssue['status']>('Open')
  const [formPriority, setFormPriority] = useState<WorkspaceIssue['priority']>('Medium')
  const [formProjectId, setFormProjectId] = useState('')
  const [formTaskId, setFormTaskId] = useState('')
  const [formAssignee, setFormAssignee] = useState('')
  const [formReporter, setFormReporter] = useState('')
  const [formOpeningDate, setFormOpeningDate] = useState(new Date().toISOString().split('T')[0])
  const [formResolutionDetails, setFormResolutionDetails] = useState('')
  const [formDescription, setFormDescription] = useState('')

  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    setIssueList(issues || [])
    setErrorMsg('')
  }, [issues, open])

  const handleStartAdd = () => {
    setIsEditing(true)
    setEditId(null)
    setFormTitle('')
    setFormCode('ISS-' + Math.floor(Math.random() * 900 + 100))
    setFormIssueType('Bug')
    setFormStatus('Open')
    setFormPriority('Medium')
    setFormProjectId(projects[0]?.id || '')
    setFormTaskId('')
    setFormAssignee(users[0]?.name || currentUserName || 'Admin')
    setFormReporter(currentUserName || users[0]?.name || 'Admin')
    setFormOpeningDate(new Date().toISOString().split('T')[0])
    setFormResolutionDetails('')
    setFormDescription('')
  }

  const handleStartEdit = (iss: WorkspaceIssue) => {
    setIsEditing(true)
    setEditId(iss.id)
    setFormTitle(iss.title || '')
    setFormCode(iss.code || '')
    setFormIssueType(iss.issueType || 'Bug')
    setFormStatus(iss.status || 'Open')
    setFormPriority(iss.priority || 'Medium')
    setFormProjectId(iss.projectId || '')
    setFormTaskId(iss.taskId || '')
    setFormAssignee(iss.assigneeName || '')
    setFormReporter(iss.reporterName || '')
    setFormOpeningDate(iss.openingDate || new Date().toISOString().split('T')[0])
    setFormResolutionDetails(iss.resolutionDetails || '')
    setFormDescription(iss.description || '')
  }

  const handleSaveForm = () => {
    if (!formTitle.trim()) return

    const selectedProj = projects.find((p) => p.id === formProjectId)
    const selectedTask = tasks.find((t) => t.id === formTaskId)
    const selectedAssignee = users.find((u) => u.name === formAssignee || u.id === formAssignee)
    const selectedReporter = users.find((u) => u.name === formReporter || u.id === formReporter)
    const isResolved = formStatus === 'Resolved' || formStatus === 'Closed'

    if (selectedAssignee && selectedAssignee.id !== currentUserId) {
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId: selectedAssignee.id,
          feature: 'Issue',
          itemName: formTitle.trim(),
          workspaceId: roomId,
          workspaceName: roomName || 'Workspace',
          message: `Bạn được gán xử lý Issue "${formTitle.trim()}" trong ${roomName || 'Workspace'}`,
        }),
      }).catch(() => null)
    }

    if (editId) {
      setIssueList(
        issueList.map((iss) =>
          iss.id === editId
            ? {
                ...iss,
                title: formTitle.trim(),
                code: formCode.trim() || iss.code,
                issueType: formIssueType,
                status: formStatus,
                priority: formPriority,
                projectId: formProjectId || undefined,
                projectName: selectedProj ? selectedProj.name : undefined,
                taskId: formTaskId || undefined,
                taskTitle: selectedTask ? selectedTask.title : undefined,
                assigneeId: selectedAssignee ? selectedAssignee.id : iss.assigneeId,
                assigneeName: formAssignee.trim(),
                reporterId: selectedReporter ? selectedReporter.id : iss.reporterId,
                reporterName: formReporter.trim(),
                openingDate: formOpeningDate,
                resolutionDate: isResolved
                  ? iss.resolutionDate || new Date().toISOString().split('T')[0]
                  : undefined,
                resolutionDetails: formResolutionDetails.trim() || undefined,
                description: formDescription.trim(),
                companyId: iss.companyId || selectedProj?.companyId || 'comp_voc',
              }
            : iss
        )
      )
    } else {
      const newIssue: WorkspaceIssue = {
        id: 'issue_' + Math.random().toString(36).substring(2, 9),
        title: formTitle.trim(),
        code: formCode.trim() || 'ISS-' + Math.floor(Math.random() * 900 + 100),
        issueType: formIssueType,
        status: formStatus,
        priority: formPriority,
        projectId: formProjectId || undefined,
        projectName: selectedProj ? selectedProj.name : undefined,
        taskId: formTaskId || undefined,
        taskTitle: selectedTask ? selectedTask.title : undefined,
        assigneeId: selectedAssignee ? selectedAssignee.id : undefined,
        assigneeName: formAssignee.trim() || 'Admin',
        reporterId: selectedReporter ? selectedReporter.id : currentUserId,
        reporterName: formReporter.trim() || currentUserName || 'Admin',
        openingDate: formOpeningDate,
        resolutionDate: isResolved ? new Date().toISOString().split('T')[0] : undefined,
        resolutionDetails: formResolutionDetails.trim() || undefined,
        description: formDescription.trim(),
        companyId: selectedProj?.companyId || 'comp_voc',
      }
      setIssueList([...issueList, newIssue])
    }

    setIsEditing(false)
    setEditId(null)
  }

  const handleDelete = (id: string) => {
    setIssueList(issueList.filter((i) => i.id !== id))
  }

  const handleSaveAll = async () => {
    setSaving(true)
    setErrorMsg('')
    try {
      const res = await fetch(`/api/workspaces/${roomId}/issues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issues: issueList }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Không thể lưu danh sách Issue do ràng buộc dữ liệu.')
        return
      }
      const savedIssues = data.issues || issueList
      localStorage.setItem(`skyoffice_issues_${roomId}`, JSON.stringify(savedIssues))
      onSave(savedIssues)
      setSaveSuccess(true)
      setTimeout(() => {
        setSaveSuccess(false)
        onClose()
      }, 700)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi kết nối khi lưu Issue')
    } finally {
      setSaving(false)
    }
  }

  const tasksForSelectedProject = formProjectId
    ? tasks.filter((t) => !t.projectId || t.projectId === formProjectId)
    : tasks

  const filteredIssues = issueList.filter((i) => {
    const matchSearch =
      (i.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (i.code || '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchStatus = statusFilter === 'All' || i.status === statusFilter
    const matchProject = projectFilter === 'All' || i.projectId === projectFilter
    return matchSearch && matchStatus && matchProject
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved':
      case 'Closed':
        return { bg: 'rgba(16, 185, 129, 0.2)', color: '#34d399', border: 'rgba(16, 185, 129, 0.3)' }
      case 'Replied':
        return { bg: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.3)' }
      case 'On Hold':
        return { bg: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.3)' }
      default:
        return { bg: 'rgba(244, 63, 94, 0.2)', color: '#fb7185', border: 'rgba(244, 63, 94, 0.3)' }
    }
  }

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'Urgent':
        return { bg: 'rgba(244, 63, 94, 0.2)', color: '#f43f5e' }
      case 'High':
        return { bg: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24' }
      case 'Medium':
        return { bg: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8' }
      default:
        return { bg: 'rgba(148, 163, 184, 0.2)', color: '#cbd5e1' }
    }
  }

  const textFieldStyles = {
    '& .MuiOutlinedInput-root': {
      color: '#f8fafc',
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      borderRadius: '8px',
      fontSize: '13px',
      '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.15)' },
      '&:hover fieldset': { borderColor: '#fb7185' },
      '&.Mui-focused fieldset': { borderColor: '#fb7185' },
    },
    '& .MuiInputLabel-root': { color: '#94a3b8', fontSize: '13px' },
    '& .MuiInputLabel-root.Mui-focused': { color: '#fb7185' },
  }

  return (
    <StyledDialog open={open} onClose={onClose} fullWidth $maxWidth="760px">
      <HeaderRow>
        <HeaderLeft>
          <HeaderIconBox>
            <BugReportIcon sx={{ fontSize: 24 }} />
          </HeaderIconBox>
          <TitleGroup>
            <span className="title">Quản lý Issue & Ticket (Frappe Support / Projects)</span>
            <span className="subtitle">Theo dõi lỗi, yêu cầu hỗ trợ liên kết với Project & Task</span>
          </TitleGroup>
        </HeaderLeft>
        <IconButton onClick={onClose} sx={{ color: '#94a3b8', '&:hover': { color: '#fff' } }}>
          <CloseIcon />
        </IconButton>
      </HeaderRow>

      <DialogContent sx={{ p: '20px 24px', maxHeight: '72vh', overflowY: 'auto' }}>
        {saveSuccess && (
          <Alert severity="success" sx={{ mb: 2, backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
            Đã lưu danh sách Issue & Ticket thành công!
          </Alert>
        )}
        {errorMsg && (
          <Alert severity="error" onClose={() => setErrorMsg('')} sx={{ mb: 2, backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.35)' }}>
            {errorMsg}
          </Alert>
        )}

        <FormPopupDialog open={isEditing} onClose={() => setIsEditing(false)} maxWidth={false}>
          <DialogContent sx={{ p: '20px 24px', color: '#f1f5f9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <CardTitle style={{ marginBottom: 0 }}>
                <BugReportIcon fontSize="small" />
                {editId ? 'Chỉnh sửa Issue' : 'Tạo Issue / Ticket mới'}
              </CardTitle>
              <IconButton size="small" onClick={() => setIsEditing(false)} sx={{ color: '#94a3b8' }}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </div>
            <FormGrid>
              <TextField
                label="Tiêu đề Issue (Subject) *"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                size="small"
                fullWidth
                placeholder="VD: Lỗi không đồng bộ ca làm..."
                sx={textFieldStyles}
              />
              <TextField
                label="Mã Issue (Code)"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                size="small"
                fullWidth
                placeholder="VD: ISS-001"
                sx={textFieldStyles}
              />
              <FormControl fullWidth size="small" sx={textFieldStyles}>
                <InputLabel>Loại Issue (Issue Type)</InputLabel>
                <Select
                  value={formIssueType}
                  label="Loại Issue (Issue Type)"
                  onChange={(e) => setFormIssueType(e.target.value as any)}
                  sx={{ color: '#f8fafc' }}
                >
                  <MenuItem value="Bug">Bug (Lỗi hệ thống)</MenuItem>
                  <MenuItem value="Feature Request">Feature Request (Yêu cầu tính năng)</MenuItem>
                  <MenuItem value="Support">Support (Hỗ trợ)</MenuItem>
                  <MenuItem value="Infrastructure">Infrastructure (Hạ tầng)</MenuItem>
                  <MenuItem value="Other">Other (Khác)</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small" sx={textFieldStyles}>
                <InputLabel>Trạng thái (Status)</InputLabel>
                <Select
                  value={formStatus}
                  label="Trạng thái (Status)"
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  sx={{ color: '#f8fafc' }}
                >
                  <MenuItem value="Open">Open (Đang mở)</MenuItem>
                  <MenuItem value="Replied">Replied (Đã phản hồi)</MenuItem>
                  <MenuItem value="On Hold">On Hold (Tạm hoãn)</MenuItem>
                  <MenuItem value="Resolved">Resolved (Đã giải quyết)</MenuItem>
                  <MenuItem value="Closed">Closed (Đã đóng)</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small" sx={textFieldStyles}>
                <InputLabel>Dự án liên quan (Project)</InputLabel>
                <Select
                  value={formProjectId}
                  label="Dự án liên quan (Project)"
                  onChange={(e) => {
                    setFormProjectId(e.target.value)
                    setFormTaskId('')
                  }}
                  sx={{ color: '#f8fafc' }}
                >
                  <MenuItem value="">-- Không thuộc dự án --</MenuItem>
                  {projects.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth size="small" sx={textFieldStyles}>
                <InputLabel>Công việc liên quan (Task)</InputLabel>
                <Select
                  value={formTaskId}
                  label="Công việc liên quan (Task)"
                  onChange={(e) => setFormTaskId(e.target.value)}
                  sx={{ color: '#f8fafc' }}
                >
                  <MenuItem value="">-- Không gắn Task --</MenuItem>
                  {tasksForSelectedProject.map((t) => (
                    <MenuItem key={t.id} value={t.id}>
                      {t.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth size="small" sx={textFieldStyles}>
                <InputLabel>Độ ưu tiên (Priority)</InputLabel>
                <Select
                  value={formPriority}
                  label="Độ ưu tiên (Priority)"
                  onChange={(e) => setFormPriority(e.target.value as any)}
                  sx={{ color: '#f8fafc' }}
                >
                  <MenuItem value="Low">Low (Thấp)</MenuItem>
                  <MenuItem value="Medium">Medium (Trung bình)</MenuItem>
                  <MenuItem value="High">High (Cao)</MenuItem>
                  <MenuItem value="Urgent">Urgent (Khẩn cấp)</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Ngày mở (Opening Date)"
                type="date"
                value={formOpeningDate}
                onChange={(e) => setFormOpeningDate(e.target.value)}
                size="small"
                fullWidth
                InputLabelProps={{ shrink: true }}
                sx={textFieldStyles}
              />
              <FormControl fullWidth size="small" sx={textFieldStyles}>
                <InputLabel>Người báo cáo (Raised By)</InputLabel>
                <Select
                  value={formReporter}
                  label="Người báo cáo (Raised By)"
                  onChange={(e) => setFormReporter(e.target.value)}
                  sx={{ color: '#f8fafc' }}
                >
                  {users.map((u) => (
                    <MenuItem key={u.id} value={u.name}>
                      {u.name} (@{u.username})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth size="small" sx={textFieldStyles}>
                <InputLabel>Người xử lý (Assigned To)</InputLabel>
                <Select
                  value={formAssignee}
                  label="Người xử lý (Assigned To)"
                  onChange={(e) => setFormAssignee(e.target.value)}
                  sx={{ color: '#f8fafc' }}
                >
                  {users.map((u) => (
                    <MenuItem key={u.id} value={u.name}>
                      {u.name} (@{u.username})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </FormGrid>

            <TextField
              label="Mô tả chi tiết vấn đề"
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              size="small"
              fullWidth
              multiline
              rows={2}
              sx={{ ...textFieldStyles, mt: '14px' }}
            />

            {(formStatus === 'Resolved' || formStatus === 'Closed') && (
              <TextField
                label="Chi tiết xử lý (Resolution Details)"
                value={formResolutionDetails}
                onChange={(e) => setFormResolutionDetails(e.target.value)}
                size="small"
                fullWidth
                multiline
                rows={2}
                placeholder="Mô tả nguyên nhân và cách khắc phục..."
                sx={{ ...textFieldStyles, mt: '12px' }}
              />
            )}

          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(148, 163, 184, 0.12)', gap: 1 }}>
            <Button onClick={() => setIsEditing(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
              Hủy
            </Button>
            <Button
              variant="contained"
              onClick={handleSaveForm}
              disabled={!formTitle.trim()}
              sx={{
                background: '#e11d48',
                color: '#fff',
                textTransform: 'none',
                fontWeight: 700,
                '&:hover': { background: '#be123c' },
              }}
            >
              {editId ? 'Cập Nhật Issue' : 'Thêm Issue'}
            </Button>
          </DialogActions>
        </FormPopupDialog>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <TextField
                placeholder="Tìm Issue theo tiêu đề hoặc mã..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                size="small"
                sx={{ ...textFieldStyles, width: '210px' }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#94a3b8', fontSize: 18 }} />
                    </InputAdornment>
                  ),
                }}
              />
              <FormControl size="small" sx={{ ...textFieldStyles, width: '140px' }}>
                <Select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  sx={{ color: '#f8fafc', fontSize: '12px' }}
                >
                  <MenuItem value="All">Mọi Dự án</MenuItem>
                  {projects.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ ...textFieldStyles, width: '125px' }}>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  sx={{ color: '#f8fafc', fontSize: '12px' }}
                >
                  <MenuItem value="All">Mọi Trạng thái</MenuItem>
                  <MenuItem value="Open">Open</MenuItem>
                  <MenuItem value="Replied">Replied</MenuItem>
                  <MenuItem value="On Hold">On Hold</MenuItem>
                  <MenuItem value="Resolved">Resolved</MenuItem>
                  <MenuItem value="Closed">Closed</MenuItem>
                </Select>
              </FormControl>
            </div>
            <Button
              variant="contained"
              startIcon={<AddCircleOutlineIcon />}
              onClick={handleStartAdd}
              sx={{
                background: '#e11d48',
                color: '#fff',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '13px',
                '&:hover': { background: '#be123c' },
              }}
            >
              Tạo Issue Mới
            </Button>
          </div>

        <SectionCard>
          <CardTitle>
            <BugReportIcon fontSize="small" /> Danh sách Issue ({filteredIssues.length})
          </CardTitle>

          {filteredIssues.length === 0 ? (
            <div style={{ fontSize: '13px', color: '#94a3b8', textAlign: 'center', padding: '16px 0' }}>
              Không tìm thấy Issue nào.
            </div>
          ) : (
            <IssueList>
              {filteredIssues.map((iss) => {
                const statusStyle = getStatusColor(iss.status)
                const priorityStyle = getPriorityColor(iss.priority)
                return (
                  <IssueItem key={iss.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                          {iss.code && (
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#fb7185', background: 'rgba(244, 63, 94, 0.12)', padding: '2px 6px', borderRadius: 4 }}>
                              {iss.code}
                            </span>
                          )}
                          <span style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc' }}>{iss.title}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Chip
                            label={iss.status}
                            size="small"
                            sx={{
                              height: '18px',
                              fontSize: '10px',
                              fontWeight: 600,
                              backgroundColor: statusStyle.bg,
                              color: statusStyle.color,
                              border: `1px solid ${statusStyle.border}`,
                            }}
                          />
                          <Chip
                            label={iss.priority || 'Medium'}
                            size="small"
                            sx={{
                              height: '18px',
                              fontSize: '10px',
                              backgroundColor: priorityStyle.bg,
                              color: priorityStyle.color,
                            }}
                          />
                          {iss.issueType && (
                            <Chip
                              label={iss.issueType}
                              size="small"
                              sx={{
                                height: '18px',
                                fontSize: '10px',
                                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                                color: '#e2e8f0',
                              }}
                            />
                          )}
                          {iss.projectName && (
                            <span style={{ fontSize: '11px', color: '#fbbf24' }}>• Dự án: {iss.projectName}</span>
                          )}
                          {iss.taskTitle && (
                            <span style={{ fontSize: '11px', color: '#34d399' }}>• Task: {iss.taskTitle}</span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 2 }}>
                        <Tooltip title="Chỉnh sửa">
                          <IconButton size="small" onClick={() => handleStartEdit(iss)} sx={{ color: '#94a3b8', '&:hover': { color: '#fb7185' } }}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Xóa">
                          <IconButton size="small" onClick={() => handleDelete(iss.id)} sx={{ color: '#94a3b8', '&:hover': { color: '#ef4444' } }}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', flexWrap: 'wrap', gap: 6 }}>
                      <span>Báo cáo: {iss.reporterName || 'Admin'} • Xử lý: {iss.assigneeName || 'Admin'}</span>
                      <span>Ngày mở: {iss.openingDate || 'Chưa rõ'}</span>
                    </div>
                  </IssueItem>
                )
              })}
            </IssueList>
          )}
        </SectionCard>
      </DialogContent>

      <DialogActions sx={{ p: '14px 24px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
        <Button onClick={onClose} sx={{ color: '#94a3b8', textTransform: 'none' }}>
          Đóng
        </Button>
        <Button
          variant="contained"
          onClick={handleSaveAll}
          disabled={saving}
          startIcon={<SaveIcon />}
          sx={{
            background: '#e11d48',
            color: '#fff',
            textTransform: 'none',
            fontWeight: 700,
            px: 3,
            '&:hover': { background: '#be123c' },
          }}
        >
          {saving ? 'Đang lưu...' : 'Lưu Danh Sách Issue'}
        </Button>
      </DialogActions>
    </StyledDialog>
  )
}
