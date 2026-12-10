import React, { useState, useEffect } from 'react'
import styled from 'styled-components'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Chip from '@mui/material/Chip'
import Alert from '@mui/material/Alert'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import InputAdornment from '@mui/material/InputAdornment'

import PeopleIcon from '@mui/icons-material/People'
import PersonIcon from '@mui/icons-material/Person'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import VpnKeyIcon from '@mui/icons-material/VpnKey'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import CloseIcon from '@mui/icons-material/Close'
import SaveIcon from '@mui/icons-material/Save'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import SearchIcon from '@mui/icons-material/Search'
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh'

import { WorkspaceUser, WorkspaceCompany } from '../types/core'
import { useAppDispatch } from '../hooks'
import { setPlayerName } from '../stores/UserStore'
import phaserGame from '../PhaserGame'
import Game from '../scenes/Game'
import {
  StyledConfigDialog as StyledDialog,
  DialogHeaderRow as HeaderRow,
  DialogHeaderLeft as HeaderLeft,
  DialogHeaderIconBox,
  DialogTitleGroup as TitleGroup,
  DialogSectionCard as SectionCard,
  DialogCardTitle,
  DialogFormGrid as FormGrid,
  FormPopupDialog,
} from './shared/DialogPrimitives'

const HeaderIconBox = styled(DialogHeaderIconBox).attrs({
  $bg: 'rgba(168, 85, 247, 0.12)',
  $borderColor: 'rgba(168, 85, 247, 0.3)',
  $color: '#c084fc',
})``

const CardTitle = styled(DialogCardTitle).attrs({
  $color: '#c084fc',
})``

const UserListContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 320px;
  overflow-y: auto;
  margin-top: 10px;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.15);
    border-radius: 4px;
  }
`

const UserItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 10px 14px;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(168, 85, 247, 0.3);
    background: rgba(30, 41, 59, 0.8);
  }
`

const UserInfoLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`

const AvatarBadge = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #a855f7, #6366f1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 14px;
  flex-shrink: 0;
`

const UserDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  .name-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .name {
    font-size: 14px;
    font-weight: 600;
    color: #f8fafc;
  }

  .username {
    font-size: 12px;
    color: #94a3b8;
  }

  .meta {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    color: #cbd5e1;
    margin-top: 2px;
  }
`

interface Props {
  open: boolean
  onClose: () => void
  roomId: string
  company: WorkspaceCompany
  users: WorkspaceUser[]
  currentUserId: string
  currentUserName: string
  onSave: (updatedUsers: WorkspaceUser[]) => void
}

export default function UserConfigDialog({
  open,
  onClose,
  roomId,
  company,
  users,
  currentUserId,
  currentUserName,
  onSave,
}: Props) {
  const dispatch = useAppDispatch()
  const [activeTab, setActiveTab] = useState(0)
  const [userList, setUserList] = useState<WorkspaceUser[]>(users)
  const [searchTerm, setSearchTerm] = useState('')

  // Form thêm / sửa user
  const [isEditing, setIsEditing] = useState(false)
  const [editUserId, setEditUserId] = useState<string | null>(null)
  const [formUid, setFormUid] = useState('')
  const [formName, setFormName] = useState('')
  const [formUsername, setFormUsername] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [uidLookupLoading, setUidLookupLoading] = useState(false)
  const [uidLookupError, setUidLookupError] = useState('')
  const [uidVerified, setUidVerified] = useState(false)
  const [formEmail, setFormEmail] = useState('')
  const [formDeptId, setFormDeptId] = useState('')
  const [formRole, setFormRole] = useState('Member')
  const [formUserType, setFormUserType] = useState<'System User' | 'Employee'>('System User')
  const [formDesignation, setFormDesignation] = useState('')
  const [formReportsTo, setFormReportsTo] = useState('')
  const [formStatus, setFormStatus] = useState<'active' | 'disabled'>('active')

  // Current user's own profile state
  const [myName, setMyName] = useState(currentUserName)
  const [myUsername, setMyUsername] = useState(
    localStorage.getItem('skyoffice_user_login_name') || currentUserName.toLowerCase().replace(/\s+/g, '')
  )
  const [myPassword, setMyPassword] = useState(
    localStorage.getItem('skyoffice_user_password') || ''
  )
  const [showMyPassword, setShowMyPassword] = useState(false)

  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    setUserList(users)
    setErrorMsg('')
  }, [users, open])

  useEffect(() => {
    setMyName(currentUserName)
  }, [currentUserName])

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
    let gen = ''
    for (let i = 0; i < 10; i++) {
      gen += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setMyPassword(gen)
    setShowMyPassword(true)
  }

  const handleLookupUid = async (rawUid?: string) => {
    const cleanUid = (rawUid !== undefined ? rawUid : formUid).trim()
    if (!cleanUid) {
      setUidLookupError('Vui lòng nhập UID của user.')
      setUidVerified(false)
      setFormName('')
      setFormUsername('')
      setFormPhone('')
      return
    }
    setUidLookupLoading(true)
    setUidLookupError('')
    try {
      const res = await fetch(`/api/auth/account/${encodeURIComponent(cleanUid)}`)
      const data = await res.json()
      if (!res.ok || !data.success || !data.account || data.account.isAdmin || data.account.phone === 'admin') {
        setUidVerified(false)
        setFormName('')
        setFormUsername('')
        setFormPhone('')
        setUidLookupError('Không tìm thấy tài khoản người dùng với UID này.')
        return
      }
      setFormUid(data.account.uid)
      setFormName(data.account.fullName || '')
      setFormUsername(data.account.username || '')
      setFormPhone(data.account.phone || '')
      setUidVerified(true)
      setUidLookupError('')
    } catch {
      setUidVerified(false)
      setUidLookupError('Lỗi kết nối khi kiểm tra UID.')
    } finally {
      setUidLookupLoading(false)
    }
  }

  const safeDepartments = company?.departments || []

  const handleStartAdd = () => {
    setIsEditing(true)
    setEditUserId(null)
    setFormUid('')
    setFormName('')
    setFormUsername('')
    setFormPhone('')
    setUidVerified(false)
    setUidLookupError('')
    setFormEmail('')
    setFormDeptId(safeDepartments[0]?.id || '')
    setFormRole('Employee')
    setFormUserType('Employee')
    setFormDesignation('')
    setFormReportsTo('')
    setFormStatus('active')
  }

  const handleStartEdit = (user: WorkspaceUser) => {
    setIsEditing(true)
    setEditUserId(user.id)
    setFormUid(user.id || '')
    setFormName(user.name || '')
    setFormUsername(user.username || '')
    setFormPhone(user.phone || '')
    setUidVerified(true)
    setUidLookupError('')
    setFormEmail(user.email || '')
    setFormDeptId(user.departmentId || '')
    setFormRole(user.role || 'Member')
    setFormUserType(user.userType || 'System User')
    setFormDesignation(user.designation || '')
    setFormReportsTo(user.reportsTo || '')
    setFormStatus(user.status || 'active')
  }

  const handleSaveFormUser = () => {
    if (!formName.trim() || !formUsername.trim()) return

    if (editUserId) {
      // Cập nhật user hiện tại
      setUserList(
        userList.map((u) =>
          u.id === editUserId
            ? {
                ...u,
                name: formName.trim(),
                username: formUsername.trim(),
                phone: formPhone.trim(),
                email: formEmail.trim(),
                companyId: company?.id || u.companyId,
                departmentId: formDeptId,
                role: formRole,
                userType: formUserType,
                designation: formDesignation.trim(),
                reportsTo: formReportsTo || undefined,
                status: formStatus,
              }
            : u
        )
      )
    } else {
      const cleanUid = formUid.trim()
      if (!cleanUid || !uidVerified) {
        setUidLookupError('Vui lòng nhập UID hợp lệ và kiểm tra tài khoản trước khi thêm.')
        return
      }
      if (userList.some((u) => u.id === cleanUid)) {
        setUidLookupError(`User với UID "${cleanUid}" đã có trong Workspace này.`)
        return
      }
      // Thêm mới user từ Account UID
      const newUser: WorkspaceUser = {
        id: cleanUid,
        name: formName.trim(),
        username: formUsername.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || `${formUsername.trim()}@${company?.domain || 'office.local'}`,
        companyId: company?.id,
        departmentId: formDeptId || safeDepartments[0]?.id,
        role: formRole,
        userType: formUserType,
        designation: formDesignation.trim(),
        reportsTo: formReportsTo || undefined,
        status: formStatus,
      }
      setUserList([...userList, newUser])
    }

    setIsEditing(false)
    setEditUserId(null)
  }

  const handleDeleteUser = (id: string) => {
    setUserList(userList.filter((u) => u.id !== id))
  }

  const handleSaveMyProfile = () => {
    if (!myName.trim()) return
    localStorage.setItem('skyoffice_player_name', myName.trim())
    localStorage.setItem('skyoffice_user_login_name', myUsername.trim())
    localStorage.setItem('skyoffice_user_password', myPassword)

    // Cập nhật Redux Store
    dispatch(setPlayerName(myName.trim()))

    // Cập nhật Phaser player tag
    const game = phaserGame.scene.keys.game as Game
    if (game && game.myPlayer) {
      game.myPlayer.setPlayerName(myName.trim())
    }

    // Cập nhật trong userList nếu có user trùng ID hoặc trùng Username
    const updatedUsers = userList.map((u) => {
      if (u.id === currentUserId || u.name === currentUserName) {
        return {
          ...u,
          name: myName.trim(),
          username: myUsername.trim(),
          password: myPassword,
        }
      }
      return u
    })
    setUserList(updatedUsers)

    setStatusMsg('Đã cập nhật thông tin cá nhân của bạn!')
    setSaveSuccess(true)
    setTimeout(() => {
      setSaveSuccess(false)
    }, 2000)
  }

  const handleSaveAll = async () => {
    setSaving(true)
    setErrorMsg('')
    try {
      const res = await fetch(`/api/workspaces/${roomId}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ users: userList }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Không thể lưu danh sách người dùng do ràng buộc dữ liệu.')
        return
      }
      const savedUsers = data.users || userList
      localStorage.setItem(`skyoffice_core_users_${roomId}`, JSON.stringify(savedUsers))
      onSave(savedUsers)
      setStatusMsg('Đã lưu cấu hình người dùng Workspace thành công!')
      setSaveSuccess(true)
      setTimeout(() => {
        setSaveSuccess(false)
        onClose()
      }, 700)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi kết nối khi lưu người dùng')
    } finally {
      setSaving(false)
    }
  }

  const filteredUsers = userList.filter(
    (u) =>
      (u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.designation || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const textFieldStyles = {
    '& .MuiOutlinedInput-root': {
      color: '#f8fafc',
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      borderRadius: '8px',
      fontSize: '13px',
      '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.15)' },
      '&:hover fieldset': { borderColor: '#c084fc' },
      '&.Mui-focused fieldset': { borderColor: '#c084fc' },
    },
    '& .MuiInputLabel-root': { color: '#94a3b8', fontSize: '13px' },
    '& .MuiInputLabel-root.Mui-focused': { color: '#c084fc' },
  }

  const getDepartmentName = (deptId?: string) => {
    if (!deptId) return 'Chưa phân bổ'
    const found = safeDepartments.find((d) => d.id === deptId)
    return found ? found.name : deptId
  }

  const getUserNameById = (uid?: string) => {
    if (!uid) return ''
    return userList.find((u) => u.id === uid)?.name || uid
  }

  return (
    <StyledDialog open={open} onClose={onClose} fullWidth>
      <HeaderRow>
        <HeaderLeft>
          <HeaderIconBox>
            <PeopleIcon sx={{ fontSize: 24 }} />
          </HeaderIconBox>
          <TitleGroup>
            <span className="title">Thiết lập User (Người dùng, Mật khẩu & Phân quyền)</span>
            <span className="subtitle">Mô hình quản lý nhân sự & tài khoản Frappe ERP</span>
          </TitleGroup>
        </HeaderLeft>
        <IconButton onClick={onClose} size="small" sx={{ color: '#94a3b8' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </HeaderRow>

      <Tabs
        value={activeTab}
        onChange={(_, val) => setActiveTab(val)}
        sx={{
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          px: 3,
          '& .MuiTab-root': {
            color: '#94a3b8',
            textTransform: 'none',
            fontSize: '13px',
            fontWeight: 600,
            '&.Mui-selected': { color: '#c084fc' },
          },
          '& .MuiTabs-indicator': { backgroundColor: '#c084fc' },
        }}
      >
        <Tab icon={<PersonIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Tài khoản của bạn" />
        <Tab
          icon={<PeopleIcon sx={{ fontSize: 18 }} />}
          iconPosition="start"
          label={`Danh sách người dùng (${userList.length})`}
        />
      </Tabs>

      <DialogContent sx={{ p: 3 }}>
        {errorMsg && (
          <Alert
            severity="error"
            onClose={() => setErrorMsg('')}
            sx={{ mb: 2, background: 'rgba(239, 68, 68, 0.16)', color: '#fca5a5' }}
          >
            {errorMsg}
          </Alert>
        )}
        {saveSuccess && (
          <Alert
            icon={<CheckCircleOutlineIcon fontSize="inherit" />}
            severity="success"
            sx={{ mb: 2, background: 'rgba(16, 185, 129, 0.2)', color: '#34d399' }}
          >
            {statusMsg || 'Đã lưu thiết lập thành công!'}
          </Alert>
        )}

        {activeTab === 0 && (
          <div>
            <SectionCard>
              <CardTitle>
                <PersonIcon fontSize="small" /> Thông tin tài khoản đăng nhập hiện tại
              </CardTitle>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: 14 }}>
                Thiết lập Tên hiển thị, Tên đăng nhập và Mật khẩu cho tài khoản cá nhân của bạn trong Workspace.
              </div>

              <FormGrid>
                <TextField
                  label="Họ và Tên (Full Name)"
                  value={myName}
                  onChange={(e) => setMyName(e.target.value)}
                  size="small"
                  fullWidth
                  placeholder="VD: Nguyễn Văn A"
                  sx={textFieldStyles}
                />
                <TextField
                  label="Tên đăng nhập (Username / User)"
                  value={myUsername}
                  onChange={(e) => setMyUsername(e.target.value)}
                  size="small"
                  fullWidth
                  placeholder="VD: nguyenvana"
                  sx={textFieldStyles}
                />
                <TextField
                  label="Mật khẩu (Password)"
                  type={showMyPassword ? 'text' : 'password'}
                  value={myPassword}
                  onChange={(e) => setMyPassword(e.target.value)}
                  size="small"
                  fullWidth
                  placeholder="Nhập mật khẩu"
                  sx={textFieldStyles}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() => setShowMyPassword(!showMyPassword)}
                          sx={{ color: '#94a3b8' }}
                        >
                          {showMyPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                        <Tooltip title="Tạo mật khẩu ngẫu nhiên">
                          <IconButton
                            size="small"
                            onClick={() => handleGeneratePassword()}
                            sx={{ color: '#c084fc' }}
                          >
                            <AutoFixHighIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ),
                  }}
                />
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <Button
                    variant="contained"
                    onClick={handleSaveMyProfile}
                    startIcon={<SaveIcon />}
                    sx={{
                      background: '#9333ea',
                      textTransform: 'none',
                      fontWeight: 600,
                      fontSize: '13px',
                      height: '40px',
                      px: 3,
                      '&:hover': { background: '#7e22ce' },
                    }}
                  >
                    Lưu Tài Khoản Này
                  </Button>
                </div>
              </FormGrid>
            </SectionCard>
          </div>
        )}

        {activeTab === 1 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <TextField
                placeholder="Tìm kiếm theo Tên hoặc Username..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                size="small"
                sx={{ ...textFieldStyles, width: '280px' }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#94a3b8', fontSize: 18 }} />
                    </InputAdornment>
                  ),
                }}
              />
              <Button
                variant="contained"
                startIcon={<PersonAddIcon />}
                onClick={handleStartAdd}
                sx={{
                  background: '#9333ea',
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '13px',
                  '&:hover': { background: '#7e22ce' },
                }}
              >
                Thêm User Mới
              </Button>
            </div>

            <FormPopupDialog open={isEditing} onClose={() => setIsEditing(false)} maxWidth={false}>
              <HeaderRow>
                <HeaderLeft>
                  <CardTitle style={{ marginBottom: 0 }}>
                    <VpnKeyIcon fontSize="small" />
                    {editUserId ? 'Chỉnh sửa thông tin User' : 'Thêm User mới vào Workspace'}
                  </CardTitle>
                </HeaderLeft>
                <IconButton size="small" onClick={() => setIsEditing(false)} sx={{ color: '#94a3b8' }}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </HeaderRow>
              <DialogContent sx={{ p: '20px 24px' }}>

                {uidLookupError && (
                  <Alert
                    severity="error"
                    sx={{ mb: 2, backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.35)' }}
                  >
                    {uidLookupError}
                  </Alert>
                )}

                <FormGrid>
                  <TextField
                    label="UID của User *"
                    value={formUid}
                    onChange={(e) => {
                      const val = e.target.value
                      setFormUid(val)
                      setUidVerified(false)
                      setUidLookupError('')
                      if (!editUserId) {
                        setFormName('')
                        setFormUsername('')
                        setFormPhone('')
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !editUserId) {
                        e.preventDefault()
                        handleLookupUid()
                      }
                    }}
                    onBlur={() => {
                      if (!editUserId && formUid.trim() && !uidVerified) {
                        handleLookupUid()
                      }
                    }}
                    size="small"
                    fullWidth
                    placeholder="VD: usr_9WH76K"
                    sx={textFieldStyles}
                    InputProps={{
                      readOnly: Boolean(editUserId),
                      endAdornment: !editUserId ? (
                        <InputAdornment position="end">
                          <Button
                            size="small"
                            onClick={() => handleLookupUid()}
                            disabled={uidLookupLoading || !formUid.trim()}
                            sx={{
                              color: '#38bdf8',
                              textTransform: 'none',
                              fontWeight: 700,
                              fontSize: '12px',
                              minWidth: 'auto',
                            }}
                          >
                            {uidLookupLoading ? 'Đang tìm...' : 'Kiểm tra'}
                          </Button>
                        </InputAdornment>
                      ) : undefined,
                    }}
                  />
                  <TextField
                    label="Phone (Tự động từ UID)"
                    value={formPhone}
                    size="small"
                    fullWidth
                    placeholder="Tự động điền theo UID"
                    sx={textFieldStyles}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="Full name (Tự động từ UID)"
                    value={formName}
                    size="small"
                    fullWidth
                    placeholder="Tự động điền theo UID"
                    sx={textFieldStyles}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="Username (Tự động từ UID)"
                    value={formUsername}
                    size="small"
                    fullWidth
                    placeholder="Tự động điền theo UID"
                    sx={textFieldStyles}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="Email liên hệ"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    size="small"
                    fullWidth
                    placeholder="VD: user@office.local"
                    sx={textFieldStyles}
                  />

                  {/* Phòng ban liên kết từ Company */}
                  <FormControl fullWidth size="small" sx={textFieldStyles}>
                    <InputLabel>Phòng ban (Department)</InputLabel>
                    <Select
                      value={formDeptId}
                      label="Phòng ban (Department)"
                      onChange={(e) => setFormDeptId(e.target.value)}
                      sx={{ color: '#f8fafc' }}
                    >
                      {safeDepartments.map((dept) => (
                        <MenuItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  {/* Vai trò Frappe Role Profile */}
                  <FormControl fullWidth size="small" sx={textFieldStyles}>
                    <InputLabel>Vai trò (Role Profile)</InputLabel>
                    <Select
                      value={formRole}
                      label="Vai trò (Role Profile)"
                      onChange={(e) => setFormRole(e.target.value)}
                      sx={{ color: '#f8fafc' }}
                    >
                      <MenuItem value="Workspace Owner">Workspace Owner (Chủ sở hữu)</MenuItem>
                      <MenuItem value="System Manager">System Manager (Quản trị hệ thống)</MenuItem>
                      <MenuItem value="HR Manager">HR Manager (Quản lý nhân sự)</MenuItem>
                      <MenuItem value="HR User">HR User (Chuyên viên nhân sự)</MenuItem>
                      <MenuItem value="Projects Manager">Projects Manager (Quản lý dự án)</MenuItem>
                      <MenuItem value="Projects User">Projects User (Thành viên dự án)</MenuItem>
                      <MenuItem value="Department Head">Department Head (Trưởng phòng)</MenuItem>
                      <MenuItem value="Employee">Employee (Nhân viên)</MenuItem>
                      <MenuItem value="Member">Member (Thành viên)</MenuItem>
                      <MenuItem value="Guest">Guest (Khách)</MenuItem>
                    </Select>
                  </FormControl>

                  <FormControl fullWidth size="small" sx={textFieldStyles}>
                    <InputLabel>Loại tài khoản (User Type)</InputLabel>
                    <Select
                      value={formUserType}
                      label="Loại tài khoản (User Type)"
                      onChange={(e) => setFormUserType(e.target.value as 'System User' | 'Employee')}
                      sx={{ color: '#f8fafc' }}
                    >
                      <MenuItem value="System User">System User (Quản trị / Hệ thống)</MenuItem>
                      <MenuItem value="Employee">Employee (Nhân sự HRMS)</MenuItem>
                    </Select>
                  </FormControl>

                  <TextField
                    label="Chức danh (Designation)"
                    value={formDesignation}
                    onChange={(e) => setFormDesignation(e.target.value)}
                    size="small"
                    fullWidth
                    placeholder="VD: Backend Engineer, HR Lead..."
                    sx={textFieldStyles}
                  />

                  <FormControl fullWidth size="small" sx={textFieldStyles}>
                    <InputLabel>Báo cáo cho (Reports To)</InputLabel>
                    <Select
                      value={formReportsTo}
                      label="Báo cáo cho (Reports To)"
                      onChange={(e) => setFormReportsTo(e.target.value)}
                      sx={{ color: '#f8fafc' }}
                    >
                      <MenuItem value="">-- Không có --</MenuItem>
                      {userList
                        .filter((u) => u.id !== editUserId)
                        .map((u) => (
                          <MenuItem key={u.id} value={u.id}>
                            {u.name} (@{u.username})
                          </MenuItem>
                        ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth size="small" sx={textFieldStyles}>
                    <InputLabel>Trạng thái (Status)</InputLabel>
                    <Select
                      value={formStatus}
                      label="Trạng thái (Status)"
                      onChange={(e) => setFormStatus(e.target.value as 'active' | 'disabled')}
                      sx={{ color: '#f8fafc' }}
                    >
                      <MenuItem value="active">Active (Đang hoạt động)</MenuItem>
                      <MenuItem value="disabled">Disabled (Vô hiệu hóa)</MenuItem>
                    </Select>
                  </FormControl>
                </FormGrid>

              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2, borderTop: '1px solid rgba(255, 255, 255, 0.08)', pt: 1.5 }}>
                <Button onClick={() => setIsEditing(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
                  Hủy
                </Button>
                <Button
                  variant="contained"
                  onClick={handleSaveFormUser}
                  disabled={!formName.trim() || !formUsername.trim() || (!editUserId && !uidVerified)}
                  sx={{
                    background: '#9333ea',
                    textTransform: 'none',
                    fontWeight: 600,
                    '&:hover': { background: '#7e22ce' },
                  }}
                >
                  {editUserId ? 'Cập Nhật User' : 'Thêm User'}
                </Button>
              </DialogActions>
            </FormPopupDialog>

            {/* Danh sách người dùng */}
            <SectionCard>
              <CardTitle>
                <PeopleIcon fontSize="small" /> Danh sách người dùng ({filteredUsers.length})
              </CardTitle>

              {filteredUsers.length === 0 ? (
                <div style={{ fontSize: '13px', color: '#94a3b8', textAlign: 'center', padding: '16px 0' }}>
                  Không tìm thấy người dùng nào.
                </div>
              ) : (
                <UserListContainer>
                  {filteredUsers.map((user) => (
                    <UserItem key={user.id}>
                      <UserInfoLeft>
                        <AvatarBadge>{(user.name || 'U').charAt(0).toUpperCase()}</AvatarBadge>
                        <UserDetails>
                          <div className="name-row">
                            <span className="name">{user.name}</span>
                            {user.id === currentUserId && (
                              <Chip
                                label="Bạn"
                                size="small"
                                sx={{
                                  fontSize: '10px',
                                  height: '18px',
                                  backgroundColor: 'rgba(56, 189, 248, 0.2)',
                                  color: '#38bdf8',
                                }}
                              />
                            )}
                            <Chip
                              label={user.role || 'Member'}
                              size="small"
                              sx={{
                                fontSize: '10px',
                                height: '18px',
                                backgroundColor:
                                  user.role === 'Workspace Owner'
                                    ? 'rgba(245, 158, 11, 0.2)'
                                    : 'rgba(168, 85, 247, 0.2)',
                                color: user.role === 'Workspace Owner' ? '#fbbf24' : '#c084fc',
                              }}
                            />
                          </div>
                          <div className="username">
                            UID: <strong>{user.id}</strong> • @{user.username}
                            {user.phone ? ` • SĐT: ${user.phone}` : ''}
                            {user.designation ? ` • ${user.designation}` : ''}
                            {user.status === 'disabled' ? ' • [Đã khóa]' : ''}
                          </div>
                          <div className="meta">
                            <span>Công ty: {company?.name || 'N/A'}</span>
                            <span>• Phòng ban: {getDepartmentName(user.departmentId)}</span>
                            {user.reportsTo && <span>• Báo cáo: {getUserNameById(user.reportsTo)}</span>}
                          </div>
                        </UserDetails>
                      </UserInfoLeft>

                      <div style={{ display: 'flex', gap: 4 }}>
                        <Tooltip title="Chỉnh sửa User">
                          <IconButton
                            size="small"
                            onClick={() => handleStartEdit(user)}
                            sx={{ color: '#94a3b8', '&:hover': { color: '#c084fc' } }}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {user.id !== currentUserId && (
                          <Tooltip title="Xóa User">
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteUser(user.id)}
                              sx={{ color: '#94a3b8', '&:hover': { color: '#f43f5e' } }}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </div>
                    </UserItem>
                  ))}
                </UserListContainer>
              )}
            </SectionCard>
          </div>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, px: 3, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
        <Button onClick={onClose} sx={{ color: '#94a3b8', textTransform: 'none' }}>
          Đóng
        </Button>
        <Button
          variant="contained"
          onClick={handleSaveAll}
          disabled={saving}
          startIcon={<SaveIcon />}
          sx={{
            background: '#9333ea',
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '13px',
            '&:hover': { background: '#7e22ce' },
          }}
        >
          {saving ? 'Đang lưu...' : 'Lưu Thay Đổi'}
        </Button>
      </DialogActions>
    </StyledDialog>
  )
}
