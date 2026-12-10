import React, { useEffect, useState } from 'react'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'

import WorkHistoryIcon from '@mui/icons-material/WorkHistory'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import EventBusyIcon from '@mui/icons-material/EventBusy'
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import FactCheckIcon from '@mui/icons-material/FactCheck'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

import { useAppDispatch, useAppSelector } from '../hooks'
import { WorkspaceUser } from '../types/core'
import { openShiftDialog, setShiftData } from '../stores/ShiftStore'
import ShiftManagementDialog from './ShiftManagementDialog'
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
  users?: WorkspaceUser[]
}

export default function ShiftSidebar({ users = [] }: Props) {
  const dispatch = useAppDispatch()
  const designMode = useAppSelector((state) => state.workspace.designMode)
  const roomId = useAppSelector((state) => state.room.roomId)
  const shiftTypes = useAppSelector((state) => state.shift.shiftTypes)
  const holidayTypes = useAppSelector((state) => state.shift.holidayTypes)
  const workShifts = useAppSelector((state) => state.shift.workShifts)
  const shiftAssignments = useAppSelector((state) => state.shift.shiftAssignments)
  const attendanceRecords = useAppSelector((state) => state.shift.attendanceRecords)

  const [visible, setVisible] = useState(() => {
    const stored = localStorage.getItem('skyoffice_shift_sidebar_visible')
    return stored !== 'false'
  })

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('skyoffice_shift_sidebar_collapsed') === 'true'
  })

  useEffect(() => {
    if (!roomId) return
    const fetchShiftData = async () => {
      try {
        const res = await fetch(`/api/workspaces/${roomId}/shift-data`)
        if (res.ok) {
          const data = await res.json()
          if (data.success) {
            dispatch(setShiftData(data))
          }
        }
      } catch (err) {
        console.warn('Could not load shift data:', err)
      }
    }
    fetchShiftData()
  }, [roomId, dispatch])

  const toggleVisible = (val: boolean) => {
    setVisible(val)
    localStorage.setItem('skyoffice_shift_sidebar_visible', String(val))
  }

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('skyoffice_shift_sidebar_collapsed', String(next))
  }

  if (designMode) return null

  const modules = [
    {
      tab: 0,
      title: 'Loại ca làm',
      sub: `${shiftTypes.length} loại ca`,
      color: '#38bdf8',
      bg: 'rgba(56, 189, 248, 0.16)',
      icon: <AccessTimeIcon style={{ fontSize: 15 }} />,
    },
    {
      tab: 1,
      title: 'Loại ngày nghỉ',
      sub: `${holidayTypes.length} bộ ngày nghỉ`,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.16)',
      icon: <EventBusyIcon style={{ fontSize: 15 }} />,
    },
    {
      tab: 2,
      title: 'Ca làm',
      sub: `${workShifts.length} ca làm việc`,
      color: '#34d399',
      bg: 'rgba(16, 185, 129, 0.16)',
      icon: <WorkHistoryIcon style={{ fontSize: 15 }} />,
    },
    {
      tab: 3,
      title: 'Phân ca làm',
      sub: `${shiftAssignments.length} lượt phân ca`,
      color: '#a855f7',
      bg: 'rgba(168, 85, 247, 0.16)',
      icon: <AssignmentIndIcon style={{ fontSize: 15 }} />,
    },
    {
      tab: 4,
      title: 'Bảng phân ca',
      sub: 'Xem theo Ngày / Tuần / Tháng',
      color: '#ec4899',
      bg: 'rgba(236, 72, 153, 0.16)',
      icon: <CalendarMonthIcon style={{ fontSize: 15 }} />,
    },
    {
      tab: 5,
      title: 'Chấm công',
      sub: `${(attendanceRecords || []).length} lượt chấm công`,
      color: '#14b8a6',
      bg: 'rgba(20, 184, 166, 0.16)',
      icon: <FactCheckIcon style={{ fontSize: 15 }} />,
    },
  ]

  if (!visible) {
    return (
      <>
        <ToggleOpenPill
          onClick={() => toggleVisible(true)}
          title="Mở thanh Ca làm"
          $accentBorder="rgba(16, 185, 129, 0.45)"
          $accentShadow="rgba(16, 185, 129, 0.25)"
          $accentChevron="#34d399"
        >
          <PillIconCircle
            $bg="linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(5, 150, 105, 0.22))"
            $borderColor="rgba(16, 185, 129, 0.35)"
            $color="#34d399"
          >
            <WorkHistoryIcon style={{ fontSize: 13 }} />
          </PillIconCircle>
          <span className="label">Ca làm</span>
          <ChevronRightIcon className="chevron-icon" />
        </ToggleOpenPill>
        <ShiftManagementDialog users={users} />
      </>
    )
  }

  return (
    <>
      <SidebarCard $collapsed={collapsed}>
        <HeaderRow>
          <HeaderLeft>
            <IconBadge
              $bg="linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(5, 150, 105, 0.22))"
              $borderColor="rgba(16, 185, 129, 0.35)"
              $color="#34d399"
            >
              <WorkHistoryIcon style={{ fontSize: 15 }} />
            </IconBadge>
            <TitleText>
              <span className="name">CA LÀM</span>
              <Chip
                label={shiftAssignments.length}
                size="small"
                style={{
                  height: 17,
                  fontSize: 10,
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  color: '#34d399',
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
            <Tooltip title="Ẩn thanh Ca làm">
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
                onClick={() => dispatch(openShiftDialog({ tab: m.tab }))}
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

      <ShiftManagementDialog users={users} />
    </>
  )
}
