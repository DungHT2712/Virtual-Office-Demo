import React, { useState, useEffect } from 'react'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'

import WidgetsIcon from '@mui/icons-material/Widgets'
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import LockIcon from '@mui/icons-material/Lock'

import { useAppDispatch, useAppSelector } from '../hooks'
import { WorkspaceUser } from '../types/core'
import { openMeetingDialog, setMeetingData } from '../stores/MeetingStore'
import MeetingRoomDialog from './MeetingRoomDialog'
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
  FooterNote,
} from './shared/SidebarPrimitives'

interface Props {
  users?: WorkspaceUser[]
}

export default function UtilitySidebar({ users = [] }: Props) {
  const dispatch = useAppDispatch()
  const designMode = useAppSelector((state) => state.workspace.designMode)
  const roomId = useAppSelector((state) => state.room.roomId)
  const meetingRoomsConfig = useAppSelector((state) => state.meeting.meetingRooms)
  const meetingBookings = useAppSelector((state) => state.meeting.meetingBookings)
  const roomsInOffice = useAppSelector((state) => state.workspace.rooms)

  const [visible, setVisible] = useState(() => {
    const stored = localStorage.getItem('skyoffice_utility_sidebar_visible')
    return stored !== 'false'
  })

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('skyoffice_utility_sidebar_collapsed') === 'true'
  })

  // Đếm số lượng phòng họp trên bản đồ
  const totalMeetingRooms = Object.values(roomsInOffice || {}).filter(
    (r) => r.roomType === 'meeting' || r.name.toLowerCase().includes('họp')
  ).length

  // Đếm số lượng cuộc họp đang diễn ra
  const now = Date.now()
  const activeMeetingsCount = meetingBookings.filter(
    (b) => now >= b.startTimestamp && now <= b.endTimestamp
  ).length

  // Tải dữ liệu ban đầu từ API
  useEffect(() => {
    if (!roomId) return

    const fetchMeetingData = async () => {
      try {
        const res = await fetch(`/api/workspaces/${roomId}/meeting-data`)
        if (res.ok) {
          const data = await res.json()
          if (data.success) {
            dispatch(
              setMeetingData({
                meetingRooms: data.meetingRooms || [],
                meetingBookings: data.meetingBookings || [],
              })
            )
          }
        }
      } catch (err) {
        console.warn('Could not load meeting data:', err)
      }
    }

    fetchMeetingData()
    // Cập nhật chính qua WebSocket MEETING_DATA_UPDATED; fallback nhẹ 60s khi tab đang mở
    const interval = setInterval(() => {
      if (!document.hidden) fetchMeetingData()
    }, 60000)
    return () => clearInterval(interval)
  }, [roomId, dispatch])

  const toggleVisible = (val: boolean) => {
    setVisible(val)
    localStorage.setItem('skyoffice_utility_sidebar_visible', String(val))
  }

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('skyoffice_utility_sidebar_collapsed', String(next))
  }

  if (designMode) return null

  // Khi đang bị ẩn, hiện Pill thu nhỏ
  if (!visible) {
    return (
      <>
        <ToggleOpenPill onClick={() => toggleVisible(true)} title="Mở thanh Tiện ích">
          <PillIconCircle>
            <WidgetsIcon style={{ fontSize: 13 }} />
          </PillIconCircle>
          <span className="label">Tiện ích</span>
          {activeMeetingsCount > 0 && (
            <Chip
              label={activeMeetingsCount}
              size="small"
              style={{
                height: 16,
                fontSize: 10,
                backgroundColor: '#ef4444',
                color: '#fff',
                fontWeight: 700,
                padding: '0 4px',
              }}
            />
          )}
          <ChevronRightIcon className="chevron-icon" />
        </ToggleOpenPill>
        <MeetingRoomDialog users={users} />
      </>
    )
  }

  return (
    <>
      <SidebarCard $collapsed={collapsed}>
        {/* Header */}
        <HeaderRow>
          <HeaderLeft>
            <IconBadge>
              <WidgetsIcon style={{ fontSize: 15 }} />
            </IconBadge>
            <TitleText>
              <span className="name">TIỆN ÍCH</span>
              {activeMeetingsCount > 0 && (
                <Chip
                  label={`${activeMeetingsCount} đang họp`}
                  size="small"
                  style={{
                    height: 18,
                    fontSize: 10,
                    backgroundColor: 'rgba(239, 68, 68, 0.2)',
                    color: '#ef4444',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    fontWeight: 700,
                  }}
                />
              )}
            </TitleText>
          </HeaderLeft>

          <HeaderRightGroup>
            <Tooltip title={collapsed ? 'Mở rộng' : 'Thu gọn'}>
              <IconButton
                size="small"
                onClick={toggleCollapsed}
                style={{ color: '#94a3b8', padding: 2 }}
              >
                {collapsed ? (
                  <KeyboardArrowDownIcon style={{ fontSize: 18 }} />
                ) : (
                  <KeyboardArrowUpIcon style={{ fontSize: 18 }} />
                )}
              </IconButton>
            </Tooltip>
            <Tooltip title="Ẩn tiện ích">
              <IconButton
                size="small"
                onClick={() => toggleVisible(false)}
                style={{ color: '#64748b', padding: 2 }}
              >
                <VisibilityOffIcon style={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
          </HeaderRightGroup>
        </HeaderRow>

        {/* Danh sách các tính năng tiện ích */}
        {!collapsed && (
          <>
            <ModuleList>
              {/* Tính năng 1: Phòng họp */}
              <ModuleItem
                $accentColor="#38bdf8"
                onClick={() => dispatch(openMeetingDialog({ tab: 0 }))}
              >
                <ModuleLeft>
                  <ModuleIconBox
                    $bg="linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(14, 165, 233, 0.2))"
                    $color="#38bdf8"
                  >
                    <MeetingRoomIcon style={{ fontSize: 16 }} />
                  </ModuleIconBox>
                  <ModuleTextBlock>
                    <span className="module-title">Phòng Họp</span>
                    <span className="module-sub">
                      {totalMeetingRooms} phòng • {meetingBookings.length} lịch đặt
                    </span>
                  </ModuleTextBlock>
                </ModuleLeft>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {activeMeetingsCount > 0 && (
                    <LockIcon style={{ fontSize: 14, color: '#ef4444' }} />
                  )}
                  <ChevronRightIcon className="chevron" style={{ fontSize: 18 }} />
                </div>
              </ModuleItem>
            </ModuleList>

            <FooterNote>
              <span>Tiện ích văn phòng ảo SkyOffice</span>
              <span style={{ color: '#38bdf8', cursor: 'pointer' }} onClick={() => dispatch(openMeetingDialog({ tab: 1 }))}>
                + Đặt phòng
              </span>
            </FooterNote>
          </>
        )}
      </SidebarCard>

      {/* Modal Quản lý & Đặt phòng họp */}
      <MeetingRoomDialog users={users} />
    </>
  )
}
