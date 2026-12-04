import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import {
  AttendanceRecord,
  HolidayType,
  ShiftAssignment,
  ShiftType,
  WorkShift,
} from '../types/core'

export interface ShiftStoreState {
  shiftTypes: ShiftType[]
  holidayTypes: HolidayType[]
  workShifts: WorkShift[]
  shiftAssignments: ShiftAssignment[]
  attendanceRecords: AttendanceRecord[]
  isShiftDialogOpen: boolean
  activeTab: number
}

const initialState: ShiftStoreState = {
  shiftTypes: [],
  holidayTypes: [],
  workShifts: [],
  shiftAssignments: [],
  attendanceRecords: [],
  isShiftDialogOpen: false,
  activeTab: 0,
}

export const shiftSlice = createSlice({
  name: 'shift',
  initialState,
  reducers: {
    setShiftData: (
      state,
      action: PayloadAction<{
        shiftTypes?: ShiftType[]
        holidayTypes?: HolidayType[]
        workShifts?: WorkShift[]
        shiftAssignments?: ShiftAssignment[]
        attendanceRecords?: AttendanceRecord[]
      }>
    ) => {
      if (Array.isArray(action.payload.shiftTypes)) {
        state.shiftTypes = action.payload.shiftTypes
      }
      if (Array.isArray(action.payload.holidayTypes)) {
        state.holidayTypes = action.payload.holidayTypes
      }
      if (Array.isArray(action.payload.workShifts)) {
        state.workShifts = action.payload.workShifts
      }
      if (Array.isArray(action.payload.shiftAssignments)) {
        state.shiftAssignments = action.payload.shiftAssignments
      }
      if (Array.isArray(action.payload.attendanceRecords)) {
        state.attendanceRecords = action.payload.attendanceRecords
      }
    },
    openShiftDialog: (state, action: PayloadAction<{ tab?: number } | undefined>) => {
      state.isShiftDialogOpen = true
      if (action?.payload?.tab !== undefined) {
        state.activeTab = action.payload.tab
      }
    },
    closeShiftDialog: (state) => {
      state.isShiftDialogOpen = false
    },
    setShiftActiveTab: (state, action: PayloadAction<number>) => {
      state.activeTab = action.payload
    },
    clearShiftData: (state) => {
      state.shiftTypes = []
      state.holidayTypes = []
      state.workShifts = []
      state.shiftAssignments = []
      state.attendanceRecords = []
      state.isShiftDialogOpen = false
    },
  },
})

export const {
  setShiftData,
  openShiftDialog,
  closeShiftDialog,
  setShiftActiveTab,
  clearShiftData,
} = shiftSlice.actions

export default shiftSlice.reducer
