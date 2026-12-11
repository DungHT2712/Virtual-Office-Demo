import fs from 'fs'
import http from 'http'
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcrypt'
import { Server, LobbyRoom, matchMaker } from 'colyseus'
import { monitor } from '@colyseus/monitor'
import { RoomType } from '../types/Rooms'
import {
  getAllWorkspaces,
  getWorkspaceById,
  saveWorkspace,
  updateWorkspace,
  removeWorkspace,
  replaceAllWorkspaces,
  clearAllWorkspaces,
  getWorkspaceStorageFilePath,
  StoredWorkspace,
  MeetingRoomConfig,
  MeetingBooking,
  ShiftType,
  HolidayType,
  WorkShift,
  ShiftAssignment,
  AttendanceRecord,
  LeaveType,
  LeaveAllocation,
  LeaveApplication,
} from './data/workspaceStorage'
import {
  getAllCompanies,
  getCompanyById,
  saveCompany,
  removeCompany,
  clearAllCompanies,
  getCompanyStorageFilePath,
  WorkspaceCompany,
} from './data/companyStorage'
import {
  validateDeleteCompany,
  validateSaveCompany,
  validateDeleteWorkspace,
  validateWorkspaceConfigUpdate,
  checkUserReferences,
  validateAndSyncUsers,
  checkProjectReferences,
  validateAndSyncProjects,
  checkTaskReferences,
  validateAndSyncTasks,
  validateAndSyncIssues,
  checkDocTypeReferences,
  validateAndSyncDocumentTypes,
  validateAndSyncDocuments,
  validateMeetingRoomsConfig,
  validateMeetingBookingPayload,
  validateSaveShiftType,
  validateDeleteShiftType,
  validateSaveHolidayType,
  validateDeleteHolidayType,
  validateSaveWorkShift,
  validateDeleteWorkShift,
  validateSaveShiftAssignment,
  validateDeleteShiftAssignment,
  validateAttendanceCheckIn,
  parseHHmmToMinutes,
} from './data/integrity'
import {
  getAllNotifications,
  getNotificationsForUser,
  addNotification,
  updateNotification,
  removeNotification,
  markAllNotificationsAsReadForUser,
  clearNotificationsForUser,
  clearAllNotifications,
  getNotificationStorageFilePath,
  removeNotificationsForWorkspace,
  removeNotificationsForWorkspaceAndUser,
} from './data/notificationStorage'
import {
  clearAllAccounts,
  createAccount,
  findAccountByPhone,
  findAccountByUid,
  generateUniqueUid,
  getAccountStorageFilePath,
  getAllAccounts,
  normalizePhone,
  removeAccount,
  sanitizeAccount,
  updateAccount,
} from './data/accountStorage'

import { SkyOffice } from './rooms/SkyOffice'

const port = Number(process.env.PORT || 2567)
const app = express()

app.use(cors())
app.use(express.json())

// ==========================================
// ACCOUNT AUTHENTICATION & PROFILE APIs
// ==========================================

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { fullName, username, phone, password } = req.body || {}
    const cleanFullName = String(fullName || '').trim()
    const cleanUsername = String(username || '').trim()
    const cleanPhone = normalizePhone(phone)
    const rawPassword = String(password || '')

    if (!cleanFullName || !cleanUsername || !cleanPhone || !rawPassword) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ Full name, Username, Phone và Password.',
      })
    }

    if (rawPassword.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải có ít nhất 4 ký tự.',
      })
    }

    const existingPhone = findAccountByPhone(cleanPhone)
    if (existingPhone) {
      return res.status(409).json({
        success: false,
        message: 'Số điện thoại (Phone) này đã được đăng ký. Vui lòng dùng số khác hoặc đăng nhập.',
      })
    }

    const passwordHash = await bcrypt.hash(rawPassword, 10)
    const account = createAccount({
      uid: generateUniqueUid(),
      fullName: cleanFullName,
      username: cleanUsername,
      phone: cleanPhone,
      passwordHash,
      avatar: 'adam',
      skinColor: '#f5cfa0',
      hairColor: '#4a3728',
      outfitType: 'casual',
      outfitColor: '#3b82f6',
      createdAt: Date.now(),
    })

    return res.json({ success: true, account: sanitizeAccount(account) })
  } catch (err: any) {
    console.error('Signup error:', err)
    return res.status(500).json({ success: false, message: err?.message || 'Lỗi đăng ký tài khoản' })
  }
})

app.post('/api/auth/login', async (req, res) => {
  try {
    const { phone, password } = req.body || {}
    const cleanPhone = normalizePhone(phone)
    const rawPassword = String(password || '')

    if (!cleanPhone || !rawPassword) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập Phone và Password.',
      })
    }

    const account = findAccountByPhone(cleanPhone)
    if (!account) {
      return res.status(401).json({
        success: false,
        message: 'Số điện thoại hoặc mật khẩu không chính xác.',
      })
    }

    const valid = await bcrypt.compare(rawPassword, account.passwordHash)
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Số điện thoại hoặc mật khẩu không chính xác.',
      })
    }

    return res.json({ success: true, account: sanitizeAccount(account) })
  } catch (err: any) {
    console.error('Login error:', err)
    return res.status(500).json({ success: false, message: err?.message || 'Lỗi đăng nhập' })
  }
})

app.get('/api/auth/account/:uid', (req, res) => {
  const account = findAccountByUid(req.params.uid)
  if (!account) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' })
  }
  return res.json({ success: true, account: sanitizeAccount(account) })
})

app.put('/api/auth/account/:uid', (req, res) => {
  const { uid } = req.params
  const existing = findAccountByUid(uid)
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' })
  }

  const { fullName, username, phone, avatar, skinColor, hairColor, outfitType, outfitColor } = req.body || {}
  const nextFullName = fullName !== undefined ? String(fullName).trim() : existing.fullName
  const nextUsername = username !== undefined ? String(username).trim() : existing.username
  const nextPhone = phone !== undefined ? normalizePhone(phone) : existing.phone

  if (!nextFullName || !nextUsername || !nextPhone) {
    return res.status(400).json({
      success: false,
      message: 'Full name, Username và Phone không được để trống.',
    })
  }

  const dupPhone = findAccountByPhone(nextPhone)
  if (dupPhone && dupPhone.uid !== uid) {
    return res.status(409).json({
      success: false,
      message: 'Số điện thoại (Phone) này đã thuộc về tài khoản khác.',
    })
  }

  const updated = updateAccount(uid, {
    fullName: nextFullName,
    username: nextUsername,
    phone: nextPhone,
    avatar: avatar || existing.avatar,
    skinColor: skinColor || existing.skinColor,
    hairColor: hairColor || existing.hairColor,
    outfitType: 'casual',
    outfitColor: outfitColor || existing.outfitColor,
  })

  return res.json({ success: true, account: updated ? sanitizeAccount(updated) : null })
})

app.post('/api/auth/account/:uid/change-password', async (req, res) => {
  try {
    const { uid } = req.params
    const { oldPassword, newPassword } = req.body || {}
    const existing = findAccountByUid(uid)
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' })
    }

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới.',
      })
    }

    if (String(newPassword).length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có ít nhất 4 ký tự.',
      })
    }

    const match = await bcrypt.compare(String(oldPassword), existing.passwordHash)
    if (!match) {
      return res.status(401).json({
        success: false,
        message: 'Mật khẩu cũ không chính xác.',
      })
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10)
    updateAccount(uid, { passwordHash })
    return res.json({ success: true, message: 'Đổi mật khẩu thành công!' })
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err?.message || 'Lỗi đổi mật khẩu' })
  }
})

// Helper to sanitize workspace data for API responses (hide password hash)
function sanitizeWorkspace(ws: any) {
  const { password, ...safe } = ws
  return {
    ...safe,
    hasPassword: !!password || !!ws.hasPassword,
  }
}

// Helper to find active Colyseus room
function findActiveRoom(id: string) {
  let room = matchMaker.getRoomById(id) as any
  if (!room) {
    const allRooms = (matchMaker as any).rooms || {}
    for (const rId in allRooms) {
      const r = allRooms[rId]
      if (r && (r.roomId === id || r.name === id || (r.metadata && r.metadata.name === id))) {
        room = r
        break
      }
    }
  }
  return room
}

// Tự động phục hồi phòng Colyseus khi client gọi joinById nếu phòng đã lưu nhưng chưa chạy
app.post('/matchmake/joinById/:roomId', async (req, res, next) => {
  const { roomId } = req.params
  const active = findActiveRoom(roomId)
  if (!active) {
    const ws = getWorkspaceById(roomId)
    if (ws) {
      console.log(`On-demand restoring workspace room for roomId=${roomId} (${ws.name})`)
      try {
        await matchMaker.createRoom(RoomType.CUSTOM, {
          id: ws.id,
          name: ws.name,
          description: ws.description,
          password: ws.password,
          sizeType: ws.sizeType,
          width: ws.width,
          height: ws.height,
          ownerId: ws.ownerId,
          ownerName: ws.ownerName,
          shareMode: ws.shareMode || 'free',
          sharedUsers: ws.sharedUsers || [],
          companyId: ws.companyId,
          companyName: ws.companyName,
          departmentId: ws.departmentId,
          departmentName: ws.departmentName,
          requireLogin: ws.requireLogin,
          isParent: ws.isParent,
          parentWorkspaceId: ws.parentWorkspaceId,
          company: ws.company,
          users: ws.users,
          projects: ws.projects,
          tasks: ws.tasks,
          documentTypes: ws.documentTypes,
          documents: ws.documents,
          rooms: ws.rooms,
          furnitures: ws.furnitures,
          floorsConfig: ws.floorsConfig,
          autoDispose: false,
        })
      } catch (err) {
        console.error('Failed to restore room on-demand:', err)
      }
    }
  }
  next()
})

// 0. API QUẢN LÝ NHIỀU CÔNG TY (COMPANIES)
app.get('/api/companies', (req, res) => {
  const companies = getAllCompanies()
  res.json({ success: true, companies })
})

app.post('/api/companies', (req, res) => {
  try {
    const { id, name, abbr, domain, currency, country, departments } = req.body
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Tên công ty là bắt buộc' })
    }
    const candidate: WorkspaceCompany = {
      id: id || 'comp_' + Math.random().toString(36).substring(2, 9),
      name: name.trim(),
      abbr: abbr?.trim() || '',
      domain: domain?.trim() || '',
      currency: currency?.trim() || 'VND',
      country: country?.trim() || 'Việt Nam',
      departments: Array.isArray(departments) ? departments : [],
      createdAt: Date.now(),
    }
    const allCompanies = getAllCompanies()
    const allWorkspaces = getAllWorkspaces()
    const check = validateSaveCompany(candidate, allCompanies, allWorkspaces)
    if (!check.ok) {
      return res.status(check.statusCode || 409).json({ success: false, message: check.message })
    }
    const saved = saveCompany(candidate)

    // Đồng bộ tên công ty và tên phòng ban tới các Workspace đang tham chiếu
    allWorkspaces.forEach((w) => {
      if (w.id && (w.companyId === saved.id || w.company?.id === saved.id)) {
        const matchedDept = w.departmentId
          ? saved.departments.find((d) => d.id === w.departmentId)
          : undefined
        updateWorkspace(w.id, {
          company: saved,
          companyName: saved.name,
          ...(matchedDept ? { departmentName: matchedDept.name } : {}),
        })
        const active = findActiveRoom(w.id)
        if (active && typeof active.setMetadata === 'function') {
          active.setMetadata({
            ...active.metadata,
            companyName: saved.name,
            ...(matchedDept ? { departmentName: matchedDept.name } : {}),
          })
        }
      }
    })

    res.json({ success: true, company: saved })
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Lỗi lưu công ty' })
  }
})

app.delete('/api/companies/:id', (req, res) => {
  const { id } = req.params
  const check = validateDeleteCompany(id, getAllWorkspaces())
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const ok = removeCompany(id)
  res.json({ success: ok })
})

// 1. GET /api/workspaces: Lấy danh sách workspace đã lưu
app.get('/api/workspaces', (req, res) => {
  const list = getAllWorkspaces().map(sanitizeWorkspace)
  res.json({ success: true, workspaces: list })
})

// POST /api/workspaces: Tạo workspace mới trực tiếp từ Core hoặc API
app.post('/api/workspaces', async (req, res) => {
  try {
    const {
      name,
      description,
      password,
      sizeType,
      width,
      height,
      ownerId,
      ownerName,
      shareMode,
      companyId,
      companyName,
      departmentId,
      departmentName,
      requireLogin,
      company,
      users,
      isParent,
      parentWorkspaceId,
    } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Tên Workspace là bắt buộc' })
    }

    const isChild = !!parentWorkspaceId || isParent === false
    const finalIsParent = !isChild

    if (isChild && (!companyId || !companyId.trim())) {
      return res.status(400).json({ success: false, message: 'Workspace con bắt buộc phải chọn công ty!' })
    }

    const parentWs = parentWorkspaceId ? getWorkspaceById(parentWorkspaceId) : null

    // Tìm thông tin công ty được chọn từ danh mục hoặc từ parent
    let targetCompany = company
    if (!targetCompany && companyId) {
      const allComps = getAllCompanies()
      targetCompany = allComps.find((c) => c.id === companyId || c.name === companyName)
    }
    if (!targetCompany && parentWs?.company && (parentWs.company.id === companyId || parentWs.company.name === companyName)) {
      targetCompany = parentWs.company
    }

    const defaultCompany = targetCompany || company || undefined

    // Kế thừa thông tin từ Workspace cha nếu là Workspace con
    const inheritedProjects = isChild && parentWs?.projects && parentWs.projects.length > 0
      ? JSON.parse(JSON.stringify(parentWs.projects))
      : undefined

    const inheritedTasks = isChild && parentWs?.tasks && parentWs.tasks.length > 0
      ? JSON.parse(JSON.stringify(parentWs.tasks))
      : undefined

    const inheritedDocTypes = isChild && parentWs?.documentTypes && parentWs.documentTypes.length > 0
      ? JSON.parse(JSON.stringify(parentWs.documentTypes))
      : undefined

    const inheritedDocs = isChild && parentWs?.documents && parentWs.documents.length > 0
      ? JSON.parse(JSON.stringify(parentWs.documents))
      : undefined

    const cleanPassword = password && String(password).trim() ? String(password).trim() : null
    const hasPassword = !!cleanPassword

    const defaultUsers = Array.isArray(users) && users.length > 0 ? users : []

    // Tạo phòng Colyseus thực tế trên Game Server
    const roomListing = await matchMaker.createRoom(RoomType.CUSTOM, {
      name: name.trim(),
      description: description || '',
      password: cleanPassword,
      sizeType: sizeType || 'MEDIUM',
      width: width || 50,
      height: height || 50,
      ownerId: ownerId || '',
      ownerName: ownerName || '',
      shareMode: shareMode || 'free',
      sharedUsers: ownerId ? [ownerId] : [],
      companyId: companyId || defaultCompany?.id || '',
      companyName: companyName || defaultCompany?.name || '',
      departmentId: departmentId || '',
      departmentName: departmentName || '',
      requireLogin: !!requireLogin,
      isParent: finalIsParent,
      parentWorkspaceId: isChild ? (parentWorkspaceId || parentWs?.id || null) : null,
      company: defaultCompany,
      users: defaultUsers,
      projects: inheritedProjects,
      tasks: inheritedTasks,
      documentTypes: inheritedDocTypes,
      documents: inheritedDocs,
      autoDispose: false,
    })

    const id = roomListing.roomId

    const newWs: StoredWorkspace = {
      id,
      name: name.trim(),
      description: description || '',
      password: cleanPassword,
      hasPassword,
      sizeType: sizeType || 'MEDIUM',
      width: width || 50,
      height: height || 50,
      ownerId: ownerId || '',
      ownerName: ownerName || '',
      shareMode: shareMode || 'free',
      sharedUsers: ownerId ? [ownerId] : [],
      companyId: companyId || defaultCompany?.id || '',
      companyName: companyName || defaultCompany?.name || '',
      departmentId: departmentId || '',
      departmentName: departmentName || '',
      requireLogin: !!requireLogin,
      isParent: finalIsParent,
      parentWorkspaceId: isChild ? (parentWorkspaceId || parentWs?.id || null) : null,
      company: defaultCompany,
      users: defaultUsers,
      projects: inheritedProjects,
      tasks: inheritedTasks,
      documentTypes: inheritedDocTypes,
      documents: inheritedDocs,
      chatHistory: [],
      createdAt: Date.now(),
      pendingRequests: [],
    }

    saveWorkspace(newWs)
    res.json({ success: true, workspace: sanitizeWorkspace(newWs) })
  } catch (err: any) {
    console.error('Error creating workspace:', err)
    res.status(500).json({ success: false, message: err.message || 'Lỗi tạo workspace' })
  }
})

// 2. GET /api/workspaces/:id: Tìm workspace theo ID
app.get('/api/workspaces/:id', (req, res) => {
  const { id } = req.params
  let ws = getWorkspaceById(id)
  if (!ws) {
    const active = findActiveRoom(id)
    if (active && active.metadata) {
      ws = {
        id: active.roomId,
        name: active.metadata.name,
        description: active.metadata.description,
        hasPassword: active.metadata.hasPassword,
        sizeType: active.metadata.sizeType,
        width: active.metadata.width,
        height: active.metadata.height,
        ownerId: active.metadata.ownerId,
        ownerName: active.metadata.ownerName,
        shareMode: active.metadata.shareMode || 'free',
        sharedUsers: active.metadata.sharedUsers || [],
        companyId: active.metadata.companyId || '',
        companyName: active.metadata.companyName || '',
        departmentId: active.metadata.departmentId || '',
        departmentName: active.metadata.departmentName || '',
        requireLogin: !!active.metadata.requireLogin,
        createdAt: Date.now(),
      }
    }
  }

  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  res.json({ success: true, workspace: sanitizeWorkspace(ws) })
})

// POST /api/workspaces/:id/workspace-config: Cập nhật công ty, phòng ban, yêu cầu đăng nhập
app.post('/api/workspaces/:id/workspace-config', (req, res) => {
  const { id } = req.params
  const { companyId, companyName, departmentId, departmentName, requireLogin } = req.body

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const check = validateWorkspaceConfigUpdate(
    ws,
    { companyId, departmentId },
    getAllCompanies()
  )
  if (!check.ok) {
    return res.status(check.statusCode || 400).json({ success: false, message: check.message })
  }

  const updates: any = {}
  if (companyId !== undefined) updates.companyId = companyId
  if (companyName !== undefined) updates.companyName = companyName
  if (departmentId !== undefined) updates.departmentId = departmentId
  if (departmentName !== undefined) updates.departmentName = departmentName
  if (requireLogin !== undefined) updates.requireLogin = !!requireLogin

  const updated = updateWorkspace(targetId, updates)
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, updates)
  }

  if (active && typeof active.setMetadata === 'function') {
    active.setMetadata({ ...active.metadata, ...updates })
  }

  res.json({ success: true, workspace: updated ? sanitizeWorkspace(updated) : null })
})

// POST /api/workspaces/:id/auth-user: Xác thực tài khoản & mật khẩu thành viên khi vào workspace
app.post('/api/workspaces/:id/auth-user', (req, res) => {
  const { id } = req.params
  const { username, password, userId } = req.body

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const currentOwner = ws?.ownerId || active?.metadata?.ownerId

  // Nếu là chủ workspace: Không cần đăng nhập, ra vào tự do
  if (userId && currentOwner && currentOwner === userId) {
    return res.json({ success: true, verified: true, isOwner: true, message: 'Chủ sở hữu được phép ra vào tự do' })
  }

  const isRequireLogin = ws?.requireLogin ?? active?.metadata?.requireLogin ?? false
  // Nếu workspace không yêu cầu đăng nhập: Ra vào tự do
  if (!isRequireLogin) {
    return res.json({ success: true, verified: true, isOwner: false, message: 'Workspace không yêu cầu đăng nhập' })
  }

  if (!username || !username.trim()) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập tên tài khoản (Username)!' })
  }

  const targetUsers = ws?.users || []
  const cleanUsername = username.trim().toLowerCase()
  const cleanPassword = String(password || '').trim()

  const foundUser = targetUsers.find(
    (u) => u.username && u.username.trim().toLowerCase() === cleanUsername
  )

  if (!foundUser) {
    return res.status(401).json({
      success: false,
      message: 'Tài khoản không tồn tại trong danh sách User của Workspace này!',
    })
  }

  if (foundUser.status === 'disabled') {
    return res.status(403).json({
      success: false,
      message: 'Tài khoản này đã bị khóa (disabled). Vui lòng liên hệ quản trị viên!',
    })
  }

  if (foundUser.password && foundUser.password.trim() !== cleanPassword) {
    return res.status(401).json({
      success: false,
      message: 'Mật khẩu tài khoản không chính xác!',
    })
  }

  return res.json({
    success: true,
    verified: true,
    user: {
      id: foundUser.id,
      name: foundUser.name,
      username: foundUser.username,
      role: foundUser.role,
      departmentId: foundUser.departmentId,
    },
  })
})

// 3. POST /api/workspaces/:id/share-mode: Cập nhật chế độ chia sẻ (Free / Ask To Join)
app.post('/api/workspaces/:id/share-mode', (req, res) => {
  const { id } = req.params
  const { shareMode, ownerId, ownerName } = req.body
  if (!shareMode || (shareMode !== 'free' && shareMode !== 'ask')) {
    return res.status(400).json({ success: false, message: 'Chế độ shareMode không hợp lệ (free hoặc ask)' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const currentOwner = ws?.ownerId || active?.metadata?.ownerId

  // Chỉ có chủ workspace mới được cập nhật share mode
  if (currentOwner && ownerId && currentOwner !== ownerId) {
    return res.status(403).json({
      success: false,
      message: 'Chỉ có chủ workspace mới có quyền cập nhật chế độ chia sẻ (share mode)!',
    })
  }

  const updates: any = { shareMode }
  if (ownerId && (!currentOwner || currentOwner === ownerId)) {
    updates.ownerId = ownerId
    if (ownerName) updates.ownerName = ownerName
  }

  const targetId = ws?.id || active?.roomId || id
  const updated = updateWorkspace(targetId, updates)
  if (active && typeof active.setMetadata === 'function') {
    active.setMetadata({ ...active.metadata, ...updates })
  }

  res.json({ success: true, shareMode, workspace: updated ? sanitizeWorkspace(updated) : null })
})

// POST /api/workspaces/:id/leave: Người được share xóa workspace khỏi danh sách của mình (không xóa workspace gốc)
app.post('/api/workspaces/:id/leave', (req, res) => {
  const { id } = req.params
  const { userId } = req.body
  if (!userId) {
    return res.status(400).json({ success: false, message: 'Thiếu userId' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id
  const targetName = ws?.name || active?.metadata?.name || id

  let sharedUsers = ws?.sharedUsers
    ? [...ws.sharedUsers]
    : active?.metadata?.sharedUsers
    ? [...active.metadata.sharedUsers]
    : []
  let pendingRequests = ws?.pendingRequests
    ? [...ws.pendingRequests]
    : active?.metadata?.pendingRequests
    ? [...active.metadata.pendingRequests]
    : []

  sharedUsers = sharedUsers.filter((u) => u !== userId)
  pendingRequests = pendingRequests.filter((r) => r.userId !== userId)

  const updates = { sharedUsers, pendingRequests }
  updateWorkspace(targetId, updates)
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, updates)
  }
  if (active && typeof active.setMetadata === 'function') {
    active.setMetadata({ ...active.metadata, ...updates })
  }

  // Dọn dẹp mọi thông báo gia nhập liên quan giữa user này và workspace này
  removeNotificationsForWorkspaceAndUser(targetId, targetName, userId)

  res.json({ success: true, message: 'Đã xóa workspace khỏi danh sách của bạn' })
})

// POST /api/workspaces/:id/claim: Đồng bộ quyền chủ sở hữu từ client
app.post('/api/workspaces/:id/claim', (req, res) => {
  const { id } = req.params
  const { ownerId, ownerName } = req.body
  if (!ownerId) {
    return res.status(400).json({ success: false, message: 'Thiếu ownerId' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  if (!ws && !active) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }

  const targetId = ws?.id || active?.roomId || id
  const currentOwner = ws?.ownerId || active?.metadata?.ownerId

  if (!currentOwner || currentOwner === ownerId) {
    const updates: any = { ownerId }
    if (ownerName) updates.ownerName = ownerName
    const updated = updateWorkspace(targetId, updates)
    if (active && typeof active.setMetadata === 'function') {
      active.setMetadata({ ...active.metadata, ...updates })
    }

    return res.json({ success: true, workspace: updated ? sanitizeWorkspace(updated) : null })
  }

  res.json({ success: false, message: 'Workspace đã có chủ sở hữu khác' })
})

// 4. POST /api/workspaces/:id/request-join: Yêu cầu gia nhập workspace
app.post('/api/workspaces/:id/request-join', (req, res) => {
  const { id } = req.params
  const { userId, userName } = req.body
  if (!userId) {
    return res.status(400).json({ success: false, message: 'userId là bắt buộc' })
  }

  let ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  if (!ws && active && active.metadata) {
    ws = {
      id: active.roomId,
      name: active.metadata.name,
      description: active.metadata.description,
      hasPassword: active.metadata.hasPassword,
      ownerId: active.metadata.ownerId,
      ownerName: active.metadata.ownerName,
      shareMode: active.metadata.shareMode || 'free',
      sharedUsers: active.metadata.sharedUsers || [],
      createdAt: Date.now(),
    }
  }

  if (!ws) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy workspace' })
  }

  const shareMode = ws.shareMode || 'free'
  const sharedUsers = Array.isArray(ws.sharedUsers) ? [...ws.sharedUsers] : []

  // Nếu là Free: tự do gia nhập, thêm ngay vào sharedUsers
  if (shareMode === 'free') {
    if (!sharedUsers.includes(userId)) {
      sharedUsers.push(userId)
      updateWorkspace(id, { sharedUsers })
      if (active && typeof active.setMetadata === 'function') {
        active.setMetadata({ ...active.metadata, sharedUsers })
      }
    }
    return res.json({
      success: true,
      status: 'joined',
      shareMode: 'free',
      message: 'Đã thêm workspace vào danh sách!',
    })
  }

  // Nếu là Ask To Join:
  // Nếu đã được duyệt trước đó
  if (sharedUsers.includes(userId)) {
    return res.json({
      success: true,
      status: 'joined',
      shareMode: 'ask',
      message: 'Bạn đã được duyệt tham gia workspace này!',
    })
  }

  // Thêm vào pendingRequests
  const pendingRequests = Array.isArray(ws.pendingRequests) ? [...ws.pendingRequests] : []
  const existingReqIdx = pendingRequests.findIndex((r) => r.userId === userId)
  if (existingReqIdx >= 0) {
    pendingRequests[existingReqIdx].requestedAt = Date.now()
    pendingRequests[existingReqIdx].userName = userName || userId
  } else {
    pendingRequests.push({
      userId,
      userName: userName || userId,
      requestedAt: Date.now(),
    })
  }
  updateWorkspace(id, { pendingRequests })

  // Tạo thông báo cho chủ sở hữu workspace
  const targetOwnerId = ws.ownerId || active?.metadata?.ownerId
  if (targetOwnerId) {
    addNotification({
      id: `req_${ws.id || id}_${userId}`,
      targetUserId: targetOwnerId,
      type: 'join_request',
      workspaceId: ws.id || id,
      workspaceName: ws.name,
      requesterId: userId,
      requesterName: userName || userId,
      status: 'pending',
      createdAt: Date.now(),
    })
  } else {
    console.warn(`[request-join] Workspace "${ws.name}" (${id}) has no ownerId yet. Request saved to pendingRequests.`)
  }

  return res.json({
    success: true,
    status: 'pending',
    shareMode: 'ask',
    message: 'Yêu cầu gia nhập đã được gửi tới chủ workspace!',
  })
})

// 5. POST /api/workspaces/:id/respond-request: Chủ workspace Accept hoặc Deny
app.post('/api/workspaces/:id/respond-request', (req, res) => {
  const { id } = req.params
  const { ownerId, requesterId, action, notificationId } = req.body

  if (!requesterId || !action || (action !== 'accept' && action !== 'deny')) {
    return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)

  if (!ws && !active) {
    if (notificationId) {
      updateNotification(notificationId, { status: action === 'accept' ? 'accepted' : 'denied' })
    }
    return res.json({ success: true, message: 'Workspace đã đóng hoặc không tồn tại' })
  }

  const targetWsId = (ws && ws.id) || (active && active.roomId) || id
  const targetWsName = (ws && ws.name) || (active && active.metadata && active.metadata.name) || targetWsId

  let sharedUsers = ws?.sharedUsers ? [...ws.sharedUsers] : (active?.metadata?.sharedUsers ? [...active.metadata.sharedUsers] : [])
  let pendingRequests = ws?.pendingRequests ? [...ws.pendingRequests] : []
  pendingRequests = pendingRequests.filter((r) => r.userId !== requesterId)

  if (action === 'accept') {
    if (!sharedUsers.includes(requesterId)) {
      sharedUsers.push(requesterId)
    }
    updateWorkspace(targetWsId, { sharedUsers, pendingRequests })
    if (active && typeof active.setMetadata === 'function') {
      active.setMetadata({ ...active.metadata, sharedUsers, pendingRequests })
    }

    // Gửi thông báo chấp nhận cho requester
    addNotification({
      id: `acc_${targetWsId}_${requesterId}`,
      targetUserId: requesterId,
      type: 'join_accepted',
      workspaceId: targetWsId,
      workspaceName: targetWsName,
      message: `Yêu cầu gia nhập của bạn vào workspace [${targetWsName}] đã được chấp nhận!`,
      status: 'unread',
      createdAt: Date.now(),
    })

    if (notificationId) {
      updateNotification(notificationId, { status: 'accepted' })
    }

    return res.json({ success: true, action: 'accept', message: 'Đã chấp nhận yêu cầu gia nhập' })
  } else {
    // action === 'deny'
    sharedUsers = sharedUsers.filter((u) => u !== requesterId)
    updateWorkspace(targetWsId, { sharedUsers, pendingRequests })
    if (active && typeof active.setMetadata === 'function') {
      active.setMetadata({ ...active.metadata, sharedUsers, pendingRequests })
    }

    // Gửi thông báo từ chối cho requester đúng theo yêu cầu prompt:
    addNotification({
      id: `den_${targetWsId}_${requesterId}`,
      targetUserId: requesterId,
      type: 'join_denied',
      workspaceId: targetWsId,
      workspaceName: targetWsName,
      message: `Yêu cầu gia nhập của bạn vào workspace [${targetWsId}] bị từ chối`,
      status: 'unread',
      createdAt: Date.now(),
    })

    if (notificationId) {
      updateNotification(notificationId, { status: 'denied' })
    }

    return res.json({ success: true, action: 'deny', message: 'Đã từ chối yêu cầu gia nhập' })
  }
})

// 6. GET /api/notifications: Lấy danh sách thông báo theo userId (chỉ đọc, không ghi side-effects)
app.get('/api/notifications', (req, res) => {
  const userId = req.query.userId as string
  if (!userId) {
    return res.status(400).json({ success: false, message: 'Thiếu userId' })
  }
  const notifs = getNotificationsForUser(userId)
  res.json({ success: true, notifications: notifs })
})

// 7. POST /api/notifications/:id/mark-read
app.post('/api/notifications/:id/mark-read', (req, res) => {
  const { id } = req.params
  updateNotification(id, { status: 'read' })
  res.json({ success: true })
})

// POST /api/notifications/mark-all-read
app.post('/api/notifications/mark-all-read', (req, res) => {
  const { userId } = req.body
  if (userId) {
    markAllNotificationsAsReadForUser(userId)
  }
  res.json({ success: true })
})

// 8. DELETE /api/notifications/:id
app.delete('/api/notifications/:id', (req, res) => {
  const { id } = req.params
  removeNotification(id)
  res.json({ success: true })
})

// 9. POST /api/notifications/clear
app.post('/api/notifications/clear', (req, res) => {
  const { userId } = req.body
  if (userId) {
    clearNotificationsForUser(userId)
  }
  res.json({ success: true })
})

// 10. POST /api/notifications: Tạo thông báo gán chức năng hoặc thông báo hệ thống
app.post('/api/notifications', (req, res) => {
  const { targetUserId, feature, itemName, workspaceId, workspaceName, message } = req.body
  if (!targetUserId) {
    return res.status(400).json({ success: false, message: 'Thiếu targetUserId' })
  }
  const feat = feature || 'Chức năng'
  const cleanName =
    itemName && itemName.toLowerCase().startsWith(feat.toLowerCase() + ' ')
      ? itemName.substring(feat.length + 1).trim()
      : itemName || ''
  const finalMsg =
    message ||
    `Bạn đã được gán cho ${feat} ${cleanName} trong ${workspaceName || 'Workspace'}`
  const notif = {
    id: 'notif_assign_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    targetUserId,
    type: 'system' as const,
    workspaceId: workspaceId || '',
    workspaceName: workspaceName || '',
    message: finalMsg,
    status: 'unread' as const,
    createdAt: Date.now(),
  }
  addNotification(notif)
  res.json({ success: true, notification: notif })
})

// API Quản lý Core Module: Company & Users (Theo chuẩn Frappe)
// GET /api/workspaces/:id/core
app.get('/api/workspaces/:id/core', (req, res) => {
  const { id } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }

  const emptyCompany = {
    id: ws.companyId || '',
    name: ws.companyName || '',
    abbr: '',
    domain: '',
    currency: 'VND',
    country: 'Việt Nam',
    departments: [],
  }

  res.json({
    success: true,
    company: ws.company || emptyCompany,
    users: ws.users || [],
  })
})

// POST /api/workspaces/:id/company
app.post('/api/workspaces/:id/company', (req, res) => {
  const { id } = req.params
  const { company } = req.body
  if (!company) {
    return res.status(400).json({ success: false, message: 'Thiếu dữ liệu company' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  // Workspace con chỉ có 1 công ty cố định, không được đổi sang công ty khác
  if (ws && ws.isParent === false && ws.companyId && company.id && company.id !== ws.companyId) {
    return res.status(400).json({
      success: false,
      message: 'Workspace con chỉ có 1 công ty được thiết lập từ ban đầu, không được đổi sang công ty khác',
    })
  }

  const allCompanies = getAllCompanies()
  const allWorkspaces = getAllWorkspaces()
  const check = validateSaveCompany(company, allCompanies, allWorkspaces)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }

  const updated = updateWorkspace(targetId, { company, companyId: company.id || ws?.companyId, companyName: company.name })
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, { company, companyId: company.id || ws?.companyId, companyName: company.name })
  }

  res.json({ success: true, company: updated?.company || company })
})

// POST /api/workspaces/:id/users
app.post('/api/workspaces/:id/users', (req, res) => {
  const { id } = req.params
  const { users } = req.body
  if (!Array.isArray(users)) {
    return res.status(400).json({ success: false, message: 'Danh sách users phải là một mảng' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const check = validateAndSyncUsers(ws, users, getAllWorkspaces())
  if (!check.ok || !check.data) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }

  const { users: normalizedUsers, renamedUsers } = check.data
  const updates: Partial<StoredWorkspace> = { users: normalizedUsers }

  // Đồng bộ tên mới của user sang các bản ghi liên quan nếu user được đổi tên
  if (ws && renamedUsers.size > 0) {
    if (ws.projects) {
      updates.projects = ws.projects.map((p) =>
        p.managerId && renamedUsers.has(p.managerId)
          ? { ...p, managerName: renamedUsers.get(p.managerId)! }
          : p
      )
    }
    if (ws.tasks) {
      updates.tasks = ws.tasks.map((t) =>
        t.assigneeId && renamedUsers.has(t.assigneeId)
          ? { ...t, assigneeName: renamedUsers.get(t.assigneeId)! }
          : t
      )
    }
    if (ws.shiftAssignments) {
      updates.shiftAssignments = ws.shiftAssignments.map((a) => ({
        ...a,
        userNames: a.userIds.map((uid, idx) =>
          renamedUsers.has(uid) ? renamedUsers.get(uid)! : a.userNames?.[idx] || uid
        ),
      }))
    }
    if (ws.attendanceRecords) {
      updates.attendanceRecords = ws.attendanceRecords.map((r) =>
        renamedUsers.has(r.userId) ? { ...r, userName: renamedUsers.get(r.userId)! } : r
      )
    }
    if (ws.meetingBookings) {
      updates.meetingBookings = ws.meetingBookings.map((b) =>
        b.hostId && renamedUsers.has(b.hostId)
          ? { ...b, host: renamedUsers.get(b.hostId)! }
          : b
      )
    }
  }

  const updated = updateWorkspace(targetId, updates)
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, updates)
  }

  res.json({ success: true, users: updated?.users || normalizedUsers })
})

// DELETE /api/workspaces/:id/users/:userId
app.delete('/api/workspaces/:id/users/:userId', (req, res) => {
  const { id, userId } = req.params
  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  if (ws) {
    const reason = checkUserReferences(ws, userId, getAllWorkspaces())
    if (reason) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa người dùng vì ${reason}.`,
      })
    }
    if (ws.users) {
      const newUsers = ws.users.filter((u) => u.id !== userId)
      updateWorkspace(targetId, { users: newUsers })
      if (ws.name && ws.name !== targetId) {
        updateWorkspace(ws.name, { users: newUsers })
      }
    }
  }

  res.json({ success: true, message: 'Đã xóa người dùng' })
})

// Helper tạo thông báo khi user được gán chức năng (Project, Task, Phòng ban...)
function notifyAssignment(
  targetUserId: string,
  feature: string,
  itemName: string,
  workspaceId: string,
  workspaceName: string
) {
  if (!targetUserId) return
  const cleanName =
    itemName && itemName.toLowerCase().startsWith(feature.toLowerCase() + ' ')
      ? itemName.substring(feature.length + 1).trim()
      : itemName
  addNotification({
    id: 'notif_assign_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    targetUserId,
    type: 'system',
    workspaceId: workspaceId || '',
    workspaceName: workspaceName || '',
    message: `Bạn đã được gán cho ${feature} ${cleanName} trong ${workspaceName}`,
    status: 'unread',
    createdAt: Date.now(),
  })
}

function findUserIdByNameOrId(ws: any, parentWs: any, nameOrId?: string): string | null {
  if (!nameOrId || !nameOrId.trim()) return null
  const str = nameOrId.trim()
  if (str.startsWith('usr_')) return str
  const clean = str.toLowerCase()
  const allUsers = [...(ws?.users || []), ...(parentWs?.users || [])]
  const found = allUsers.find(
    (u) =>
      u.id === str ||
      (u.name && u.name.toLowerCase() === clean) ||
      (u.username && u.username.toLowerCase() === clean)
  )
  if (found) return found.id
  const anyWs = getAllWorkspaces()
  for (const w of anyWs) {
    const f = (w.users || []).find(
      (u: any) =>
        u.id === str ||
        (u.name && u.name.toLowerCase() === clean) ||
        (u.username && u.username.toLowerCase() === clean)
    )
    if (f) return f.id
  }
  return null
}

function persistWorkspaceUpdates(
  ws: StoredWorkspace | undefined,
  targetId: string,
  updates: Partial<StoredWorkspace>
) {
  const updated = updateWorkspace(targetId, updates)
  if (!updated && ws?.name && ws.name !== targetId) {
    return updateWorkspace(ws.name, updates)
  }
  return updated
}

type FamilyCollectionKey = 'projects' | 'tasks' | 'documentTypes' | 'documents'

function syncCollectionToFamily<T extends { id: string }>(
  ws: StoredWorkspace | undefined,
  field: FamilyCollectionKey,
  items: T[],
  childRelevancePredicate: (item: T, child: StoredWorkspace) => boolean
) {
  if (!ws) return
  if (ws.isParent === false && ws.parentWorkspaceId) {
    const parentWs = getWorkspaceById(ws.parentWorkspaceId)
    if (parentWs) {
      const merged = new Map<string, T>()
      ;((parentWs[field] as T[]) || []).forEach((x) => merged.set(x.id, x))
      items.forEach((x) => merged.set(x.id, x))
      persistWorkspaceUpdates(parentWs, parentWs.id || parentWs.name, {
        [field]: Array.from(merged.values()),
      })
    }
  } else if (ws.isParent !== false) {
    const children = getAllWorkspaces().filter((w) => w.parentWorkspaceId === ws.id)
    children.forEach((child) => {
      const relevant = items.filter((item) => childRelevancePredicate(item, child))
      if (relevant.length > 0) {
        const merged = new Map<string, T>()
        ;((child[field] as T[]) || []).forEach((x) => merged.set(x.id, x))
        relevant.forEach((x) => merged.set(x.id, x))
        updateWorkspace(child.id || child.name, { [field]: Array.from(merged.values()) })
      }
    })
  }
}

function removeCollectionItemFromFamily(
  ws: StoredWorkspace | undefined,
  targetId: string,
  field: FamilyCollectionKey,
  itemId: string
) {
  if (!ws) return
  const current = (ws[field] as Array<{ id: string }>) || []
  if (current.length > 0) {
    persistWorkspaceUpdates(ws, targetId, {
      [field]: current.filter((x) => x.id !== itemId),
    })
  }
  if (ws.isParent === false && ws.parentWorkspaceId) {
    const parentWs = getWorkspaceById(ws.parentWorkspaceId)
    const parentList = (parentWs?.[field] as Array<{ id: string }>) || []
    if (parentWs && parentList.length > 0) {
      updateWorkspace(parentWs.id || parentWs.name, {
        [field]: parentList.filter((x) => x.id !== itemId),
      })
    }
  } else if (ws.isParent !== false) {
    const children = getAllWorkspaces().filter((w) => w.parentWorkspaceId === ws.id)
    children.forEach((c) => {
      const childList = (c[field] as Array<{ id: string }>) || []
      if (childList.some((x) => x.id === itemId)) {
        updateWorkspace(c.id || c.name, {
          [field]: childList.filter((x) => x.id !== itemId),
        })
      }
    })
  }
}

// API Quản lý Module Projects & Tasks (Chuẩn Frappe ERP)
// GET /api/workspaces/:id/projects-data
app.get('/api/workspaces/:id/projects-data', (req, res) => {
  const { id } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }

  const defaultProjects = [
    {
      id: 'proj_default_1',
      name: 'Triển khai Văn phòng ảo SkyOffice',
      code: 'PROJ-001',
      status: 'Open' as const,
      priority: 'High' as const,
      departmentId: 'dept_tech',
      companyId: ws.companyId || 'comp_voc',
      managerName: ws.ownerName || 'Admin',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      progress: 65,
      description: 'Dự án xây dựng và phát triển hệ sinh thái văn phòng tương tác',
    },
    {
      id: 'proj_default_2',
      name: 'Chiến dịch Ra mắt Sản phẩm Q4',
      code: 'PROJ-002',
      status: 'Open' as const,
      priority: 'Medium' as const,
      departmentId: 'dept_sales',
      companyId: ws.companyId || 'comp_voc',
      managerName: ws.ownerName || 'Admin',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
      progress: 25,
      description: 'Chiến dịch marketing và tiếp cận đối tác chiến lược',
    },
  ]

  const defaultTasks = [
    {
      id: 'task_default_1',
      title: 'Tối ưu hóa bản đồ và thiết kế không gian làm việc',
      projectId: 'proj_default_1',
      projectName: 'Triển khai Văn phòng ảo SkyOffice',
      companyId: ws.companyId || 'comp_voc',
      assigneeName: ws.ownerName || 'Admin',
      status: 'Working' as const,
      priority: 'High' as const,
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      progress: 70,
      description: 'Thiết kế các khu vực phòng họp, bàn làm việc và tiện ích',
    },
    {
      id: 'task_default_2',
      title: 'Tích hợp hệ thống quản trị Core & Projects Frappe',
      projectId: 'proj_default_1',
      projectName: 'Triển khai Văn phòng ảo SkyOffice',
      companyId: ws.companyId || 'comp_voc',
      assigneeName: ws.ownerName || 'Admin',
      status: 'Completed' as const,
      priority: 'Urgent' as const,
      dueDate: new Date().toISOString().split('T')[0],
      progress: 100,
      description: 'Hoàn thiện giao diện và API đồng bộ dữ liệu dự án',
    },
    {
      id: 'task_default_3',
      title: 'Soạn thảo tài liệu hướng dẫn và onboarding nhân sự mới',
      projectId: 'proj_default_2',
      projectName: 'Chiến dịch Ra mắt Sản phẩm Q4',
      companyId: ws.companyId || 'comp_voc',
      assigneeName: ws.ownerName || 'Admin',
      status: 'Open' as const,
      priority: 'Medium' as const,
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      progress: 0,
      description: 'Chuẩn bị tài liệu hướng dẫn tham gia văn phòng ảo',
    },
  ]

  // 1. Nếu là Workspace Con: CHỈ HIỂN THỊ DỰ ÁN VÀ TASK THUỘC CÔNG TY CỦA WORKSPACE CON
  // Đồng thời hợp nhất dữ liệu chia sẻ từ Workspace Cha
  if (ws.isParent === false && ws.parentWorkspaceId) {
    const parentWs = getWorkspaceById(ws.parentWorkspaceId)
    const targetCompId = ws.companyId || ws.company?.id
    const deptIds = new Set((ws.company?.departments || []).map((d: any) => d.id))

    // Hợp nhất projects
    const mapProj = new Map<string, any>()
    ;(parentWs?.projects || []).forEach((p: any) => mapProj.set(p.id, p))
    ;(ws.projects || []).forEach((p: any) => mapProj.set(p.id, p))
    const allProjects = Array.from(mapProj.values())

    const filteredProjects = allProjects.filter((p: any) => {
      if (p.companyId && targetCompId) return p.companyId === targetCompId
      if (p.departmentId && deptIds.has(p.departmentId)) return true
      return !p.companyId
    })
    const allowedProjIds = new Set(filteredProjects.map((p: any) => p.id))

    // Hợp nhất tasks
    const mapTasks = new Map<string, any>()
    ;(parentWs?.tasks || []).forEach((t: any) => mapTasks.set(t.id, t))
    ;(ws.tasks || []).forEach((t: any) => mapTasks.set(t.id, t))
    const allTasks = Array.from(mapTasks.values())

    const filteredTasks = allTasks.filter((t: any) => {
      if (t.companyId && targetCompId && t.companyId === targetCompId) return true
      if (t.projectId && allowedProjIds.has(t.projectId)) return true
      return false
    })

    const mapIssues = new Map<string, any>()
    ;(parentWs?.issues || []).forEach((iss: any) => mapIssues.set(iss.id, iss))
    ;(ws.issues || []).forEach((iss: any) => mapIssues.set(iss.id, iss))
    const filteredIssues = Array.from(mapIssues.values()).filter((iss: any) => {
      if (iss.companyId && targetCompId && iss.companyId === targetCompId) return true
      if (iss.projectId && allowedProjIds.has(iss.projectId)) return true
      return false
    })

    return res.json({
      success: true,
      projects: filteredProjects,
      tasks: filteredTasks,
      issues: filteredIssues,
    })
  }

  // 2. Nếu là Workspace Cha: HỢP NHẤT TOÀN BỘ DỰ ÁN, TASK & ISSUE TỪ CÁC WORKSPACE CON
  const childWorkspaces = getAllWorkspaces().filter((w) => w.parentWorkspaceId === ws.id)
  const mapProj = new Map<string, any>()
  ;(ws.projects || []).forEach((p: any) => mapProj.set(p.id, p))
  childWorkspaces.forEach((cw) => {
    ;(cw.projects || []).forEach((p: any) => mapProj.set(p.id, p))
  })

  const mapTasks = new Map<string, any>()
  ;(ws.tasks || []).forEach((t: any) => mapTasks.set(t.id, t))
  childWorkspaces.forEach((cw) => {
    ;(cw.tasks || []).forEach((t: any) => mapTasks.set(t.id, t))
  })

  const mapIssues = new Map<string, any>()
  ;(ws.issues || []).forEach((iss: any) => mapIssues.set(iss.id, iss))
  childWorkspaces.forEach((cw) => {
    ;(cw.issues || []).forEach((iss: any) => mapIssues.set(iss.id, iss))
  })

  res.json({
    success: true,
    projects: Array.from(mapProj.values()),
    tasks: Array.from(mapTasks.values()),
    issues: Array.from(mapIssues.values()),
  })
})

// POST /api/workspaces/:id/projects
app.post('/api/workspaces/:id/projects', (req, res) => {
  const { id } = req.params
  const { projects } = req.body
  if (!Array.isArray(projects)) {
    return res.status(400).json({ success: false, message: 'Danh sách projects phải là mảng' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id
  const oldProjects = ws?.projects || []
  const allWorkspaces = getAllWorkspaces()

  const check = validateAndSyncProjects(ws, projects, allWorkspaces)
  if (!check.ok || !check.data) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }

  const { projects: taggedProjects, renamedProjects } = check.data
  const updates: Partial<StoredWorkspace> = { projects: taggedProjects }

  // Đồng bộ tên dự án sang các Task & Document đang tham chiếu
  if (ws && renamedProjects.size > 0) {
    if (ws.tasks) {
      updates.tasks = ws.tasks.map((t) =>
        t.projectId && renamedProjects.has(t.projectId)
          ? { ...t, projectName: renamedProjects.get(t.projectId)! }
          : t
      )
    }
    if (ws.documents) {
      updates.documents = ws.documents.map((d) =>
        d.projectId && renamedProjects.has(d.projectId)
          ? { ...d, projectName: renamedProjects.get(d.projectId)! }
          : d
      )
    }
  }

  const updated = persistWorkspaceUpdates(ws, targetId, updates)

  // Chia sẻ 2 chiều giữa Workspace Cha và Workspace Con
  syncCollectionToFamily(ws, 'projects', taggedProjects, (p, child) => {
    const childCompId = child.companyId || child.company?.id
    const childDepts = new Set((child.company?.departments || []).map((d: any) => d.id))
    if (p.companyId && childCompId) return p.companyId === childCompId
    if (p.departmentId && childDepts.has(p.departmentId)) return true
    return false
  })

  // THÔNG BÁO GÁN USER: Bạn đã được gán cho Project [Tên Project] trong [Tên workspace]
  const parentWs = ws?.parentWorkspaceId ? getWorkspaceById(ws.parentWorkspaceId) : null
  taggedProjects.forEach((proj: any) => {
    const oldProj = oldProjects.find((op: any) => op.id === proj.id)
    const isNew = !oldProj
    const managerChanged =
      oldProj &&
      (oldProj.managerName !== proj.managerName || oldProj.managerId !== proj.managerId)
    if ((isNew || managerChanged) && (proj.managerName || proj.managerId)) {
      const targetUserId = findUserIdByNameOrId(ws, parentWs, proj.managerId || proj.managerName)
      if (targetUserId) {
        notifyAssignment(
          targetUserId,
          'Project',
          proj.name,
          ws?.id || targetId,
          ws?.name || 'Workspace'
        )
      }
    }
  })

  res.json({ success: true, projects: updated?.projects || taggedProjects })
})

// POST /api/workspaces/:id/tasks
app.post('/api/workspaces/:id/tasks', (req, res) => {
  const { id } = req.params
  const { tasks } = req.body
  if (!Array.isArray(tasks)) {
    return res.status(400).json({ success: false, message: 'Danh sách tasks phải là mảng' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id
  const oldTasks = ws?.tasks || []

  const check = validateAndSyncTasks(ws, tasks, getAllWorkspaces())
  if (!check.ok || !check.data) {
    return res.status(check.statusCode || 400).json({ success: false, message: check.message })
  }
  const taggedTasks = check.data

  const updated = persistWorkspaceUpdates(ws, targetId, { tasks: taggedTasks })

  // Chia sẻ 2 chiều giữa Workspace Cha và Workspace Con
  syncCollectionToFamily(ws, 'tasks', taggedTasks, (t, child) => {
    const childCompId = child.companyId || child.company?.id
    const childProjectIds = new Set((child.projects || []).map((p: any) => p.id))
    if (t.companyId && childCompId) return t.companyId === childCompId
    if (t.projectId && childProjectIds.has(t.projectId)) return true
    return false
  })

  // THÔNG BÁO GÁN USER: Bạn đã được gán cho Task [Tên Task] trong [Tên workspace]
  const parentWs = ws?.parentWorkspaceId ? getWorkspaceById(ws.parentWorkspaceId) : null
  taggedTasks.forEach((task: any) => {
    const oldTask = oldTasks.find((ot: any) => ot.id === task.id)
    const isNew = !oldTask
    const assigneeChanged =
      oldTask &&
      (oldTask.assigneeName !== task.assigneeName || oldTask.assigneeId !== task.assigneeId)
    if ((isNew || assigneeChanged) && (task.assigneeName || task.assigneeId)) {
      const targetUserId = findUserIdByNameOrId(ws, parentWs, task.assigneeId || task.assigneeName)
      if (targetUserId) {
        notifyAssignment(
          targetUserId,
          'Task',
          task.title,
          ws?.id || targetId,
          ws?.name || 'Workspace'
        )
      }
    }
  })

  res.json({ success: true, tasks: updated?.tasks || taggedTasks })
})

// DELETE /api/workspaces/:id/projects/:projectId
app.delete('/api/workspaces/:id/projects/:projectId', (req, res) => {
  const { id, projectId } = req.params
  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id
  const allWorkspaces = getAllWorkspaces()

  const reason = checkProjectReferences(ws, projectId, allWorkspaces)
  if (reason) {
    return res.status(409).json({
      success: false,
      message: `Không thể xóa dự án vì ${reason}.`,
    })
  }

  removeCollectionItemFromFamily(ws, targetId, 'projects', projectId)
  res.json({ success: true, message: 'Đã xóa dự án' })
})

// DELETE /api/workspaces/:id/tasks/:taskId
app.delete('/api/workspaces/:id/tasks/:taskId', (req, res) => {
  const { id, taskId } = req.params
  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id
  const allWorkspaces = getAllWorkspaces()

  const reason = checkTaskReferences(ws, taskId, allWorkspaces)
  if (reason) {
    return res.status(409).json({
      success: false,
      message: `Không thể xóa công việc vì ${reason}.`,
    })
  }

  removeCollectionItemFromFamily(ws, targetId, 'tasks', taskId)
  res.json({ success: true, message: 'Đã xóa công việc' })
})

// POST /api/workspaces/:id/issues
app.post('/api/workspaces/:id/issues', (req, res) => {
  const { id } = req.params
  const { issues } = req.body
  if (!Array.isArray(issues)) {
    return res.status(400).json({ success: false, message: 'Danh sách issues phải là mảng' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id
  const allWorkspaces = getAllWorkspaces()

  const check = validateAndSyncIssues(ws, issues, allWorkspaces)
  if (!check.ok || !check.data) {
    return res.status(check.statusCode || 400).json({ success: false, message: check.message })
  }
  const normalizedIssues = check.data

  if (ws) {
    updateWorkspace(targetId, { issues: normalizedIssues })
  } else if (active) {
    saveWorkspace({
      id: targetId,
      name: active.metadata?.name || targetId,
      description: active.metadata?.description || '',
      createdAt: Date.now(),
      issues: normalizedIssues,
    })
  } else {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }

  res.json({ success: true, issues: normalizedIssues })
})

// DELETE /api/workspaces/:id/issues/:issueId
app.delete('/api/workspaces/:id/issues/:issueId', (req, res) => {
  const { id, issueId } = req.params
  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  removeCollectionItemFromFamily(ws, targetId, 'issues', issueId)
  res.json({ success: true, message: 'Đã xóa Issue' })
})

// API Quản lý Module Documents (Chuẩn Frappe Document Management)
// GET /api/workspaces/:id/documents-data
app.get('/api/workspaces/:id/documents-data', (req, res) => {
  const { id } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }

  const defaultTypes = [
    {
      id: 'doctype_spec',
      name: 'Tài liệu Kỹ thuật & Thiết kế',
      code: 'SPEC',
      description: 'Bản vẽ kỹ thuật, kiến trúc hệ thống và đặc tả thiết kế',
      color: '#38bdf8',
      companyId: ws.companyId || 'comp_voc',
    },
    {
      id: 'doctype_contract',
      name: 'Hợp đồng & Pháp lý',
      code: 'CONTRACT',
      description: 'Hợp đồng dự án, thỏa thuận hợp tác và cam kết bảo mật',
      color: '#f59e0b',
      companyId: ws.companyId || 'comp_voc',
    },
    {
      id: 'doctype_report',
      name: 'Báo cáo & Biên bản cuộc họp',
      code: 'REPORT',
      description: 'Báo cáo tiến độ tuần, biên bản họp giao ban',
      color: '#10b981',
      companyId: ws.companyId || 'comp_voc',
    },
    {
      id: 'doctype_manual',
      name: 'Hướng dẫn sử dụng & Quy trình',
      code: 'MANUAL',
      description: 'Quy trình nội bộ, tài liệu onboarding thành viên',
      color: '#a855f7',
      companyId: ws.companyId || 'comp_voc',
    },
  ]

  const defaultDocuments = [
    {
      id: 'doc_default_1',
      title: 'Kiến trúc Hạ tầng Không gian Ảo 2.0',
      typeId: 'doctype_spec',
      typeName: 'Tài liệu Kỹ thuật & Thiết kế',
      projectId: 'proj_default_1',
      projectName: 'Triển khai Văn phòng ảo SkyOffice',
      companyId: ws.companyId || 'comp_voc',
      uploadedBy: ws.ownerName || 'Admin',
      uploadedAt: Date.now() - 3600000 * 24,
      fileName: 'Architecture_SkyOffice_v2.pdf',
      fileSize: 2450000,
      fileType: 'application/pdf',
      description: 'Sơ đồ luồng dữ liệu Phaser 3 và Colyseus WebSocket Server',
    },
    {
      id: 'doc_default_2',
      title: 'Kế hoạch Phân bổ Ngân sách Marketing Q4',
      typeId: 'doctype_report',
      typeName: 'Báo cáo & Biên bản cuộc họp',
      projectId: 'proj_default_2',
      projectName: 'Chiến dịch Ra mắt Sản phẩm Q4',
      companyId: ws.companyId || 'comp_voc',
      uploadedBy: ws.ownerName || 'Admin',
      uploadedAt: Date.now() - 3600000 * 8,
      fileName: 'Marketing_Budget_Q4.xlsx',
      fileSize: 840000,
      fileType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      description: 'Bảng tính chi tiết dự toán chi phí quảng bá đa kênh',
    },
  ]

  // 1. Nếu là Workspace Con: CHỈ HIỂN THỊ TÀI LIỆU VÀ LOẠI TÀI LIỆU CỦA CÔNG TY ĐÓ
  if (ws.isParent === false && ws.parentWorkspaceId) {
    const parentWs = getWorkspaceById(ws.parentWorkspaceId)
    const targetCompId = ws.companyId || ws.company?.id

    const mapTypes = new Map<string, any>()
    ;(parentWs?.documentTypes || []).forEach((t: any) => mapTypes.set(t.id, t))
    ;(ws.documentTypes || []).forEach((t: any) => mapTypes.set(t.id, t))
    const allTypes = Array.from(mapTypes.values())

    const filteredTypes = allTypes.filter((t: any) => !t.companyId || t.companyId === targetCompId)

    const mapDocs = new Map<string, any>()
    ;(parentWs?.documents || []).forEach((d: any) => mapDocs.set(d.id, d))
    ;(ws.documents || []).forEach((d: any) => mapDocs.set(d.id, d))
    const allDocs = Array.from(mapDocs.values())

    const childProjectIds = new Set((ws.projects || []).map((p: any) => p.id))
    const filteredDocs = allDocs.filter((d: any) => {
      if (d.companyId && targetCompId && d.companyId === targetCompId) return true
      if (d.projectId && childProjectIds.has(d.projectId)) return true
      return !d.companyId
    })

    return res.json({
      success: true,
      documentTypes: filteredTypes,
      documents: filteredDocs,
    })
  }

  // 2. Nếu là Workspace Cha: HỢP NHẤT TOÀN BỘ TÀI LIỆU TỪ CÁC WORKSPACE CON
  const childWorkspaces = getAllWorkspaces().filter((w) => w.parentWorkspaceId === ws.id)
  const mapTypes = new Map<string, any>()
  ;(ws.documentTypes || []).forEach((t: any) => mapTypes.set(t.id, t))
  childWorkspaces.forEach((cw) => {
    ;(cw.documentTypes || []).forEach((t: any) => mapTypes.set(t.id, t))
  })

  const mapDocs = new Map<string, any>()
  ;(ws.documents || []).forEach((d: any) => mapDocs.set(d.id, d))
  childWorkspaces.forEach((cw) => {
    ;(cw.documents || []).forEach((d: any) => mapDocs.set(d.id, d))
  })

  res.json({
    success: true,
    documentTypes: Array.from(mapTypes.values()),
    documents: Array.from(mapDocs.values()),
  })
})

// POST /api/workspaces/:id/document-types
app.post('/api/workspaces/:id/document-types', (req, res) => {
  const { id } = req.params
  const { documentTypes } = req.body
  if (!Array.isArray(documentTypes)) {
    return res.status(400).json({ success: false, message: 'documentTypes phải là mảng' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id
  const allWorkspaces = getAllWorkspaces()

  const check = validateAndSyncDocumentTypes(ws, documentTypes, allWorkspaces)
  if (!check.ok || !check.data) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }

  const { documentTypes: tagged, renamedTypes } = check.data
  const updates: Partial<StoredWorkspace> = { documentTypes: tagged }
  if (ws && renamedTypes.size > 0 && ws.documents) {
    updates.documents = ws.documents.map((d) =>
      renamedTypes.has(d.typeId) ? { ...d, typeName: renamedTypes.get(d.typeId)! } : d
    )
  }

  const updated = persistWorkspaceUpdates(ws, targetId, updates)

  syncCollectionToFamily(ws, 'documentTypes', tagged, (t, child) => {
    const cCompId = child.companyId || child.company?.id
    return !t.companyId || t.companyId === cCompId
  })

  res.json({ success: true, documentTypes: updated?.documentTypes || tagged })
})

// POST /api/workspaces/:id/documents
app.post('/api/workspaces/:id/documents', (req, res) => {
  const { id } = req.params
  const { documents } = req.body
  if (!Array.isArray(documents)) {
    return res.status(400).json({ success: false, message: 'documents phải là mảng' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const check = validateAndSyncDocuments(ws, documents, getAllWorkspaces())
  if (!check.ok || !check.data) {
    return res.status(check.statusCode || 400).json({ success: false, message: check.message })
  }
  const tagged = check.data

  const updated = persistWorkspaceUpdates(ws, targetId, { documents: tagged })

  syncCollectionToFamily(ws, 'documents', tagged, (d, child) => {
    const cCompId = child.companyId || child.company?.id
    return !d.companyId || d.companyId === cCompId
  })

  res.json({ success: true, documents: updated?.documents || tagged })
})

// DELETE /api/workspaces/:id/document-types/:typeId
app.delete('/api/workspaces/:id/document-types/:typeId', (req, res) => {
  const { id, typeId } = req.params
  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id
  const allWorkspaces = getAllWorkspaces()

  const reason = checkDocTypeReferences(ws, typeId, allWorkspaces)
  if (reason) {
    return res.status(409).json({
      success: false,
      message: `Không thể xóa loại tài liệu vì ${reason}.`,
    })
  }

  removeCollectionItemFromFamily(ws, targetId, 'documentTypes', typeId)
  res.json({ success: true, message: 'Đã xóa loại tài liệu' })
})

// DELETE /api/workspaces/:id/documents/:docId
app.delete('/api/workspaces/:id/documents/:docId', (req, res) => {
  const { id, docId } = req.params
  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  removeCollectionItemFromFamily(ws, targetId, 'documents', docId)
  res.json({ success: true, message: 'Đã xóa tài liệu' })
})

// ==========================================
// API Tiện Ích Phòng Họp & Đặt Phòng (Meeting Rooms & Booking)
// ==========================================

// GET /api/workspaces/:id/meeting-data
app.get('/api/workspaces/:id/meeting-data', (req, res) => {
  const { id } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  res.json({
    success: true,
    meetingRooms: ws.meetingRooms || [],
    meetingBookings: ws.meetingBookings || [],
  })
})

// POST /api/workspaces/:id/meeting-rooms-config
app.post('/api/workspaces/:id/meeting-rooms-config', (req, res) => {
  const { id } = req.params
  const { meetingRooms } = req.body
  if (!Array.isArray(meetingRooms)) {
    return res.status(400).json({ success: false, message: 'meetingRooms phải là mảng' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const check = validateMeetingRoomsConfig(ws, meetingRooms)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }

  const updated = updateWorkspace(targetId, { meetingRooms })
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, { meetingRooms })
  }

  if (active && typeof active.broadcast === 'function') {
    active.broadcast('MEETING_DATA_UPDATED', {
      meetingRooms,
      meetingBookings: updated?.meetingBookings || ws?.meetingBookings || [],
    })
  }

  res.json({ success: true, meetingRooms: updated?.meetingRooms || meetingRooms })
})

// POST /api/workspaces/:id/meeting-bookings
app.post('/api/workspaces/:id/meeting-bookings', (req, res) => {
  const { id } = req.params
  const {
    roomId,
    roomName,
    createdAt,
    createdAtTimestamp,
    host,
    hostId,
    reason,
    date,
    startTime,
    endTime,
    startTimestamp,
    endTimestamp,
    participants,
  } = req.body

  if (!roomId || !date || !startTime || !endTime) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin đặt phòng bắt buộc' })
  }

  if (startTimestamp >= endTimestamp) {
    return res.status(400).json({ success: false, message: 'Thời gian bắt đầu phải sớm hơn thời gian kết thúc' })
  }

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const currentBookings: MeetingBooking[] = ws?.meetingBookings || []

  const bookingCheck = validateMeetingBookingPayload(ws, {
    roomId,
    startTimestamp,
    endTimestamp,
    participants,
  })
  if (!bookingCheck.ok) {
    return res.status(bookingCheck.statusCode || 400).json({
      success: false,
      message: bookingCheck.message,
    })
  }

  const newBooking: MeetingBooking = {
    id: `booking_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    roomId,
    roomName: roomName || 'Phòng Họp',
    createdAt: createdAt || new Date().toLocaleString('vi-VN'),
    createdAtTimestamp: createdAtTimestamp || Date.now(),
    host: host || ws?.ownerName || 'Guest',
    hostId,
    reason: reason || 'Họp nội bộ',
    date,
    startTime,
    endTime,
    startTimestamp,
    endTimestamp,
    participants: Array.isArray(participants) ? participants : [],
  }

  const newBookings = [...currentBookings, newBooking]
  const updated = updateWorkspace(targetId, { meetingBookings: newBookings })
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, { meetingBookings: newBookings })
  }

  if (active && typeof active.broadcast === 'function') {
    active.broadcast('MEETING_DATA_UPDATED', {
      meetingRooms: updated?.meetingRooms || ws?.meetingRooms || [],
      meetingBookings: newBookings,
    })
  }

  res.json({
    success: true,
    booking: newBooking,
    meetingBookings: newBookings,
  })
})

// PUT /api/workspaces/:id/meeting-bookings/:bookingId
app.put('/api/workspaces/:id/meeting-bookings/:bookingId', (req, res) => {
  const { id, bookingId } = req.params
  const {
    host,
    hostId,
    reason,
    date,
    startTime,
    endTime,
    startTimestamp,
    endTimestamp,
    participants,
  } = req.body

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const currentBookings: MeetingBooking[] = ws?.meetingBookings || []
  const bookingIndex = currentBookings.findIndex((b) => b.id === bookingId)
  if (bookingIndex === -1) {
    return res.status(404).json({ success: false, message: 'Lịch đặt phòng không tồn tại' })
  }

  const existingBooking = currentBookings[bookingIndex]

  // Yêu cầu: Đặt phòng họp có thể bị xóa hoặc sửa nếu chưa đến thời gian họp được đặt
  if (Date.now() >= existingBooking.startTimestamp) {
    return res.status(400).json({
      success: false,
      message: 'Không thể sửa cuộc họp đã đến hoặc qua thời gian bắt đầu họp.',
    })
  }

  if (startTimestamp && endTimestamp && startTimestamp >= endTimestamp) {
    return res.status(400).json({ success: false, message: 'Thời gian bắt đầu phải sớm hơn thời gian kết thúc' })
  }

  const finalStartTs = startTimestamp || existingBooking.startTimestamp
  const finalEndTs = endTimestamp || existingBooking.endTimestamp
  const finalParticipants = Array.isArray(participants) ? participants : existingBooking.participants

  const bookingCheck = validateMeetingBookingPayload(
    ws,
    {
      roomId: existingBooking.roomId,
      startTimestamp: finalStartTs,
      endTimestamp: finalEndTs,
      participants: finalParticipants,
    },
    bookingId
  )
  if (!bookingCheck.ok) {
    return res.status(bookingCheck.statusCode || 400).json({
      success: false,
      message: bookingCheck.message,
    })
  }

  const updatedBooking: MeetingBooking = {
    ...existingBooking,
    host: host !== undefined ? host : existingBooking.host,
    hostId: hostId !== undefined ? hostId : existingBooking.hostId,
    reason: reason !== undefined ? reason : existingBooking.reason,
    date: date !== undefined ? date : existingBooking.date,
    startTime: startTime !== undefined ? startTime : existingBooking.startTime,
    endTime: endTime !== undefined ? endTime : existingBooking.endTime,
    startTimestamp: finalStartTs,
    endTimestamp: finalEndTs,
    participants: Array.isArray(participants) ? participants : existingBooking.participants,
  }

  currentBookings[bookingIndex] = updatedBooking
  const updated = updateWorkspace(targetId, { meetingBookings: currentBookings })
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, { meetingBookings: currentBookings })
  }

  if (active && typeof active.broadcast === 'function') {
    active.broadcast('MEETING_DATA_UPDATED', {
      meetingRooms: updated?.meetingRooms || ws?.meetingRooms || [],
      meetingBookings: currentBookings,
    })
  }

  res.json({
    success: true,
    booking: updatedBooking,
    meetingBookings: currentBookings,
  })
})

// DELETE /api/workspaces/:id/meeting-bookings/:bookingId
app.delete('/api/workspaces/:id/meeting-bookings/:bookingId', (req, res) => {
  const { id, bookingId } = req.params

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const currentBookings: MeetingBooking[] = ws?.meetingBookings || []
  const booking = currentBookings.find((b) => b.id === bookingId)
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Lịch đặt phòng không tồn tại' })
  }

  // Yêu cầu: Đặt phòng họp có thể bị xóa hoặc sửa nếu chưa đến thời gian họp được đặt
  if (Date.now() >= booking.startTimestamp) {
    return res.status(400).json({
      success: false,
      message: 'Không thể xóa cuộc họp đã đến hoặc qua thời gian bắt đầu họp.',
    })
  }

  const newBookings = currentBookings.filter((b) => b.id !== bookingId)
  const updated = updateWorkspace(targetId, { meetingBookings: newBookings })
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, { meetingBookings: newBookings })
  }

  if (active && typeof active.broadcast === 'function') {
    active.broadcast('MEETING_DATA_UPDATED', {
      meetingRooms: updated?.meetingRooms || ws?.meetingRooms || [],
      meetingBookings: newBookings,
    })
  }

  res.json({
    success: true,
    message: 'Đã xóa lịch đặt phòng thành công',
    meetingBookings: newBookings,
  })
})

// ==========================================
// API Quản Lý Ca Làm & Chấm Công (Shifts & Attendance)
// ==========================================

type ShiftCollectionKey =
  | 'shiftTypes'
  | 'holidayTypes'
  | 'workShifts'
  | 'shiftAssignments'
  | 'attendanceRecords'

function extractShiftPayload(ws?: StoredWorkspace | null) {
  return {
    shiftTypes: ws?.shiftTypes || [],
    holidayTypes: ws?.holidayTypes || [],
    workShifts: ws?.workShifts || [],
    shiftAssignments: ws?.shiftAssignments || [],
    attendanceRecords: ws?.attendanceRecords || [],
  }
}

function saveAndBroadcastShiftField(
  id: string,
  field: ShiftCollectionKey,
  nextList: any[]
) {
  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const updated = updateWorkspace(targetId, { [field]: nextList })
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, { [field]: nextList })
  }

  const payload = extractShiftPayload(updated || ({ ...ws, [field]: nextList } as StoredWorkspace))
  if (active && typeof active.broadcast === 'function') {
    active.broadcast('SHIFT_DATA_UPDATED', payload)
  }
  return payload
}

function upsertShiftArrayItem<T extends { id: string }>(
  id: string,
  field: ShiftCollectionKey,
  item: T
) {
  const ws = getWorkspaceById(id)
  const current = ((ws && (ws[field] as T[])) || []).slice()
  const idx = current.findIndex((x) => x.id === item.id)
  if (idx >= 0) {
    current[idx] = item
  } else {
    current.push(item)
  }
  const payload = saveAndBroadcastShiftField(id, field, current)
  return { item, payload }
}

function deleteShiftArrayItem(id: string, field: ShiftCollectionKey, itemId: string) {
  const ws = getWorkspaceById(id)
  const current = ((ws && (ws[field] as Array<{ id: string }>)) || []).slice()
  const next = current.filter((x) => x.id !== itemId)
  return saveAndBroadcastShiftField(id, field, next)
}

// GET /api/workspaces/:id/shift-data
app.get('/api/workspaces/:id/shift-data', (req, res) => {
  const { id } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  res.json({ success: true, ...extractShiftPayload(ws) })
})

// POST & DELETE Loại ca làm (Shift Types)
app.post('/api/workspaces/:id/shift-types', (req, res) => {
  const { id } = req.params
  const { id: itemId, name, startTime, endTime, color, description } = req.body
  if (!name || !String(name).trim() || !startTime || !endTime) {
    return res.status(400).json({ success: false, message: 'Tên loại ca làm, giờ bắt đầu và kết thúc là bắt buộc' })
  }
  const shiftType: ShiftType = {
    id: itemId || `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(name).trim(),
    startTime: String(startTime),
    endTime: String(endTime),
    color: color || '#38bdf8',
    description: description ? String(description).trim() : '',
    createdAt: Date.now(),
  }
  const ws = getWorkspaceById(id)
  const check = validateSaveShiftType(ws, shiftType)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const { item, payload } = upsertShiftArrayItem(id, 'shiftTypes', shiftType)
  res.json({ success: true, shiftType: item, ...payload })
})

app.delete('/api/workspaces/:id/shift-types/:itemId', (req, res) => {
  const ws = getWorkspaceById(req.params.id)
  const check = validateDeleteShiftType(ws, req.params.itemId)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const payload = deleteShiftArrayItem(req.params.id, 'shiftTypes', req.params.itemId)
  res.json({ success: true, ...payload })
})

// POST & DELETE Loại ngày nghỉ (Holiday Types)
app.post('/api/workspaces/:id/holiday-types', (req, res) => {
  const { id } = req.params
  const { id: itemId, name, dates, isDefaultVietnamHolidays, description } = req.body
  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, message: 'Tên loại ngày nghỉ là bắt buộc' })
  }
  const cleanDates = Array.isArray(dates)
    ? Array.from(new Set(dates.map((d: any) => String(d).trim()).filter(Boolean))).sort()
    : []
  const holidayType: HolidayType = {
    id: itemId || `ht_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(name).trim(),
    dates: cleanDates,
    isDefaultVietnamHolidays: Boolean(isDefaultVietnamHolidays),
    description: description ? String(description).trim() : '',
    createdAt: Date.now(),
  }
  const ws = getWorkspaceById(id)
  const check = validateSaveHolidayType(ws, holidayType)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const { item, payload } = upsertShiftArrayItem(id, 'holidayTypes', holidayType)
  res.json({ success: true, holidayType: item, ...payload })
})

app.delete('/api/workspaces/:id/holiday-types/:itemId', (req, res) => {
  const ws = getWorkspaceById(req.params.id)
  const check = validateDeleteHolidayType(ws, req.params.itemId)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const payload = deleteShiftArrayItem(req.params.id, 'holidayTypes', req.params.itemId)
  res.json({ success: true, ...payload })
})

// POST & DELETE Ca làm (Work Shifts)
app.post('/api/workspaces/:id/work-shifts', (req, res) => {
  const { id } = req.params
  const { id: itemId, name, isFlexible, shiftTypeId, workingDays, holidayTypeId } = req.body
  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, message: 'Tên ca làm là bắt buộc' })
  }
  if (!isFlexible && !shiftTypeId) {
    return res.status(400).json({ success: false, message: 'Vui lòng chọn loại ca làm hoặc chọn chấm công tự do' })
  }
  const workShift: WorkShift = {
    id: itemId || `ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(name).trim(),
    isFlexible: Boolean(isFlexible),
    shiftTypeId: isFlexible ? undefined : shiftTypeId,
    workingDays: Array.isArray(workingDays) ? workingDays.map(Number) : [1, 2, 3, 4, 5],
    holidayTypeId: holidayTypeId || undefined,
    createdAt: Date.now(),
  }
  const ws = getWorkspaceById(id)
  const check = validateSaveWorkShift(ws, workShift)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const { item } = upsertShiftArrayItem(id, 'workShifts', workShift)

  // Đồng bộ các thuộc tính của Ca làm sang các Phân ca làm đang tham chiếu tới workShiftId này
  const refreshedWs = getWorkspaceById(id)
  const assignments = (refreshedWs?.shiftAssignments || []).map((a) =>
    a.workShiftId === workShift.id
      ? {
          ...a,
          isFlexible: workShift.isFlexible,
          shiftTypeId: workShift.isFlexible ? undefined : workShift.shiftTypeId,
          holidayTypeId: workShift.holidayTypeId,
          workingDays: workShift.workingDays,
        }
      : a
  )
  const payload = saveAndBroadcastShiftField(id, 'shiftAssignments', assignments)
  res.json({ success: true, workShift: item, ...payload })
})

app.delete('/api/workspaces/:id/work-shifts/:itemId', (req, res) => {
  const ws = getWorkspaceById(req.params.id)
  const check = validateDeleteWorkShift(ws, req.params.itemId)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const payload = deleteShiftArrayItem(req.params.id, 'workShifts', req.params.itemId)
  res.json({ success: true, ...payload })
})

// POST & DELETE Phân ca làm (Shift Assignments)
app.post('/api/workspaces/:id/shift-assignments', (req, res) => {
  const { id } = req.params
  const {
    id: itemId,
    userIds,
    userNames,
    workShiftId,
    startDate,
    endDate,
    note,
  } = req.body
  const ws = getWorkspaceById(id)
  const candidate: ShiftAssignment = {
    id: itemId || `sa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userIds: Array.isArray(userIds) ? userIds : [],
    userNames: Array.isArray(userNames) ? userNames : [],
    workShiftId,
    isFlexible: false,
    workingDays: [],
    startDate: String(startDate || ''),
    endDate: String(endDate || ''),
    note: note ? String(note).trim() : '',
    createdAt: Date.now(),
  }
  const check = validateSaveShiftAssignment(ws, candidate)
  if (!check.ok || !check.data) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const { item, payload } = upsertShiftArrayItem(id, 'shiftAssignments', check.data)
  res.json({ success: true, assignment: item, ...payload })
})

app.delete('/api/workspaces/:id/shift-assignments/:itemId', (req, res) => {
  const ws = getWorkspaceById(req.params.id)
  const check = validateDeleteShiftAssignment(ws, req.params.itemId)
  if (!check.ok) {
    return res.status(check.statusCode || 409).json({ success: false, message: check.message })
  }
  const payload = deleteShiftArrayItem(req.params.id, 'shiftAssignments', req.params.itemId)
  res.json({ success: true, ...payload })
})

// POST /api/workspaces/:id/attendance/check-in
app.post('/api/workspaces/:id/attendance/check-in', (req, res) => {
  const { id } = req.params
  const { userId, userName, assignmentId, date } = req.body
  if (!userId || !assignmentId || !date) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin chấm công' })
  }
  const ws = getWorkspaceById(id)
  const check = validateAttendanceCheckIn(ws, { userId, userName, assignmentId, date })
  if (!check.ok || !check.data) {
    return res.status(check.statusCode || 400).json({ success: false, message: check.message })
  }

  const effectiveUserId = check.data.resolvedUserId
  const existing = (ws?.attendanceRecords || []).find(
    (r) => r.userId === effectiveUserId && r.assignmentId === assignmentId && r.date === date
  )
  if (existing) {
    return res.json({ success: true, record: existing, ...extractShiftPayload(ws) })
  }
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  const record: AttendanceRecord = {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId: effectiveUserId,
    userName: userName || 'Nhân viên',
    assignmentId,
    workShiftId: check.data.workShiftId,
    shiftTypeId: check.data.shiftTypeId,
    shiftName: check.data.shiftName,
    isFlexible: check.data.isFlexible,
    date,
    checkInTime: `${hh}:${mm}:${ss}`,
    checkInTimestamp: Date.now(),
    lateEntry: check.data.lateEntry,
    status: check.data.status,
  }
  const { item, payload } = upsertShiftArrayItem(id, 'attendanceRecords', record)
  res.json({ success: true, record: item, ...payload })
})

// POST /api/workspaces/:id/attendance/check-out
app.post('/api/workspaces/:id/attendance/check-out', (req, res) => {
  const { id } = req.params
  const { recordId } = req.body
  const ws = getWorkspaceById(id)
  const existing = (ws?.attendanceRecords || []).find((r) => r.id === recordId)
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy bản ghi chấm công' })
  }
  const now = new Date()
  const nowTs = Date.now()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  const workingHours = existing.checkInTimestamp
    ? Math.max(0, Math.round(((nowTs - existing.checkInTimestamp) / 3600000) * 100) / 100)
    : 0

  let earlyExit = false
  if (!existing.isFlexible && existing.shiftTypeId) {
    const st = (ws?.shiftTypes || []).find((s) => s.id === existing.shiftTypeId)
    const endMin = st ? parseHHmmToMinutes(st.endTime) : null
    if (endMin !== null) {
      const nowMin = now.getHours() * 60 + now.getMinutes()
      const grace = Math.max(0, Number(st?.earlyExitGraceMinutes || 0))
      if (nowMin < endMin - grace) {
        earlyExit = true
      }
    }
  }

  const updatedRecord: AttendanceRecord = {
    ...existing,
    checkOutTime: `${hh}:${mm}:${ss}`,
    checkOutTimestamp: nowTs,
    workingHours,
    earlyExit,
  }
  const { item, payload } = upsertShiftArrayItem(id, 'attendanceRecords', updatedRecord)
  res.json({ success: true, record: item, ...payload })
})

// ==========================================
// API Quản Lý Nghỉ Phép (Leave Management)
// ==========================================

type LeaveCollectionKey = 'leaveTypes' | 'leaveAllocations' | 'leaveApplications'

function extractLeavePayload(ws?: StoredWorkspace | null) {
  return {
    leaveTypes: ws?.leaveTypes || [],
    leaveAllocations: ws?.leaveAllocations || [],
    leaveApplications: ws?.leaveApplications || [],
  }
}

function saveAndBroadcastLeaveField(
  id: string,
  field: LeaveCollectionKey,
  nextList: any[]
) {
  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const targetId = ws?.id || active?.roomId || id

  const updated = updateWorkspace(targetId, { [field]: nextList })
  if (ws?.name && ws.name !== targetId) {
    updateWorkspace(ws.name, { [field]: nextList })
  }

  const payload = extractLeavePayload(updated || ({ ...ws, [field]: nextList } as StoredWorkspace))
  if (active && typeof active.broadcast === 'function') {
    active.broadcast('LEAVE_DATA_UPDATED', payload)
  }
  return payload
}

function upsertLeaveArrayItem<T extends { id: string }>(
  id: string,
  field: LeaveCollectionKey,
  item: T
) {
  const ws = getWorkspaceById(id)
  const current = ((ws && (ws[field] as T[])) || []).slice()
  const idx = current.findIndex((x) => x.id === item.id)
  if (idx >= 0) {
    current[idx] = item
  } else {
    current.push(item)
  }
  const payload = saveAndBroadcastLeaveField(id, field, current)
  return { item, payload }
}

function deleteLeaveArrayItem(id: string, field: LeaveCollectionKey, itemId: string) {
  const ws = getWorkspaceById(id)
  const current = ((ws && (ws[field] as Array<{ id: string }>)) || []).slice()
  const next = current.filter((x) => x.id !== itemId)
  return saveAndBroadcastLeaveField(id, field, next)
}

// GET /api/workspaces/:id/leave-data
app.get('/api/workspaces/:id/leave-data', (req, res) => {
  const { id } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  res.json({ success: true, ...extractLeavePayload(ws) })
})

// POST & DELETE Loại ngày nghỉ (Leave Types)
app.post('/api/workspaces/:id/leave-types', (req, res) => {
  const { id } = req.params
  const { id: itemId, name, code, isPaid, color, description } = req.body
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, message: 'Tên loại ngày nghỉ là bắt buộc' })
  }
  const trimmedName = String(name).trim()
  const dup = (ws.leaveTypes || []).find(
    (lt) => lt.id !== itemId && lt.name.trim().toLowerCase() === trimmedName.toLowerCase()
  )
  if (dup) {
    return res.status(409).json({ success: false, message: `Loại ngày nghỉ "${trimmedName}" đã tồn tại` })
  }
  const existing = itemId ? (ws.leaveTypes || []).find((lt) => lt.id === itemId) : undefined
  const leaveType: LeaveType = {
    id: itemId || `lt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    code: code ? String(code).trim().toUpperCase() : '',
    isPaid: isPaid !== false,
    color: color || '#10b981',
    description: description ? String(description).trim() : '',
    createdAt: existing?.createdAt || Date.now(),
  }
  const { item, payload } = upsertLeaveArrayItem(id, 'leaveTypes', leaveType)
  res.json({ success: true, leaveType: item, ...payload })
})

app.delete('/api/workspaces/:id/leave-types/:itemId', (req, res) => {
  const { id, itemId } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  const allocRef = (ws.leaveAllocations || []).find((a) => a.leaveTypeId === itemId)
  if (allocRef) {
    return res.status(409).json({
      success: false,
      message: 'Không thể xóa loại ngày nghỉ vì đang được sử dụng trong Thiết lập ngày nghỉ.',
    })
  }
  const appRef = (ws.leaveApplications || []).find((a) => a.leaveTypeId === itemId)
  if (appRef) {
    return res.status(409).json({
      success: false,
      message: 'Không thể xóa loại ngày nghỉ vì đã có đơn xin nghỉ phép sử dụng loại này.',
    })
  }
  const payload = deleteLeaveArrayItem(id, 'leaveTypes', itemId)
  res.json({ success: true, ...payload })
})

// POST & DELETE Thiết lập ngày nghỉ (Leave Allocations)
app.post('/api/workspaces/:id/leave-allocations', (req, res) => {
  const { id } = req.params
  const {
    id: itemId,
    companyId,
    companyName,
    departmentId,
    departmentName,
    leaveTypeId,
    leaveTypeName,
    totalDays,
    periodUnit,
    allowCarryForward,
    allowEncashment,
    fromDate,
    toDate,
    note,
  } = req.body
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  if (!leaveTypeId) {
    return res.status(400).json({ success: false, message: 'Vui lòng chọn loại ngày nghỉ' })
  }
  const lt = (ws.leaveTypes || []).find((x) => x.id === leaveTypeId)
  if (!lt) {
    return res.status(400).json({ success: false, message: 'Loại ngày nghỉ không tồn tại' })
  }
  if (!fromDate || !toDate || String(fromDate) > String(toDate)) {
    return res.status(400).json({ success: false, message: 'Khoảng thời gian áp dụng (Từ ngày - Đến ngày) không hợp lệ' })
  }
  const daysNum = Number(totalDays)
  if (!Number.isFinite(daysNum) || daysNum <= 0) {
    return res.status(400).json({ success: false, message: 'Số ngày nghỉ phải lớn hơn 0' })
  }
  const validUnits = ['week', 'month', 'quarter', 'year'] as const
  const normalizedUnit = validUnits.includes(periodUnit) ? periodUnit : 'year'
  const existing = itemId ? (ws.leaveAllocations || []).find((a) => a.id === itemId) : undefined
  const allocation: LeaveAllocation = {
    id: itemId || `la_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    companyId: companyId || undefined,
    companyName: companyName || undefined,
    departmentId: departmentId || undefined,
    departmentName: departmentName || undefined,
    leaveTypeId,
    leaveTypeName: leaveTypeName || lt.name,
    totalDays: daysNum,
    periodUnit: normalizedUnit,
    allowCarryForward: Boolean(allowCarryForward),
    allowEncashment: Boolean(allowEncashment),
    fromDate: String(fromDate),
    toDate: String(toDate),
    note: note ? String(note).trim() : '',
    createdAt: existing?.createdAt || Date.now(),
  }
  const { item, payload } = upsertLeaveArrayItem(id, 'leaveAllocations', allocation)
  res.json({ success: true, leaveAllocation: item, ...payload })
})

app.delete('/api/workspaces/:id/leave-allocations/:itemId', (req, res) => {
  const { id, itemId } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  const payload = deleteLeaveArrayItem(id, 'leaveAllocations', itemId)
  res.json({ success: true, ...payload })
})

// POST & DELETE Đơn xin nghỉ phép (Leave Applications)
app.post('/api/workspaces/:id/leave-applications', (req, res) => {
  const { id } = req.params
  const {
    id: itemId,
    userId,
    userName,
    companyId,
    departmentId,
    departmentName,
    leaveTypeId,
    leaveTypeName,
    fromDate,
    toDate,
    totalDays,
    reason,
  } = req.body
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  if (!userId || !String(userId).trim()) {
    return res.status(400).json({ success: false, message: 'Vui lòng chọn nhân viên xin nghỉ' })
  }
  if (!leaveTypeId) {
    return res.status(400).json({ success: false, message: 'Vui lòng chọn loại ngày nghỉ' })
  }
  const lt = (ws.leaveTypes || []).find((x) => x.id === leaveTypeId)
  if (!lt) {
    return res.status(400).json({ success: false, message: 'Loại ngày nghỉ không tồn tại' })
  }
  if (!fromDate || !toDate || String(fromDate) > String(toDate)) {
    return res.status(400).json({ success: false, message: 'Khoảng ngày nghỉ (Từ ngày - Đến ngày) không hợp lệ' })
  }
  const daysNum = Number(totalDays)
  if (!Number.isFinite(daysNum) || daysNum <= 0) {
    return res.status(400).json({ success: false, message: 'Số ngày nghỉ phải lớn hơn 0' })
  }
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập lý do xin nghỉ phép' })
  }
  const existing = itemId ? (ws.leaveApplications || []).find((a) => a.id === itemId) : undefined
  if (existing && existing.status !== 'Pending') {
    return res.status(409).json({
      success: false,
      message: 'Chỉ có thể chỉnh sửa đơn đang ở trạng thái Chờ duyệt.',
    })
  }
  const application: LeaveApplication = {
    id: itemId || `lapp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId: String(userId),
    userName: userName ? String(userName).trim() : 'Nhân viên',
    companyId: companyId || undefined,
    departmentId: departmentId || undefined,
    departmentName: departmentName || undefined,
    leaveTypeId,
    leaveTypeName: leaveTypeName || lt.name,
    fromDate: String(fromDate),
    toDate: String(toDate),
    totalDays: daysNum,
    reason: String(reason).trim(),
    status: existing?.status || 'Pending',
    approverId: existing?.approverId,
    approverName: existing?.approverName,
    approvalNote: existing?.approvalNote,
    approvedAt: existing?.approvedAt,
    createdAt: existing?.createdAt || Date.now(),
  }
  const { item, payload } = upsertLeaveArrayItem(id, 'leaveApplications', application)
  res.json({ success: true, leaveApplication: item, ...payload })
})

app.post('/api/workspaces/:id/leave-applications/:itemId/review', (req, res) => {
  const { id, itemId } = req.params
  const { status, approverId, approverName, approvalNote } = req.body
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  if (status !== 'Approved' && status !== 'Rejected' && status !== 'Pending') {
    return res.status(400).json({ success: false, message: 'Trạng thái duyệt không hợp lệ' })
  }
  const existing = (ws.leaveApplications || []).find((a) => a.id === itemId)
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn xin nghỉ phép' })
  }
  const updatedApp: LeaveApplication = {
    ...existing,
    status,
    approverId: approverId || existing.approverId,
    approverName: approverName || existing.approverName || 'Quản lý',
    approvalNote: approvalNote !== undefined ? String(approvalNote).trim() : existing.approvalNote,
    approvedAt: status === 'Pending' ? undefined : Date.now(),
  }
  const { item, payload } = upsertLeaveArrayItem(id, 'leaveApplications', updatedApp)
  res.json({ success: true, leaveApplication: item, ...payload })
})

app.delete('/api/workspaces/:id/leave-applications/:itemId', (req, res) => {
  const { id, itemId } = req.params
  const ws = getWorkspaceById(id)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại' })
  }
  const payload = deleteLeaveArrayItem(id, 'leaveApplications', itemId)
  res.json({ success: true, ...payload })
})

// API xóa Workspace lưu trữ
const deleteWorkspaceHandler = async (req: express.Request, res: express.Response) => {
  const { id } = req.params
  const name = (req.query.name as string) || (req.body && req.body.name)
  const requesterId =
    (req.query.requesterId as string) ||
    (req.body && req.body.requesterId) ||
    (req.body && req.body.ownerId)

  const ws = getWorkspaceById(id)
  const active = findActiveRoom(id)
  const currentOwner = ws?.ownerId || active?.metadata?.ownerId

  // Nếu workspace đã có chủ sở hữu và requesterId được cung cấp nhưng không khớp, từ chối xóa workspace gốc
  if (currentOwner && requesterId && currentOwner !== requesterId) {
    return res
      .status(403)
      .json({ success: false, message: 'Chỉ có chủ sở hữu mới có quyền xóa workspace này' })
  }

  const wsDeleteCheck = validateDeleteWorkspace(ws, getAllWorkspaces())
  if (!wsDeleteCheck.ok) {
    return res
      .status(wsDeleteCheck.statusCode || 409)
      .json({ success: false, message: wsDeleteCheck.message })
  }

  removeWorkspace(id)
  if (name) removeWorkspace(name)
  removeNotificationsForWorkspace(id)
  if (name) removeNotificationsForWorkspace(name)

  try {
    let room = findActiveRoom(id)
    if (!room && name) {
      room = findActiveRoom(name)
    }
    if (room) {
      if (typeof room.deleteRoom === 'function') {
        await room.deleteRoom()
      } else {
        room.autoDispose = true
        await room.disconnect()
      }
    } else {
      await matchMaker.remoteRoomCall(id, 'deleteRoom').catch(async () => {
        await matchMaker.remoteRoomCall(id, 'disconnect')
      })
    }
  } catch (err) {
    console.error('Error deleting workspace room:', err)
  }
  res.json({ success: true, message: 'Workspace deleted' })
}

app.delete('/api/workspaces/:id', deleteWorkspaceHandler)
app.post('/api/workspaces/:id/delete', deleteWorkspaceHandler)

// ==========================================
// DATABASE EXPLORER / ADMIN APIs
// Truy cập toàn bộ dữ liệu hệ thống (kể cả dữ liệu ẩn / mồ côi)
// ==========================================

const WORKSPACE_COLLECTION_KEYS = new Set([
  'users',
  'projects',
  'tasks',
  'issues',
  'documentTypes',
  'documents',
  'meetingRooms',
  'meetingBookings',
  'shiftTypes',
  'holidayTypes',
  'workShifts',
  'shiftAssignments',
  'attendanceRecords',
  'leaveTypes',
  'leaveAllocations',
  'leaveApplications',
  'rooms',
  'furnitures',
  'chatHistory',
  'pendingRequests',
  'sharedUsers',
])

function getSafeFileSize(filePath: string): number {
  try {
    return fs.existsSync(filePath) ? fs.statSync(filePath).size : 0
  } catch {
    return 0
  }
}

async function disconnectActiveRoomById(id: string) {
  try {
    const room = findActiveRoom(id)
    if (room && room.roomName !== RoomType.LOBBY) {
      room.autoDispose = true
      await room.disconnect()
    } else {
      await matchMaker.remoteRoomCall(id, 'disconnect').catch(() => {})
    }
  } catch (err) {
    console.warn('disconnectActiveRoomById warning:', err)
  }
}

async function disconnectAllCustomActiveRooms() {
  const allRooms = (matchMaker as any).rooms || {}
  const rooms = Object.values(allRooms) as any[]
  for (const r of rooms) {
    if (r && r.roomName !== RoomType.LOBBY && r.roomName !== RoomType.PUBLIC) {
      try {
        r.autoDispose = true
        await r.disconnect()
      } catch (err) {
        console.warn('Error disconnecting room during DB clear:', err)
      }
    }
  }
}

function broadcastWorkspaceLiveSync(ws: StoredWorkspace, collection: string) {
  const active = findActiveRoom(ws.id || ws.name)
  if (!active || typeof active.broadcast !== 'function') return

  if (collection === 'meetingRooms' || collection === 'meetingBookings') {
    active.broadcast('MEETING_DATA_UPDATED', {
      meetingRooms: ws.meetingRooms || [],
      meetingBookings: ws.meetingBookings || [],
    })
  } else if (
    collection === 'shiftTypes' ||
    collection === 'holidayTypes' ||
    collection === 'workShifts' ||
    collection === 'shiftAssignments' ||
    collection === 'attendanceRecords'
  ) {
    active.broadcast('SHIFT_DATA_UPDATED', {
      shiftTypes: ws.shiftTypes || [],
      holidayTypes: ws.holidayTypes || [],
      workShifts: ws.workShifts || [],
      shiftAssignments: ws.shiftAssignments || [],
      attendanceRecords: ws.attendanceRecords || [],
    })
  } else if (
    collection === 'leaveTypes' ||
    collection === 'leaveAllocations' ||
    collection === 'leaveApplications'
  ) {
    active.broadcast('LEAVE_DATA_UPDATED', {
      leaveTypes: ws.leaveTypes || [],
      leaveAllocations: ws.leaveAllocations || [],
      leaveApplications: ws.leaveApplications || [],
    })
  } else if (
    collection === 'users' ||
    collection === 'projects' ||
    collection === 'tasks' ||
    collection === 'issues' ||
    collection === 'documentTypes' ||
    collection === 'documents'
  ) {
    active.broadcast('CORE_DATA_UPDATED', {
      users: ws.users || [],
      projects: ws.projects || [],
      tasks: ws.tasks || [],
      issues: ws.issues || [],
      documentTypes: ws.documentTypes || [],
      documents: ws.documents || [],
    })
  }
}

// GET /api/database/overview: Lấy snapshot toàn bộ dữ liệu trong server
app.get('/api/database/overview', (_req, res) => {
  try {
    const rawWorkspaces = getAllWorkspaces()
    const workspaces = rawWorkspaces.map(sanitizeWorkspace)
    const companies = getAllCompanies()
    const users = getAllAccounts()
      .filter((a) => !a.isAdmin && a.phone !== 'admin' && a.uid !== 'usr_ADMIN')
      .map(sanitizeAccount)
    const notifications = getAllNotifications()

    const allRooms = (matchMaker as any).rooms || {}
    const activeRooms = Object.values(allRooms)
      .filter((r: any) => r && r.roomName !== RoomType.LOBBY)
      .map((r: any) => ({
        roomId: r.roomId,
        roomName: r.roomName,
        name: r.metadata?.name || r.roomName,
        description: r.metadata?.description || '',
        clients: typeof r.clients?.length === 'number' ? r.clients.length : 0,
        maxClients: r.maxClients || 0,
        ownerId: r.metadata?.ownerId || '',
        ownerName: r.metadata?.ownerName || '',
        shareMode: r.metadata?.shareMode || 'free',
        isParent: r.metadata?.isParent ?? true,
        parentWorkspaceId: r.metadata?.parentWorkspaceId || null,
        hasPassword: !!r.metadata?.hasPassword,
        inDatabase: r.roomName === RoomType.PUBLIC || Boolean(getWorkspaceById(r.roomId)),
      }))

    const hiddenWorkspaceCount = workspaces.filter(
      (w: any) => w.isParent === false || !!w.parentWorkspaceId || w.shareMode === 'ask' || w.hasPassword
    ).length

    res.json({
      success: true,
      workspaces,
      companies,
      users,
      notifications,
      activeRooms,
      stats: {
        workspaceCount: workspaces.length,
        hiddenWorkspaceCount,
        companyCount: companies.length,
        userCount: users.length,
        notificationCount: notifications.length,
        activeRoomCount: activeRooms.length,
        fileSizes: {
          workspacesBytes: getSafeFileSize(getWorkspaceStorageFilePath()),
          companiesBytes: getSafeFileSize(getCompanyStorageFilePath()),
          accountsBytes: getSafeFileSize(getAccountStorageFilePath()),
          notificationsBytes: getSafeFileSize(getNotificationStorageFilePath()),
        },
      },
    })
  } catch (err: any) {
    console.error('Error reading database overview:', err)
    res.status(500).json({ success: false, message: err.message || 'Lỗi đọc cơ sở dữ liệu' })
  }
})

// DELETE /api/database/workspaces/:id: Force xóa workspace cùng toàn bộ dữ liệu liên quan (workspace con, thông báo, phòng đang chạy)
app.delete('/api/database/workspaces/:id', async (req, res) => {
  const { id } = req.params
  const allWorkspaces = getAllWorkspaces()
  const ws = getWorkspaceById(id)

  const targetsToDelete = allWorkspaces.filter(
    (w) => w.id === id || w.name === id || w.parentWorkspaceId === id
  )
  const deletedIdSet = new Set<string>([id])
  targetsToDelete.forEach((w) => {
    if (w.id) deletedIdSet.add(w.id)
    if (w.name) deletedIdSet.add(w.name)
  })

  const remaining = allWorkspaces.filter(
    (w) => !deletedIdSet.has(w.id || '') && !deletedIdSet.has(w.name || '') && w.parentWorkspaceId !== id
  )
  replaceAllWorkspaces(remaining)

  for (const delId of deletedIdSet) {
    removeNotificationsForWorkspace(delId)
  }

  for (const delId of deletedIdSet) {
    try {
      const room = findActiveRoom(delId)
      if (room && room.roomName !== RoomType.LOBBY) {
        if (typeof room.broadcast === 'function') {
          room.broadcast('WORKSPACE_DELETED')
        }
        room.autoDispose = true
        await room.disconnect()
      }
    } catch (err) {
      console.warn('Force delete workspace room warning:', err)
    }
  }

  res.json({
    success: true,
    deletedWorkspaceIds: Array.from(deletedIdSet),
    message: 'Đã xóa Workspace và toàn bộ dữ liệu liên quan khỏi Database',
  })
})

// DELETE /api/database/workspaces/:workspaceId/items/:collection/:itemKey: Xóa 1 record con trong workspace
app.delete('/api/database/workspaces/:workspaceId/items/:collection/:itemKey', (req, res) => {
  const { workspaceId, collection } = req.params
  const itemKey = decodeURIComponent(req.params.itemKey)

  if (!WORKSPACE_COLLECTION_KEYS.has(collection)) {
    return res.status(400).json({ success: false, message: `Collection "${collection}" không hợp lệ` })
  }

  const ws = getWorkspaceById(workspaceId)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại trong Database' })
  }

  const currentArr = Array.isArray((ws as any)[collection]) ? [...(ws as any)[collection]] : []
  const nextArr = currentArr.filter((item: any, idx: number) => {
    if (collection === 'sharedUsers') {
      return String(idx) !== itemKey && String(item) !== itemKey
    }
    if (collection === 'meetingRooms') {
      return String(item?.roomId) !== itemKey && String(item?.id) !== itemKey && String(idx) !== itemKey
    }
    if (collection === 'pendingRequests') {
      return String(item?.userId) !== itemKey && String(item?.id) !== itemKey && String(idx) !== itemKey
    }
    const hasId = item && item.id !== undefined && item.id !== null
    if (hasId && String(item.id) === itemKey) return false
    return String(idx) !== itemKey
  })

  if (nextArr.length === currentArr.length) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy bản ghi cần xóa' })
  }

  const targetId = ws.id || ws.name
  const patch: Record<string, any> = { [collection]: nextArr }

  // Cascade-clean dữ liệu liên quan trong cùng workspace khi xóa từ Database Explorer
  if (collection === 'projects') {
    const validIds = new Set(nextArr.map((p: any) => p.id))
    patch.tasks = (ws.tasks || []).filter((t: any) => !t.projectId || validIds.has(t.projectId))
    patch.issues = (ws.issues || []).filter((i: any) => !i.projectId || validIds.has(i.projectId))
    patch.documents = (ws.documents || []).filter((d: any) => !d.projectId || validIds.has(d.projectId))
  } else if (collection === 'tasks') {
    const validIds = new Set(nextArr.map((t: any) => t.id))
    patch.issues = (ws.issues || []).map((i: any) =>
      i.taskId && !validIds.has(i.taskId) ? { ...i, taskId: undefined, taskTitle: undefined } : i
    )
  } else if (collection === 'documentTypes') {
    const validIds = new Set(nextArr.map((dt: any) => dt.id))
    patch.documents = (ws.documents || []).filter((d: any) => validIds.has(d.typeId))
  } else if (collection === 'shiftTypes') {
    const validIds = new Set(nextArr.map((st: any) => st.id))
    patch.workShifts = (ws.workShifts || []).filter((w: any) => w.isFlexible || validIds.has(w.shiftTypeId))
    patch.shiftAssignments = (ws.shiftAssignments || []).filter(
      (a: any) => a.isFlexible || validIds.has(a.shiftTypeId)
    )
  } else if (collection === 'workShifts') {
    const validIds = new Set(nextArr.map((w: any) => w.id))
    patch.shiftAssignments = (ws.shiftAssignments || []).filter(
      (a: any) => !a.workShiftId || validIds.has(a.workShiftId)
    )
  } else if (collection === 'shiftAssignments') {
    const validIds = new Set(nextArr.map((a: any) => a.id))
    patch.attendanceRecords = (ws.attendanceRecords || []).filter((r: any) => validIds.has(r.assignmentId))
  }

  const updated = updateWorkspace(targetId, patch as any)
  if (updated) {
    broadcastWorkspaceLiveSync(updated, collection)
    if (collection === 'shiftTypes' || collection === 'workShifts' || collection === 'shiftAssignments') {
      broadcastWorkspaceLiveSync(updated, 'attendanceRecords')
    }
  }

  res.json({ success: true, collection, count: nextArr.length })
})

// POST /api/database/workspaces/:workspaceId/items/:collection/clear: Xóa hết 1 collection con của workspace
app.post('/api/database/workspaces/:workspaceId/items/:collection/clear', (req, res) => {
  const { workspaceId, collection } = req.params
  if (!WORKSPACE_COLLECTION_KEYS.has(collection)) {
    return res.status(400).json({ success: false, message: `Collection "${collection}" không hợp lệ` })
  }

  const ws = getWorkspaceById(workspaceId)
  if (!ws) {
    return res.status(404).json({ success: false, message: 'Workspace không tồn tại trong Database' })
  }

  const targetId = ws.id || ws.name
  const patch: Record<string, any> = { [collection]: [] }

  if (collection === 'projects') {
    patch.tasks = (ws.tasks || []).filter((t: any) => !t.projectId)
    patch.issues = (ws.issues || []).filter((i: any) => !i.projectId)
    patch.documents = (ws.documents || []).filter((d: any) => !d.projectId)
  } else if (collection === 'tasks') {
    patch.issues = (ws.issues || []).map((i: any) => ({ ...i, taskId: undefined, taskTitle: undefined }))
  } else if (collection === 'documentTypes') {
    patch.documents = []
  } else if (collection === 'shiftTypes') {
    patch.workShifts = (ws.workShifts || []).filter((w: any) => w.isFlexible)
    patch.shiftAssignments = (ws.shiftAssignments || []).filter((a: any) => a.isFlexible)
  } else if (collection === 'workShifts') {
    patch.shiftAssignments = (ws.shiftAssignments || []).filter((a: any) => !a.workShiftId)
  } else if (collection === 'shiftAssignments') {
    patch.attendanceRecords = []
  }

  const updated = updateWorkspace(targetId, patch as any)
  if (updated) {
    broadcastWorkspaceLiveSync(updated, collection)
    if (collection === 'shiftTypes' || collection === 'workShifts' || collection === 'shiftAssignments') {
      broadcastWorkspaceLiveSync(updated, 'attendanceRecords')
    }
  }

  res.json({ success: true, collection, count: 0 })
})

// DELETE /api/database/companies/:id: Force xóa công ty & gỡ liên kết FK
app.delete('/api/database/companies/:id', (req, res) => {
  const { id } = req.params
  removeCompany(id)
  const updatedWs = getAllWorkspaces().map((w) => {
    if (w.companyId === id || w.company?.id === id) {
      return {
        ...w,
        companyId: '',
        companyName: '',
        departmentId: '',
        departmentName: '',
        company: w.company?.id === id ? undefined : w.company,
      }
    }
    return w
  })
  replaceAllWorkspaces(updatedWs)
  res.json({ success: true, message: 'Đã xóa công ty khỏi Database' })
})

// DELETE /api/database/users/:uid: Xóa 1 user khỏi accounts.json
app.delete('/api/database/users/:uid', (req, res) => {
  const { uid } = req.params
  const target = findAccountByUid(uid)
  if (target && (target.isAdmin || target.phone === 'admin')) {
    return res.status(403).json({ success: false, message: 'Không thể xóa tài khoản Admin mặc định' })
  }
  removeAccount(uid)
  res.json({ success: true, message: 'Đã xóa User khỏi Database' })
})

// DELETE /api/database/notifications/:id: Xóa 1 thông báo bất kỳ
app.delete('/api/database/notifications/:id', (req, res) => {
  const { id } = req.params
  removeNotification(id)
  res.json({ success: true, message: 'Đã xóa thông báo khỏi Database' })
})

// DELETE /api/database/active-rooms/:roomId: Ngắt kết nối 1 Colyseus room đang chạy trong RAM
app.delete('/api/database/active-rooms/:roomId', async (req, res) => {
  const { roomId } = req.params
  const room = findActiveRoom(roomId)
  if (room && room.roomName === RoomType.LOBBY) {
    return res.status(400).json({ success: false, message: 'Không thể ngắt phòng Lobby hệ thống' })
  }
  await disconnectActiveRoomById(roomId)
  res.json({ success: true, message: 'Đã ngắt phòng hoạt động' })
})

// POST /api/database/clear: Xóa hết theo từng bảng hoặc toàn bộ DB
app.post('/api/database/clear', async (req, res) => {
  const { target } = req.body || {}
  if (!['workspaces', 'companies', 'users', 'notifications', 'activeRooms', 'all'].includes(target)) {
    return res.status(400).json({ success: false, message: 'Target xóa hết không hợp lệ' })
  }

  try {
    if (target === 'activeRooms' || target === 'workspaces' || target === 'all') {
      await disconnectAllCustomActiveRooms()
    }

    if (target === 'workspaces' || target === 'all') {
      clearAllWorkspaces()
      clearAllNotifications()
    }

    if (target === 'users' || target === 'all') {
      clearAllAccounts()
    }

    if (target === 'companies' || target === 'all') {
      clearAllCompanies()
      if (target === 'companies') {
        const cleaned = getAllWorkspaces().map((w) => ({
          ...w,
          companyId: '',
          companyName: '',
          departmentId: '',
          departmentName: '',
        }))
        replaceAllWorkspaces(cleaned)
      }
    }

    if (target === 'notifications' || target === 'all') {
      clearAllNotifications()
    }

    res.json({ success: true, target, message: `Đã xóa hết dữ liệu (${target})` })
  } catch (err: any) {
    console.error('Error clearing database:', err)
    res.status(500).json({ success: false, message: err.message || 'Lỗi khi xóa hết dữ liệu' })
  }
})

const server = http.createServer(app)
const gameServer = new Server({
  server,
})

// register room handlers
gameServer.define(RoomType.LOBBY, LobbyRoom)
gameServer.define(RoomType.PUBLIC, SkyOffice, {
  name: 'Public Lobby',
  description: 'For making friends and familiarizing yourself with the controls',
  password: null,
  autoDispose: false,
})
gameServer.define(RoomType.CUSTOM, SkyOffice).enableRealtimeListing()

// register colyseus monitor AFTER registering your room handlers
app.use('/colyseus', monitor())

gameServer.listen(port)
console.log(`Listening on ws://localhost:${port}`)

// Tái tạo các Workspace đã lưu trữ trong Manage Workspace
const savedWorkspaces = getAllWorkspaces()
if (savedWorkspaces.length > 0) {
  console.log(`Found ${savedWorkspaces.length} saved workspaces. Restoring...`)
  savedWorkspaces.forEach(async (ws) => {
    try {
      await matchMaker.createRoom(RoomType.CUSTOM, {
        id: ws.id,
        name: ws.name,
        description: ws.description,
        password: ws.password,
        sizeType: ws.sizeType,
        width: ws.width,
        height: ws.height,
        ownerId: ws.ownerId,
        ownerName: ws.ownerName,
        shareMode: ws.shareMode || 'free',
        sharedUsers: ws.sharedUsers || [],
        companyId: ws.companyId,
        companyName: ws.companyName,
        departmentId: ws.departmentId,
        departmentName: ws.departmentName,
        requireLogin: ws.requireLogin,
        isParent: ws.isParent,
        parentWorkspaceId: ws.parentWorkspaceId,
        company: ws.company,
        users: ws.users,
        projects: ws.projects,
        tasks: ws.tasks,
        documentTypes: ws.documentTypes,
        documents: ws.documents,
        autoDispose: false,
      })
      console.log(`Restored persistent workspace: ${ws.name} (id=${ws.id})`)
    } catch (e) {
      console.error(`Failed to restore workspace ${ws.name}:`, e)
    }
  })
}
