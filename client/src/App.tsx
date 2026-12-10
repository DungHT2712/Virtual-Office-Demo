import React, { useEffect } from 'react'
import styled from 'styled-components'

import { useAppSelector, useAppDispatch } from './hooks'
import { updateBackgroundModeRealtime } from './stores/UserStore'

import RoomSelectionDialog from './components/RoomSelectionDialog'
import LoginDialog from './components/LoginDialog'
import ComputerDialog from './components/ComputerDialog'
import WhiteboardDialog from './components/WhiteboardDialog'
import Chat from './components/Chat'
import HelperButtonGroup from './components/HelperButtonGroup'
import WorkspaceUserInfo from './components/WorkspaceUserInfo'
import LeftSidebar from './components/LeftSidebar'
import MobileVirtualJoystick from './components/MobileVirtualJoystick'
import DesignWorkspaceDialog from './components/DesignWorkspaceDialog'
import AttendanceCheckInButton from './components/AttendanceCheckInButton'
import ErrorBoundary from './components/shared/ErrorBoundary'

const Backdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  height: 100vh;
  width: 100vw;
  pointer-events: none;
  z-index: 10000;

  & > * {
    pointer-events: auto;
  }

  & > #left-sidebar-container,
  & > [data-pointer-events='none'] {
    pointer-events: none !important;
  }
`

function App() {
  const dispatch = useAppDispatch()
  const loggedIn = useAppSelector((state) => state.user.loggedIn)
  const computerDialogOpen = useAppSelector((state) => state.computer.computerDialogOpen)
  const whiteboardDialogOpen = useAppSelector((state) => state.whiteboard.whiteboardDialogOpen)
  const videoConnected = useAppSelector((state) => state.user.videoConnected)
  const roomJoined = useAppSelector((state) => state.room.roomJoined)

  useEffect(() => {
    // Tự động cập nhật chế độ sáng/tối theo thời gian thực (6h00 - 17h30 sáng, còn lại là đêm)
    dispatch(updateBackgroundModeRealtime())
    const interval = setInterval(() => {
      dispatch(updateBackgroundModeRealtime())
    }, 15000)
    return () => clearInterval(interval)
  }, [dispatch])

  let ui: JSX.Element
  if (loggedIn) {
    if (computerDialogOpen) {
      /* Render ComputerDialog if user is using a computer. */
      ui = <ComputerDialog />
    } else if (whiteboardDialogOpen) {
      /* Render WhiteboardDialog if user is using a whiteboard. */
      ui = <WhiteboardDialog />
    } else {
      ui = (
        /* Render Chat and MobileVirtualJoystick if no dialogs are opened. */
        <>
          <Chat />
          <MobileVirtualJoystick />
        </>
      )
    }
  } else if (roomJoined) {
    /* Render LoginDialog if not logged in but selected a room. */
    ui = <LoginDialog />
  } else {
    /* Render RoomSelectionDialog if yet selected a room. */
    ui = <RoomSelectionDialog />
  }

  return (
    <ErrorBoundary name="Virtual Office">
      <Backdrop>
        <ErrorBoundary name="Giao diện chính">{ui}</ErrorBoundary>
        <ErrorBoundary name="Thiết kế không gian">
          <DesignWorkspaceDialog />
        </ErrorBoundary>
        {/* Render WorkspaceUserInfo, AttendanceCheckInButton and HelperButtonGroup if user is logged in and no dialogs are opened. */}
        {loggedIn && !computerDialogOpen && !whiteboardDialogOpen && (
          <>
            <ErrorBoundary name="Thông tin Workspace" compact>
              <WorkspaceUserInfo />
            </ErrorBoundary>
            <ErrorBoundary name="Chấm công" compact>
              <AttendanceCheckInButton />
            </ErrorBoundary>
            <LeftSidebar />
            <HelperButtonGroup />
          </>
        )}
      </Backdrop>
    </ErrorBoundary>
  )
}

export default App
