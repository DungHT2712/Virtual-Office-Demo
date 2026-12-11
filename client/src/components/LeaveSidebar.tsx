import React, { useEffect, useState } from 'react'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'

import BeachAccessIcon from '@mui/icons-material/BeachAccess'
import CategoryIcon from '@mui/icons-material/Category'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import NoteAddIcon from '@mui/icons-material/NoteAdd'
import FactCheckIcon from '@mui/icons-material/FactCheck'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

import { useAppDispatch, useAppSelector } from '../hooks'
import { WorkspaceCompany, WorkspaceUser } from '../types/core'
import { openLeaveDialog, setLeaveData } from '../stores/LeaveStore'
import LeaveManagementDialog from './LeaveManagementDialog'
import {
  SidebarCard,
  ToggleOpenPill,
  PillIconCircle,
  HeaderRow,
  HeaderLeft,
  IconBadge,
  TitleText,
  HeaderRightGroup,
  ModuleList,
  ModuleItem,
  ModuleLeft,
  ModuleIconBox,
  ModuleTextBlock,
} from './shared/SidebarPrimitives'

interface Props {
  company: WorkspaceCompany
  users?: WorkspaceUser[]
}

export default function LeaveSidebar({ company, users = [] }: Props) {
  const dispatch = useAppDispatch()
  const designMode = useAppSelector((state) => state.workspace.designMode)
  const roomId = useAppSelector((state) => state.room.roomId)
  const leaveTypes = useAppSelector((state) => state.leave.leaveTypes)
  const leaveAllocations = useAppSelector((state) => state.leave.leaveAllocations)
  const leaveApplications = useAppSelector((state) => state.leave.leaveApplications)

  const [visible, setVisible] = useState(() => {
    const stored = localStorage.getItem('skyoffice_leave_sidebar_visible')
    return stored !== 'false'
  })

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('skyoffice_leave_sidebar_collapsed') === 'true'
  })

  useEffect(() => {
    if (!roomId) return
    const fetchLeaveData = async () => {
      try {
        const res = await fetch(`/api/workspaces/${roomId}/leave-data`)
        if (res.ok) {
          const data = await res.json()
          if (data.success) {
            dispatch(setLeaveData(data))
          }
        }
      } catch (err) {
        console.warn('Could not load leave data:', err)
      }
    }
    fetchLeaveData()
  }, [roomId, dispatch])

  const toggleVisible = (val: boolean) => {
    setVisible(val)
    localStorage.setItem('skyoffice_leave_sidebar_visible', String(val))
  }

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('skyoffice_leave_sidebar_collapsed', String(next))
  }

  if (designMode) return null

  const pendingCount = leaveApplications.filter((a) => a.status === 'Pending').length

  const modules = [
    {
      tab: 0,
      title: 'Thiết lập loại ngày nghỉ',
      sub: `${leaveTypes.length} loại ngày nghỉ`,
      color: '#fb923c',
      bg: 'rgba(251, 146, 60, 0.16)',
      icon: <CategoryIcon style={{ fontSize: 15 }} />,
    },
    {
      tab: 1,
      title: 'Thiết lập ngày nghỉ',
      sub: `${leaveAllocations.length} chính sách phép`,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.16)',
      icon: <EventAvailableIcon style={{ fontSize: 15 }} />,
    },
    {
      tab: 2,
      title: 'Đơn xin nghỉ phép',
      sub: `${leaveApplications.length} đơn xin nghỉ`,
      color: '#38bdf8',
      bg: 'rgba(56, 189, 248, 0.16)',
      icon: <NoteAddIcon style={{ fontSize: 15 }} />,
    },
    {
      tab: 3,
      title: 'Duyệt đơn xin nghỉ phép',
      sub: `${pendingCount} đơn chờ duyệt`,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.16)',
      icon: <FactCheckIcon style={{ fontSize: 15 }} />,
    },
  ]

  if (!visible) {
    return (
      <>
        <ToggleOpenPill
          onClick={() => toggleVisible(true)}
          title="Mở thanh Nghỉ phép"
          $accentBorder="rgba(251, 146, 60, 0.45)"
          $accentShadow="rgba(251, 146, 60, 0.25)"
          $accentChevron="#fb923c"
        >
          <PillIconCircle
            $bg="linear-gradient(135deg, rgba(251, 146, 60, 0.22), rgba(245, 158, 11, 0.22))"
            $borderColor="rgba(251, 146, 60, 0.35)"
            $color="#fb923c"
          >
            <BeachAccessIcon style={{ fontSize: 13 }} />
          </PillIconCircle>
          <span className="label">Nghỉ phép</span>
          <ChevronRightIcon className="chevron-icon" />
        </ToggleOpenPill>
        <LeaveManagementDialog company={company} users={users} />
      </>
    )
  }

  return (
    <>
      <SidebarCard $collapsed={collapsed}>
        <HeaderRow>
          <HeaderLeft>
            <IconBadge
              $bg="linear-gradient(135deg, rgba(251, 146, 60, 0.22), rgba(245, 158, 11, 0.22))"
              $borderColor="rgba(251, 146, 60, 0.35)"
              $color="#fb923c"
            >
              <BeachAccessIcon style={{ fontSize: 15 }} />
            </IconBadge>
            <TitleText>
              <span className="name">NGHỈ PHÉP</span>
              <Chip
                label={pendingCount}
                size="small"
                style={{
                  height: 17,
                  fontSize: 10,
                  backgroundColor: 'rgba(251, 146, 60, 0.2)',
                  color: '#fb923c',
                  fontWeight: 700,
                }}
              />
            </TitleText>
          </HeaderLeft>

          <HeaderRightGroup>
            <Tooltip title={collapsed ? 'Mở rộng' : 'Thu gọn'}>
              <IconButton size="small" onClick={toggleCollapsed} style={{ color: '#94a3b8', padding: 2 }}>
                {collapsed ? (
                  <KeyboardArrowDownIcon style={{ fontSize: 18 }} />
                ) : (
                  <KeyboardArrowUpIcon style={{ fontSize: 18 }} />
                )}
              </IconButton>
            </Tooltip>
            <Tooltip title="Ẩn thanh Nghỉ phép">
              <IconButton size="small" onClick={() => toggleVisible(false)} style={{ color: '#64748b', padding: 2 }}>
                <VisibilityOffIcon style={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
          </HeaderRightGroup>
        </HeaderRow>

        {!collapsed && (
          <ModuleList>
            {modules.map((m) => (
              <ModuleItem
                key={m.tab}
                $accentColor={m.color}
                onClick={() => dispatch(openLeaveDialog({ tab: m.tab }))}
              >
                <ModuleLeft>
                  <ModuleIconBox $bg={m.bg} $color={m.color}>
                    {m.icon}
                  </ModuleIconBox>
                  <ModuleTextBlock>
                    <span className="module-title">{m.title}</span>
                    <span className="module-sub">{m.sub}</span>
                  </ModuleTextBlock>
                </ModuleLeft>
                <ChevronRightIcon className="chevron" style={{ fontSize: 18 }} />
              </ModuleItem>
            ))}
          </ModuleList>
        )}
      </SidebarCard>

      <LeaveManagementDialog company={company} users={users} />
    </>
  )
}
