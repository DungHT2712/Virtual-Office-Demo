import React, { useEffect, useMemo, useState } from 'react'
import styled from 'styled-components'
import Button from '@mui/material/Button'
import Tooltip from '@mui/material/Tooltip'
import Chip from '@mui/material/Chip'
import Alert from '@mui/material/Alert'
import FingerprintIcon from '@mui/icons-material/Fingerprint'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import LogoutIcon from '@mui/icons-material/Logout'
import AccessTimeIcon from '@mui/icons-material/AccessTime'

import { useAppDispatch, useAppSelector } from '../hooks'
import { openShiftDialog, setShiftData } from '../stores/ShiftStore'
import { setErrorNotice, setSuccessNotice } from '../stores/WorkspaceStore'
import { WorkspaceUser } from '../types/core'
import {
  EvaluatedDayShift,
  doesAssignmentMatchUser,
  evaluateAssignmentForDate,
  formatMinutesToHHmm,
  toLocalDateString,
} from '../utils/shiftUtils'

const Container = styled.div`
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 1001;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  pointer-events: auto;
  user-select: none;

  @media (max-width: 600px) {
    top: 12px;
    right: 12px;
  }
`

const CheckInCard = styled.div<{ $checkedIn: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  background: rgba(15, 23, 42, 0.92);
  backdrop-filter: blur(16px);
  border: 1px solid
    ${(p) => (p.$checkedIn ? 'rgba(16, 185, 129, 0.5)' : 'rgba(56, 189, 248, 0.45)')};
  border-radius: 14px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
  color: #f8fafc;
`

const ShiftMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  .shift-title {
    font-size: 12px;
    font-weight: 700;
    color: #f8fafc;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .shift-window {
    font-size: 10.5px;
    color: #94a3b8;
    display: flex;
    align-items: center;
    gap: 4px;
  }
`

export default function AttendanceCheckInButton() {
  const dispatch = useAppDispatch()
  const roomId = useAppSelector((state) => state.room.roomId)
  const designMode = useAppSelector((state) => state.workspace.designMode)
  const currentUserId = useAppSelector((state) => state.user.userId)
  const currentUserName = useAppSelector((state) => state.user.playerName)

  const shiftTypes = useAppSelector((state) => state.shift.shiftTypes)
  const holidayTypes = useAppSelector((state) => state.shift.holidayTypes)
  const workShifts = useAppSelector((state) => state.shift.workShifts)
  const shiftAssignments = useAppSelector((state) => state.shift.shiftAssignments)
  const attendanceRecords = useAppSelector((state) => state.shift.attendanceRecords)

  const [workspaceUsers, setWorkspaceUsers] = useState<WorkspaceUser[]>([])
  const [now, setNow] = useState<Date>(() => new Date())
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  // Cập nhật thời gian thực mỗi 5 giây khi tab đang hiển thị để tự động hiện/ẩn nút chấm công đúng mốc giờ
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      setNow(new Date())
    }, 5000)
    return () => clearInterval(timer)
  }, [])

  // Tải danh sách user & dữ liệu ca làm từ server
  useEffect(() => {
    if (!roomId) return
    let mounted = true

    const loadInitial = async () => {
      try {
        const [shiftRes, coreRes] = await Promise.all([
          fetch(`/api/workspaces/${roomId}/shift-data`),
          fetch(`/api/workspaces/${roomId}/core`),
        ])
        if (shiftRes.ok && mounted) {
          const sData = await shiftRes.json()
          if (sData.success) dispatch(setShiftData(sData))
        }
        if (coreRes.ok && mounted) {
          const cData = await coreRes.json()
          if (cData.success && Array.isArray(cData.users)) {
            setWorkspaceUsers(cData.users)
          }
        }
      } catch (err) {
        console.warn('AttendanceCheckInButton load error:', err)
      }
    }

    loadInitial()
    return () => {
      mounted = false
    }
  }, [roomId, dispatch])

  const authUser = useMemo(() => {
    if (!roomId) return null
    try {
      const raw = sessionStorage.getItem(`ws_auth_${roomId}`)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }, [roomId])

  const todayStr = toLocalDateString(now)

  // Tìm các ca làm mà user được phân trong ngày hôm nay và đang trong khung giờ chấm công hợp lệ
  const activeShiftsToday = useMemo<EvaluatedDayShift[]>(() => {
    const matched: EvaluatedDayShift[] = []
    for (const assignment of shiftAssignments) {
      if (!doesAssignmentMatchUser(assignment, currentUserId, currentUserName, workspaceUsers, authUser)) {
        continue
      }
      const evaluated = evaluateAssignmentForDate(
        assignment,
        todayStr,
        now,
        shiftTypes,
        holidayTypes,
        workShifts
      )
      if (evaluated && evaluated.canCheckInNow) {
        matched.push(evaluated)
      }
    }
    return matched
  }, [
    shiftAssignments,
    currentUserId,
    currentUserName,
    workspaceUsers,
    authUser,
    todayStr,
    now,
    shiftTypes,
    holidayTypes,
    workShifts,
  ])

  if (designMode || activeShiftsToday.length === 0) {
    return null
  }

  const matchedWorkspaceUser = useMemo(() => {
    const names = new Set<string>()
    if (currentUserName) names.add(currentUserName.trim().toLowerCase())
    if (authUser?.name) names.add(authUser.name.trim().toLowerCase())
    if (authUser?.username) names.add(authUser.username.trim().toLowerCase())
    return workspaceUsers.find(
      (u) =>
        u.id === (authUser?.id || currentUserId) ||
        (u.name && names.has(u.name.trim().toLowerCase())) ||
        (u.username && names.has(u.username.trim().toLowerCase()))
    )
  }, [workspaceUsers, authUser, currentUserId, currentUserName])

  const effectiveUserId = matchedWorkspaceUser?.id || authUser?.id || currentUserId
  const effectiveUserName = matchedWorkspaceUser?.name || authUser?.name || currentUserName || 'Nhân viên'

  const handleCheckIn = async (ev: EvaluatedDayShift) => {
    if (!roomId || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/workspaces/${roomId}/attendance/check-in`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: effectiveUserId,
          userName: effectiveUserName,
          assignmentId: ev.assignment.id,
          workShiftId: ev.workShift?.id,
          shiftTypeId: ev.shiftType?.id,
          shiftName: ev.shiftName,
          isFlexible: ev.isFlexible,
          date: todayStr,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        const msg = data.message || 'Không thể chấm công'
        setToast({ type: 'error', text: msg })
        dispatch(setErrorNotice(msg))
      } else {
        dispatch(setShiftData(data))
        const msg = `Chấm công thành công lúc ${data.record?.checkInTime || ''} (${ev.shiftName})`
        setToast({ type: 'success', text: msg })
        dispatch(setSuccessNotice(msg))
      }
    } catch {
      setToast({ type: 'error', text: 'Lỗi kết nối khi chấm công' })
      dispatch(setErrorNotice('Lỗi kết nối khi chấm công'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleCheckOut = async (recordId: string) => {
    if (!roomId || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/workspaces/${roomId}/attendance/check-out`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recordId }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        const msg = data.message || 'Không thể chấm công ra'
        setToast({ type: 'error', text: msg })
        dispatch(setErrorNotice(msg))
      } else {
        dispatch(setShiftData(data))
        const msg = `Đã chấm công ra lúc ${data.record?.checkOutTime || ''}`
        setToast({ type: 'success', text: msg })
        dispatch(setSuccessNotice(msg))
      }
    } catch {
      setToast({ type: 'error', text: 'Lỗi kết nối khi chấm công ra' })
      dispatch(setErrorNotice('Lỗi kết nối khi chấm công ra'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Container>
      {activeShiftsToday.map((ev) => {
        const record = attendanceRecords.find(
          (r) =>
            r.date === todayStr &&
            r.assignmentId === ev.assignment.id &&
            (r.userId === effectiveUserId ||
              r.userId === currentUserId ||
              r.userName.toLowerCase() === effectiveUserName.toLowerCase())
        )

        const windowLabel = ev.isFlexible
          ? 'Chấm công tự do (Cả ngày)'
          : `Ca ${ev.startTime} - ${ev.endTime} • Chấm công ${formatMinutesToHHmm(
              ev.checkInWindowStartMinutes ?? 0
            )} - 23:59`

        return (
          <CheckInCard key={ev.assignment.id} $checkedIn={Boolean(record)}>
            <ShiftMeta>
              <div className="shift-title">
                <span>{ev.shiftName}</span>
                {ev.isFlexible && (
                  <Chip
                    size="small"
                    label="Tự do"
                    sx={{
                      height: 16,
                      fontSize: 9.5,
                      bgcolor: 'rgba(168, 85, 247, 0.22)',
                      color: '#d8b4fe',
                      fontWeight: 700,
                    }}
                  />
                )}
              </div>
              <div className="shift-window">
                <AccessTimeIcon sx={{ fontSize: 12, color: '#38bdf8' }} />
                <span>{windowLabel}</span>
              </div>
            </ShiftMeta>

            {!record ? (
              <Tooltip title="Bấm để ghi nhận chấm công vào ca làm hôm nay">
                <Button
                  variant="contained"
                  size="small"
                  disabled={submitting}
                  startIcon={<FingerprintIcon />}
                  onClick={() => handleCheckIn(ev)}
                  sx={{
                    background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: 12,
                    borderRadius: '10px',
                    textTransform: 'none',
                    boxShadow: '0 4px 14px rgba(14, 165, 233, 0.35)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #0284c7, #059669)',
                    },
                  }}
                >
                  Chấm công
                </Button>
              </Tooltip>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Tooltip title="Mở Bảng phân ca">
                  <Chip
                    icon={<CheckCircleIcon sx={{ fontSize: 15, color: '#34d399 !important' }} />}
                    label={
                      record.checkOutTime
                        ? `Vào ${record.checkInTime.slice(0, 5)} • Ra ${record.checkOutTime.slice(0, 5)}`
                        : `Đã chấm công ${record.checkInTime.slice(0, 5)}`
                    }
                    onClick={() => dispatch(openShiftDialog({ tab: 4 }))}
                    sx={{
                      bgcolor: 'rgba(16, 185, 129, 0.18)',
                      color: '#6ee7b7',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                      fontWeight: 700,
                      fontSize: 11.5,
                      cursor: 'pointer',
                    }}
                  />
                </Tooltip>
                {!record.checkOutTime && (
                  <Tooltip title="Chấm công ra">
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={submitting}
                      onClick={() => handleCheckOut(record.id)}
                      sx={{
                        minWidth: 'unset',
                        px: 1,
                        py: 0.4,
                        fontSize: 11,
                        borderColor: 'rgba(245, 158, 11, 0.5)',
                        color: '#fbbf24',
                        textTransform: 'none',
                        borderRadius: '8px',
                        '&:hover': {
                          borderColor: '#f59e0b',
                          bgcolor: 'rgba(245, 158, 11, 0.14)',
                        },
                      }}
                      startIcon={<LogoutIcon sx={{ fontSize: 13 }} />}
                    >
                      Ra ca
                    </Button>
                  </Tooltip>
                )}
              </div>
            )}
          </CheckInCard>
        )
      })}
      {toast && (
        <Alert
          severity={toast.type}
          onClose={() => setToast(null)}
          sx={{
            py: 0.25,
            fontSize: 11.5,
            bgcolor: 'rgba(15, 23, 42, 0.94)',
            color: toast.type === 'error' ? '#fecaca' : '#a7f3d0',
            border: `1px solid ${
              toast.type === 'error' ? 'rgba(239,68,68,0.45)' : 'rgba(16,185,129,0.45)'
            }`,
            borderRadius: '10px',
          }}
        >
          {toast.text}
        </Alert>
      )}
    </Container>
  )
}
