import React, { useState, useEffect } from 'react'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'

import ApartmentIcon from '@mui/icons-material/Apartment'
import PeopleIcon from '@mui/icons-material/People'
import HubIcon from '@mui/icons-material/Hub'
import WorkspacesIcon from '@mui/icons-material/Workspaces'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

import { useAppSelector } from '../hooks'
import {
  WorkspaceCompany,
  WorkspaceUser,
  DEFAULT_COMPANY,
  CompanyWorkspaceConfig,
  DEFAULT_WORKSPACE_CONFIG,
} from '../types/core'
import CompanyConfigDialog from './CompanyConfigDialog'
import UserConfigDialog from './UserConfigDialog'
import WorkspaceConfigDialog from './WorkspaceConfigDialog'
import {
  SidebarCard as SidebarContainer,
  ToggleOpenPill,
  HeaderRightGroup,
  HeaderRow,
  HeaderLeft,
  IconBadge as CoreIconBadge,
  TitleText,
  ModuleList,
  ModuleItem,
  ModuleLeft,
  ModuleIconBox,
  ModuleTextBlock,
  FooterNote,
} from './shared/SidebarPrimitives'

interface Props {
  onCompanyChange?: (company: WorkspaceCompany) => void
  onUsersChange?: (users: WorkspaceUser[]) => void
}

export default function CoreSidebar({ onCompanyChange, onUsersChange }: Props) {
  const designMode = useAppSelector((state) => state.workspace.designMode)
  const roomId = useAppSelector((state) => state.room.roomId)
  const roomName = useAppSelector((state) => state.room.roomName)
  const currentUserId = useAppSelector((state) => state.user.userId)
  const currentUserName = useAppSelector((state) => state.user.playerName)

  const [visible, setVisible] = useState(() => {
    const stored = localStorage.getItem('skyoffice_core_sidebar_visible')
    return stored !== 'false'
  })

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('skyoffice_core_sidebar_collapsed') === 'true'
  })

  // State cho Company và User
  const [company, setCompany] = useState<WorkspaceCompany>(() => {
    try {
      const stored = localStorage.getItem(`skyoffice_core_company_${roomId}`)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.error(e)
    }
    return {
      ...DEFAULT_COMPANY,
      name: roomName || DEFAULT_COMPANY.name,
    }
  })

  const [users, setUsers] = useState<WorkspaceUser[]>(() => {
    try {
      const stored = localStorage.getItem(`skyoffice_core_users_${roomId}`)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.error(e)
    }
    return [
      {
        id: currentUserId,
        name: currentUserName,
        username: currentUserName.toLowerCase().replace(/\s+/g, ''),
        password: '',
        role: 'Workspace Owner',
        departmentId: 'dept_bod',
        status: 'active',
      },
    ]
  })

  // Dialog visibility
  const [openCompanyDialog, setOpenCompanyDialog] = useState(false)
  const [openUserDialog, setOpenUserDialog] = useState(false)
  const [openWorkspaceDialog, setOpenWorkspaceDialog] = useState(false)
  const [isParent, setIsParent] = useState<boolean>(true)

  // State cấu hình Workspace
  const [workspaceConfig, setWorkspaceConfig] = useState<CompanyWorkspaceConfig>(() => {
    try {
      const stored = localStorage.getItem(`skyoffice_core_workspace_config_${roomId}`)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.error(e)
    }
    return {
      ...DEFAULT_WORKSPACE_CONFIG,
      companyName: roomName || DEFAULT_WORKSPACE_CONFIG.companyName,
    }
  })

  // Fetch từ server khi roomId thay đổi
  useEffect(() => {
    if (onCompanyChange) onCompanyChange(company)
  }, [company, onCompanyChange])

  useEffect(() => {
    if (onUsersChange) onUsersChange(users)
  }, [users, onUsersChange])

  useEffect(() => {
    if (!roomId) return

    let isMounted = true
    const fetchCoreData = async () => {
      try {
        const res = await fetch(`/api/workspaces/${roomId}/core`)
        if (res.ok) {
          const data = await res.json()
          if (data.success && isMounted) {
            if (data.company) {
              setCompany(data.company)
              localStorage.setItem(`skyoffice_core_company_${roomId}`, JSON.stringify(data.company))
            }
            if (data.users && data.users.length > 0) {
              setUsers(data.users)
              localStorage.setItem(`skyoffice_core_users_${roomId}`, JSON.stringify(data.users))
            }
          }
        }

        // Fetch workspace settings
        const wsRes = await fetch(`/api/workspaces/${roomId}`)
        if (wsRes.ok) {
          const wsData = await wsRes.json()
          if (wsData.success && wsData.workspace && isMounted) {
            const ws = wsData.workspace
            if (ws.isParent !== undefined) {
              setIsParent(ws.isParent !== false)
            }
            const cfg: CompanyWorkspaceConfig = {
              companyName: ws.companyName || company.name || 'Virtual Office Co.',
              departmentId: ws.departmentId || 'dept_tech',
              departmentName: ws.departmentName || 'Kỹ Thuật & Công Nghệ',
              requireLogin: !!ws.requireLogin,
            }
            setWorkspaceConfig(cfg)
            localStorage.setItem(`skyoffice_core_workspace_config_${roomId}`, JSON.stringify(cfg))
          }
        }
      } catch (err) {
        // Fallback to localStorage already initialized
        console.warn('Could not load core data from API, using cached state', err)
      }
    }

    fetchCoreData()
    window.addEventListener('skyoffice_core_refresh', fetchCoreData)
    return () => {
      isMounted = false
      window.removeEventListener('skyoffice_core_refresh', fetchCoreData)
    }
  }, [roomId, currentUserId, currentUserName])

  const toggleCollapse = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('skyoffice_core_sidebar_collapsed', String(next))
  }

  const handleToggleVisible = (nextVal: boolean) => {
    setVisible(nextVal)
    localStorage.setItem('skyoffice_core_sidebar_visible', String(nextVal))
  }

  if (designMode) return null

  return (
    <>
      {!visible ? (
        <Tooltip title="Mở thanh Core (Company, User...)">
          <ToggleOpenPill onClick={() => handleToggleVisible(true)}>
            <CoreIconBadge style={{ width: 22, height: 22, borderRadius: 6 }}>
              <HubIcon sx={{ fontSize: 13 }} />
            </CoreIconBadge>
            <span className="label">Core</span>
            <ChevronRightIcon className="chevron-icon" />
          </ToggleOpenPill>
        </Tooltip>
      ) : (
        <SidebarContainer $collapsed={collapsed}>
          {/* Header bar */}
          <HeaderRow>
            <HeaderLeft>
              <CoreIconBadge>
                <HubIcon sx={{ fontSize: 16 }} />
              </CoreIconBadge>
              <TitleText>
                <span className="name">Core</span>
                <Chip
                  label="Frappe"
                  size="small"
                  sx={{
                    height: '16px',
                    fontSize: '9px',
                    fontWeight: 700,
                    backgroundColor: 'rgba(56, 189, 248, 0.15)',
                    color: '#38bdf8',
                    borderRadius: '4px',
                  }}
                />
              </TitleText>
            </HeaderLeft>

            <HeaderRightGroup>
              <Tooltip title={collapsed ? 'Mở rộng module' : 'Thu gọn module'}>
                <IconButton
                  size="small"
                  onClick={toggleCollapse}
                  sx={{
                    color: '#94a3b8',
                    padding: '3px',
                    '&:hover': { color: '#f8fafc', background: 'rgba(255, 255, 255, 0.08)' },
                  }}
                >
                  {collapsed ? (
                    <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />
                  ) : (
                    <KeyboardArrowUpIcon sx={{ fontSize: 18 }} />
                  )}
                </IconButton>
              </Tooltip>

              <Tooltip title="Ẩn thanh Core">
                <IconButton
                  size="small"
                  onClick={() => handleToggleVisible(false)}
                  sx={{
                    color: '#94a3b8',
                    padding: '3px',
                    '&:hover': { color: '#f43f5e', background: 'rgba(244, 63, 94, 0.15)' },
                  }}
                >
                  <VisibilityOffIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </HeaderRightGroup>
          </HeaderRow>

          {/* Nội dung danh sách module khi không thu gọn */}
          {!collapsed && (
            <>
              <ModuleList>
                {/* 1. Module Company */}
                <ModuleItem
                  $accentColor="#38bdf8"
                  onClick={() => setOpenCompanyDialog(true)}
                >
                  <ModuleLeft>
                    <ModuleIconBox $color="#38bdf8" $bg="rgba(56, 189, 248, 0.15)">
                      <ApartmentIcon sx={{ fontSize: 18 }} />
                    </ModuleIconBox>
                    <ModuleTextBlock>
                      <span className="module-title">Company</span>
                      <span className="module-sub">
                        {(company?.departments || []).length} phòng ban • {company?.name || 'Company'}
                      </span>
                    </ModuleTextBlock>
                  </ModuleLeft>
                  <ChevronRightIcon className="chevron" sx={{ fontSize: 18 }} />
                </ModuleItem>

                {/* 2. Module User */}
                <ModuleItem
                  $accentColor="#c084fc"
                  onClick={() => setOpenUserDialog(true)}
                >
                  <ModuleLeft>
                    <ModuleIconBox $color="#c084fc" $bg="rgba(168, 85, 247, 0.15)">
                      <PeopleIcon sx={{ fontSize: 18 }} />
                    </ModuleIconBox>
                    <ModuleTextBlock>
                      <span className="module-title">User</span>
                      <span className="module-sub">
                        {users.length} tài khoản • Mật khẩu & Quyền
                      </span>
                    </ModuleTextBlock>
                  </ModuleLeft>
                  <ChevronRightIcon className="chevron" sx={{ fontSize: 18 }} />
                </ModuleItem>

                {/* 3. Module Workspace */}
                <ModuleItem
                  $accentColor="#10b981"
                  onClick={() => setOpenWorkspaceDialog(true)}
                >
                  <ModuleLeft>
                    <ModuleIconBox $color="#10b981" $bg="rgba(16, 185, 129, 0.15)">
                      <WorkspacesIcon sx={{ fontSize: 18 }} />
                    </ModuleIconBox>
                    <ModuleTextBlock>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="module-title">Workspace</span>
                        <Chip
                          label={isParent ? 'Cha' : 'Con'}
                          size="small"
                          sx={{
                            height: '14px',
                            fontSize: '9px',
                            fontWeight: 700,
                            backgroundColor: isParent ? 'rgba(34, 197, 94, 0.2)' : 'rgba(236, 72, 153, 0.2)',
                            color: isParent ? '#4ade80' : '#f472b6',
                            borderRadius: '3px',
                          }}
                        />
                      </div>
                      <span className="module-sub">
                        {workspaceConfig.departmentName
                          ? `${workspaceConfig.companyName} • ${workspaceConfig.departmentName}`
                          : workspaceConfig.companyName}
                        {' • '}
                        {workspaceConfig.requireLogin ? 'Cần đăng nhập' : 'Tự do'}
                      </span>
                    </ModuleTextBlock>
                  </ModuleLeft>
                  <ChevronRightIcon className="chevron" sx={{ fontSize: 18 }} />
                </ModuleItem>
              </ModuleList>

              <FooterNote>
                <span>Chuẩn Frappe ERP</span>
                <span>+ Thêm module sau này</span>
              </FooterNote>
            </>
          )}
        </SidebarContainer>
      )}

      {/* Dialog Thiết lập Company */}
      <CompanyConfigDialog
        open={openCompanyDialog}
        onClose={() => setOpenCompanyDialog(false)}
        roomId={roomId}
        roomName={roomName}
        company={company}
        isParent={isParent}
        users={users}
        onSave={(updatedCompany) => setCompany(updatedCompany)}
      />

      {/* Dialog Thiết lập User */}
      <UserConfigDialog
        open={openUserDialog}
        onClose={() => setOpenUserDialog(false)}
        roomId={roomId}
        company={company}
        users={users}
        currentUserId={currentUserId}
        currentUserName={currentUserName}
        onSave={(updatedUsers) => setUsers(updatedUsers)}
      />

      {/* Dialog Thiết lập Workspace */}
      <WorkspaceConfigDialog
        open={openWorkspaceDialog}
        onClose={() => setOpenWorkspaceDialog(false)}
        roomId={roomId}
        company={company}
        users={users}
        isParent={isParent}
        onWorkspaceConfigChange={(cfg) => setWorkspaceConfig(cfg)}
      />
    </>
  )
}
