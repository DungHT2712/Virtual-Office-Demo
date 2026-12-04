import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'

import WorkHistoryIcon from '@mui/icons-material/WorkHistory'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import EventBusyIcon from '@mui/icons-material/EventBusy'
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

import { useAppDispatch, useAppSelector } from '../hooks'
import { WorkspaceUser } from '../types/core'
import { openShiftDialog, setShiftData } from '../stores/ShiftStore'
import ShiftManagementDialog from './ShiftManagementDialog'

const SidebarCard = styled.div<{ $collapsed: boolean }>`
  position: relative;
  width: 248px;
  background: rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.45);
  padding: ${(props) => (props.$collapsed ? '8px 12px' : '10px 12px')};
  color: #f8fafc;
  user-select: none;
  pointer-events: auto;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  flex-direction: column;
  gap: 8px;

  @media (max-width: 600px) {
    width: calc(100vw - 32px);
  }
`

const ToggleOpenPill = styled.div`
  position: relative;
  width: fit-content;
  display: flex;
  align-items: center;
  gap: 7px;
  background: rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  padding: 5px 12px 5px 6px;
  color: #f8fafc;
  cursor: pointer;
  user-select: none;
  pointer-events: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover {
    background: rgba(30, 41, 59, 0.95);
    border-color: rgba(52, 211, 153, 0.45);
    transform: translateX(3px);
    box-shadow: 0 6px 20px rgba(16, 185, 129, 0.25);

    .chevron-icon {
      transform: translateX(2px);
      color: #34d399;
    }
  }

  .label {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.5px;
    color: #f8fafc;
  }

  .chevron-icon {
    font-size: 16px;
    color: #94a3b8;
    transition: all 0.2s ease;
  }
`

const PillIconCircle = styled.div`
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(56, 189, 248, 0.2));
  border: 1px solid rgba(52, 211, 153, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #34d399;
  flex-shrink: 0;
`

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`

const IconBadge = styled.div`
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(56, 189, 248, 0.2));
  border: 1px solid rgba(52, 211, 153, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #34d399;
`

const TitleText = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;

  .name {
    font-size: 13px;
    font-weight: 700;
    color: #f8fafc;
    letter-spacing: 0.5px;
  }
`

const HeaderRightGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`

const ModuleList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 2px;
`

const ModuleItem = styled.div<{ $accentColor: string }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  background: rgba(30, 41, 59, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(30, 41, 59, 0.85);
    border-color: ${(props) => props.$accentColor};
    transform: translateX(2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);

    .chevron {
      color: ${(props) => props.$accentColor};
      transform: translateX(2px);
    }
  }

  .chevron {
    color: #64748b;
    transition: all 0.2s ease;
  }
`

const ModuleLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
`

const ModuleIconBox = styled.div<{ $bg: string; $color: string }>`
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: ${(props) => props.$bg};
  border: 1px solid ${(props) => props.$color}40;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${(props) => props.$color};
  flex-shrink: 0;
`

const ModuleTextBlock = styled.div`
  display: flex;
  flex-direction: column;
  overflow: hidden;
  line-height: 1.25;

  .module-title {
    font-size: 12.5px;
    font-weight: 600;
    color: #f8fafc;
  }

  .module-sub {
    font-size: 10.5px;
    color: #94a3b8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`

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
  ]

  if (!visible) {
    return (
      <>
        <ToggleOpenPill onClick={() => toggleVisible(true)} title="Mở thanh Ca làm">
          <PillIconCircle>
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
            <IconBadge>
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
