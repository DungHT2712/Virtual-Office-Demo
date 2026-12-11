import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { LeaveAllocation, LeaveApplication, LeaveType } from '../types/core'

export interface LeaveStoreState {
  leaveTypes: LeaveType[]
  leaveAllocations: LeaveAllocation[]
  leaveApplications: LeaveApplication[]
  isLeaveDialogOpen: boolean
  activeTab: number
}

const initialState: LeaveStoreState = {
  leaveTypes: [],
  leaveAllocations: [],
  leaveApplications: [],
  isLeaveDialogOpen: false,
  activeTab: 0,
}

export const leaveSlice = createSlice({
  name: 'leave',
  initialState,
  reducers: {
    setLeaveData: (
      state,
      action: PayloadAction<{
        leaveTypes?: LeaveType[]
        leaveAllocations?: LeaveAllocation[]
        leaveApplications?: LeaveApplication[]
      }>
    ) => {
      if (Array.isArray(action.payload.leaveTypes)) {
        state.leaveTypes = action.payload.leaveTypes
      }
      if (Array.isArray(action.payload.leaveAllocations)) {
        state.leaveAllocations = action.payload.leaveAllocations
      }
      if (Array.isArray(action.payload.leaveApplications)) {
        state.leaveApplications = action.payload.leaveApplications
      }
    },
    openLeaveDialog: (state, action: PayloadAction<{ tab?: number } | undefined>) => {
      state.isLeaveDialogOpen = true
      if (action?.payload?.tab !== undefined) {
        state.activeTab = action.payload.tab
      }
    },
    closeLeaveDialog: (state) => {
      state.isLeaveDialogOpen = false
    },
    setLeaveActiveTab: (state, action: PayloadAction<number>) => {
      state.activeTab = action.payload
    },
    clearLeaveData: (state) => {
      state.leaveTypes = []
      state.leaveAllocations = []
      state.leaveApplications = []
      state.isLeaveDialogOpen = false
    },
  },
})

export const {
  setLeaveData,
  openLeaveDialog,
  closeLeaveDialog,
  setLeaveActiveTab,
  clearLeaveData,
} = leaveSlice.actions

export default leaveSlice.reducer
