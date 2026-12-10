import { WorkspaceCompany } from './companyStorage'
import {
  AttendanceRecord,
  DocumentType,
  HolidayType,
  MeetingBooking,
  MeetingRoomConfig,
  ShiftAssignment,
  ShiftType,
  StoredWorkspace,
  WorkShift,
  WorkspaceDocument,
  WorkspaceIssue,
  WorkspaceProject,
  WorkspaceTask,
  WorkspaceUser,
} from './workspaceStorage'

export interface IntegrityResult<T = undefined> {
  ok: boolean
  statusCode?: number
  message?: string
  data?: T
}

function fail<T = undefined>(message: string, statusCode = 409): IntegrityResult<T> {
  return { ok: false, statusCode, message }
}

function ok<T = undefined>(data?: T): IntegrityResult<T> {
  return { ok: true, data }
}

export function parseHHmmToMinutes(hhmm?: string): number | null {
  if (!hhmm || !hhmm.includes(':')) return null
  const [hStr, mStr] = hhmm.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

function getEffectiveFamilyWorkspaces(
  ws: StoredWorkspace | undefined,
  allWorkspaces: StoredWorkspace[]
): StoredWorkspace[] {
  if (!ws) return []
  const family: StoredWorkspace[] = [ws]
  if (ws.isParent === false && ws.parentWorkspaceId) {
    const parent = allWorkspaces.find((w) => w.id === ws.parentWorkspaceId)
    if (parent) family.push(parent)
  } else if (ws.isParent !== false) {
    allWorkspaces
      .filter((w) => w.parentWorkspaceId === ws.id)
      .forEach((c) => family.push(c))
  }
  return family
}

function getEffectiveProjects(ws: StoredWorkspace | undefined, allWorkspaces: StoredWorkspace[]): WorkspaceProject[] {
  const map = new Map<string, WorkspaceProject>()
  getEffectiveFamilyWorkspaces(ws, allWorkspaces).forEach((w) => {
    ;(w.projects || []).forEach((p) => map.set(p.id, p))
  })
  return Array.from(map.values())
}

function getEffectiveTasks(ws: StoredWorkspace | undefined, allWorkspaces: StoredWorkspace[]): WorkspaceTask[] {
  const map = new Map<string, WorkspaceTask>()
  getEffectiveFamilyWorkspaces(ws, allWorkspaces).forEach((w) => {
    ;(w.tasks || []).forEach((t) => map.set(t.id, t))
  })
  return Array.from(map.values())
}

function getEffectiveIssues(ws: StoredWorkspace | undefined, allWorkspaces: StoredWorkspace[]): WorkspaceIssue[] {
  const map = new Map<string, WorkspaceIssue>()
  getEffectiveFamilyWorkspaces(ws, allWorkspaces).forEach((w) => {
    ;(w.issues || []).forEach((i) => map.set(i.id, i))
  })
  return Array.from(map.values())
}

function getEffectiveDocTypes(ws: StoredWorkspace | undefined, allWorkspaces: StoredWorkspace[]): DocumentType[] {
  const map = new Map<string, DocumentType>()
  getEffectiveFamilyWorkspaces(ws, allWorkspaces).forEach((w) => {
    ;(w.documentTypes || []).forEach((dt) => map.set(dt.id, dt))
  })
  return Array.from(map.values())
}

function getEffectiveDocs(ws: StoredWorkspace | undefined, allWorkspaces: StoredWorkspace[]): WorkspaceDocument[] {
  const map = new Map<string, WorkspaceDocument>()
  getEffectiveFamilyWorkspaces(ws, allWorkspaces).forEach((w) => {
    ;(w.documents || []).forEach((d) => map.set(d.id, d))
  })
  return Array.from(map.values())
}

// ==========================================
// 1. COMPANY & DEPARTMENT PK-FK
// ==========================================

export function validateDeleteCompany(
  companyId: string,
  allWorkspaces: StoredWorkspace[]
): IntegrityResult {
  const refs = allWorkspaces.filter(
    (w) => w.companyId === companyId || w.company?.id === companyId
  )
  if (refs.length > 0) {
    return fail(
      `Không thể xóa công ty vì đang được sử dụng bởi ${refs.length} Workspace (${refs
        .map((r) => r.name)
        .slice(0, 3)
        .join(', ')}).`
    )
  }
  return ok()
}

export function validateSaveCompany(
  candidate: WorkspaceCompany,
  allCompanies: WorkspaceCompany[],
  allWorkspaces: StoredWorkspace[]
): IntegrityResult {
  if (!candidate.name || !candidate.name.trim()) {
    return fail('Tên công ty không được để trống.', 400)
  }
  const cleanName = candidate.name.trim().toLowerCase()
  const dupComp = allCompanies.find(
    (c) => c.id !== candidate.id && c.name.trim().toLowerCase() === cleanName
  )
  if (dupComp) {
    return fail(`Tên công ty "${candidate.name.trim()}" đã tồn tại!`, 400)
  }

  const deptIds = new Set<string>()
  const deptNames = new Set<string>()
  for (const d of candidate.departments || []) {
    if (!d.id || !d.name || !d.name.trim()) {
      return fail('Mỗi phòng ban phải có ID và tên hợp lệ.', 400)
    }
    if (deptIds.has(d.id)) {
      return fail(`Trùng mã phòng ban (PK): ${d.id}`, 400)
    }
    const dn = d.name.trim().toLowerCase()
    if (deptNames.has(dn)) {
      return fail(`Tên phòng ban "${d.name.trim()}" bị trùng trong công ty.`, 400)
    }
    deptIds.add(d.id)
    deptNames.add(dn)
  }

  // Kiểm tra không cho xóa phòng ban đang được Workspace, User hoặc Project tham chiếu
  const existingComp = allCompanies.find((c) => c.id === candidate.id)
  if (existingComp) {
    const removedDepts = (existingComp.departments || []).filter((d) => !deptIds.has(d.id))
    if (removedDepts.length > 0) {
      const compWorkspaces = allWorkspaces.filter(
        (w) => w.companyId === candidate.id || w.company?.id === candidate.id
      )
      for (const rem of removedDepts) {
        const wsRef = compWorkspaces.find((w) => w.departmentId === rem.id)
        if (wsRef) {
          return fail(
            `Không thể xóa phòng ban "${rem.name}" vì đang gắn với Workspace "${wsRef.name}".`
          )
        }
        for (const w of compWorkspaces) {
          const userRef = (w.users || []).find((u) => u.departmentId === rem.id)
          if (userRef) {
            return fail(
              `Không thể xóa phòng ban "${rem.name}" vì nhân viên "${userRef.name}" đang thuộc phòng ban này.`
            )
          }
          const projRef = (w.projects || []).find((p) => p.departmentId === rem.id)
          if (projRef) {
            return fail(
              `Không thể xóa phòng ban "${rem.name}" vì dự án "${projRef.name}" đang thuộc phòng ban này.`
            )
          }
        }
      }
    }
  }

  return ok()
}

// ==========================================
// 2. WORKSPACE PK-FK
// ==========================================

export function validateDeleteWorkspace(
  ws: StoredWorkspace | undefined,
  allWorkspaces: StoredWorkspace[]
): IntegrityResult {
  if (!ws || !ws.id) return ok()
  const children = allWorkspaces.filter((w) => w.parentWorkspaceId === ws.id)
  if (children.length > 0) {
    return fail(
      `Không thể xóa Workspace cha "${ws.name}" vì còn ${children.length} Workspace con phụ thuộc (${children
        .map((c) => c.name)
        .slice(0, 3)
        .join(', ')}). Hãy xóa các Workspace con trước.`
    )
  }
  return ok()
}

export function validateWorkspaceConfigUpdate(
  ws: StoredWorkspace | undefined,
  updates: { companyId?: string; departmentId?: string },
  allCompanies: WorkspaceCompany[]
): IntegrityResult {
  if (ws && ws.isParent === false && updates.companyId && ws.companyId && updates.companyId !== ws.companyId) {
    return fail(
      'Workspace con chỉ có 1 công ty được thiết lập từ ban đầu, không thể đổi sang công ty khác.',
      400
    )
  }

  const targetCompanyId = updates.companyId || ws?.companyId || ws?.company?.id
  const targetCompany = targetCompanyId
    ? allCompanies.find((c) => c.id === targetCompanyId)
    : undefined

  if (updates.companyId && !targetCompany) {
    return fail(`Công ty (${updates.companyId}) không tồn tại trong hệ thống.`, 400)
  }

  if (updates.departmentId) {
    const depts = targetCompany?.departments || ws?.company?.departments || []
    if (depts.length > 0 && !depts.some((d) => d.id === updates.departmentId)) {
      return fail(
        `Phòng ban (${updates.departmentId}) không thuộc công ty đang chọn.`,
        400
      )
    }
  }

  return ok()
}

// ==========================================
// 3. USER PK-FK
// ==========================================

export function checkUserReferences(
  ws: StoredWorkspace,
  userId: string,
  allWorkspaces: StoredWorkspace[]
): string | null {
  if (ws.ownerId && ws.ownerId === userId) {
    return 'người dùng là Chủ sở hữu Workspace'
  }
  const userObj = (ws.users || []).find((u) => u.id === userId)
  const userNameLower = userObj?.name?.trim().toLowerCase()

  const projects = getEffectiveProjects(ws, allWorkspaces)
  const projRef = projects.find(
    (p) =>
      p.managerId === userId ||
      (userNameLower && p.managerName && p.managerName.trim().toLowerCase() === userNameLower)
  )
  if (projRef) {
    return `đang quản lý dự án "${projRef.name}"`
  }

  const tasks = getEffectiveTasks(ws, allWorkspaces)
  const taskRef = tasks.find(
    (t) =>
      t.assigneeId === userId ||
      (userNameLower && t.assigneeName && t.assigneeName.trim().toLowerCase() === userNameLower)
  )
  if (taskRef) {
    return `đang phụ trách công việc "${taskRef.title}"`
  }

  const assignRef = (ws.shiftAssignments || []).find((a) => (a.userIds || []).includes(userId))
  if (assignRef) {
    return `đang được phân ca làm (${assignRef.startDate} → ${assignRef.endDate})`
  }

  const attRef = (ws.attendanceRecords || []).find((r) => r.userId === userId)
  if (attRef) {
    return `đã có dữ liệu chấm công (ngày ${attRef.date})`
  }

  const bookingRef = (ws.meetingBookings || []).find((b) => b.hostId === userId)
  if (bookingRef) {
    return `đang chủ trì lịch đặt phòng họp "${bookingRef.roomName}"`
  }

  return null
}

export function validateAndSyncUsers(
  ws: StoredWorkspace | undefined,
  nextUsers: WorkspaceUser[],
  allWorkspaces: StoredWorkspace[]
): IntegrityResult<{
  users: WorkspaceUser[]
  renamedUsers: Map<string, string>
}> {
  const seenIds = new Set<string>()
  const seenUsernames = new Set<string>()
  const validDeptIds = new Set((ws?.company?.departments || []).map((d) => d.id))

  const normalized: WorkspaceUser[] = []
  for (const u of nextUsers) {
    if (!u.id || !u.name || !u.name.trim() || !u.username || !u.username.trim()) {
      return fail('Mỗi người dùng phải có ID, họ tên và username hợp lệ.', 400)
    }
    if (seenIds.has(u.id)) {
      return fail(`Trùng mã người dùng (PK): ${u.id}`, 400)
    }
    const uname = u.username.trim().toLowerCase()
    if (seenUsernames.has(uname)) {
      return fail(`Username "${u.username.trim()}" đã tồn tại trong Workspace.`, 400)
    }
    if (u.departmentId && validDeptIds.size > 0 && !validDeptIds.has(u.departmentId)) {
      return fail(`Phòng ban của nhân viên "${u.name}" không tồn tại trong công ty.`, 400)
    }
    seenIds.add(u.id)
    seenUsernames.add(uname)
    normalized.push({
      ...u,
      name: u.name.trim(),
      username: u.username.trim(),
    })
  }

  // Kiểm tra các user bị xóa khỏi danh sách
  if (ws) {
    const nextIdSet = new Set(normalized.map((u) => u.id))
    for (const oldUser of ws.users || []) {
      if (!nextIdSet.has(oldUser.id)) {
        const reason = checkUserReferences(ws, oldUser.id, allWorkspaces)
        if (reason) {
          return fail(`Không thể xóa nhân viên "${oldUser.name}" vì ${reason}.`)
        }
      }
    }
  }

  const renamedUsers = new Map<string, string>()
  if (ws) {
    for (const nu of normalized) {
      const ou = (ws.users || []).find((x) => x.id === nu.id)
      if (ou && ou.name !== nu.name) {
        renamedUsers.set(nu.id, nu.name)
      }
    }
  }

  return ok({ users: normalized, renamedUsers })
}

// ==========================================
// 4. PROJECT & TASK PK-FK
// ==========================================

export function checkProjectReferences(
  ws: StoredWorkspace | undefined,
  projectId: string,
  allWorkspaces: StoredWorkspace[]
): string | null {
  const tasks = getEffectiveTasks(ws, allWorkspaces)
  const taskRef = tasks.find((t) => t.projectId === projectId)
  if (taskRef) {
    return `công việc "${taskRef.title}" đang thuộc dự án này`
  }

  const docs = getEffectiveDocs(ws, allWorkspaces)
  const docRef = docs.find((d) => d.projectId === projectId)
  if (docRef) {
    return `tài liệu "${docRef.title}" đang liên kết với dự án này`
  }

  const issues = getEffectiveIssues(ws, allWorkspaces)
  const issueRef = issues.find((i) => i.projectId === projectId)
  if (issueRef) {
    return `vấn đề (Issue) "${issueRef.title}" đang thuộc dự án này`
  }

  return null
}

export function checkTaskReferences(
  ws: StoredWorkspace | undefined,
  taskId: string,
  allWorkspaces: StoredWorkspace[]
): string | null {
  const issues = getEffectiveIssues(ws, allWorkspaces)
  const issueRef = issues.find((i) => i.taskId === taskId)
  if (issueRef) {
    return `vấn đề (Issue) "${issueRef.title}" đang liên kết với công việc này`
  }
  return null
}

export function validateAndSyncProjects(
  ws: StoredWorkspace | undefined,
  nextProjects: WorkspaceProject[],
  allWorkspaces: StoredWorkspace[]
): IntegrityResult<{
  projects: WorkspaceProject[]
  renamedProjects: Map<string, string>
}> {
  const seenIds = new Set<string>()
  const validDeptIds = new Set((ws?.company?.departments || []).map((d) => d.id))
  const wsUsers = ws?.users || []
  const targetCompId = ws?.companyId || ws?.company?.id || 'comp_voc'

  const normalized: WorkspaceProject[] = []
  for (const p of nextProjects) {
    if (!p.id || !p.name || !p.name.trim()) {
      return fail('Mỗi dự án phải có ID và tên dự án hợp lệ.', 400)
    }
    if (seenIds.has(p.id)) {
      return fail(`Trùng mã dự án (PK): ${p.id}`, 400)
    }
    if (p.startDate && p.endDate && p.startDate > p.endDate) {
      return fail(`Dự án "${p.name}": ngày bắt đầu không được lớn hơn ngày kết thúc.`, 400)
    }
    if (p.progress !== undefined && (p.progress < 0 || p.progress > 100)) {
      return fail(`Dự án "${p.name}": tiến độ phải nằm trong khoảng 0 - 100%.`, 400)
    }
    if (p.departmentId && validDeptIds.size > 0 && !validDeptIds.has(p.departmentId)) {
      return fail(`Dự án "${p.name}": phòng ban (${p.departmentId}) không tồn tại trong công ty.`, 400)
    }

    let managerId = p.managerId
    let managerName = p.managerName
    if (managerId && wsUsers.length > 0) {
      const u = wsUsers.find((usr) => usr.id === managerId)
      if (!u) {
        return fail(`Dự án "${p.name}": người quản lý (${managerId}) không tồn tại.`, 400)
      }
      managerName = u.name
    } else if (!managerId && managerName && wsUsers.length > 0) {
      const u = wsUsers.find((usr) => usr.name.toLowerCase() === managerName!.trim().toLowerCase())
      if (u) {
        managerId = u.id
        managerName = u.name
      }
    }

    seenIds.add(p.id)
    normalized.push({
      ...p,
      name: p.name.trim(),
      companyId: p.companyId || targetCompId,
      managerId,
      managerName,
    })
  }

  // Kiểm tra các dự án bị xóa
  if (ws) {
    const nextIdSet = new Set(normalized.map((p) => p.id))
    for (const oldProj of ws.projects || []) {
      if (!nextIdSet.has(oldProj.id)) {
        const reason = checkProjectReferences(ws, oldProj.id, allWorkspaces)
        if (reason) {
          return fail(`Không thể xóa dự án "${oldProj.name}" vì ${reason}.`)
        }
      }
    }
  }

  const renamedProjects = new Map<string, string>()
  if (ws) {
    for (const np of normalized) {
      const op = (ws.projects || []).find((x) => x.id === np.id)
      if (op && op.name !== np.name) {
        renamedProjects.set(np.id, np.name)
      }
    }
  }

  return ok({ projects: normalized, renamedProjects })
}

export function validateAndSyncTasks(
  ws: StoredWorkspace | undefined,
  nextTasks: WorkspaceTask[],
  allWorkspaces: StoredWorkspace[]
): IntegrityResult<WorkspaceTask[]> {
  const seenIds = new Set<string>()
  const effectiveProjects = getEffectiveProjects(ws, allWorkspaces)
  const wsUsers = ws?.users || []
  const targetCompId = ws?.companyId || ws?.company?.id || 'comp_voc'

  const normalized: WorkspaceTask[] = []
  for (const t of nextTasks) {
    if (!t.id || !t.title || !t.title.trim()) {
      return fail('Mỗi công việc phải có ID và tiêu đề hợp lệ.', 400)
    }
    if (seenIds.has(t.id)) {
      return fail(`Trùng mã công việc (PK): ${t.id}`, 400)
    }

    let projectName = t.projectName
    let companyId = t.companyId || targetCompId
    if (t.projectId) {
      const proj = effectiveProjects.find((p) => p.id === t.projectId)
      if (!proj) {
        return fail(`Công việc "${t.title}": dự án (${t.projectId}) không tồn tại.`, 400)
      }
      projectName = proj.name
      companyId = proj.companyId || companyId
    }

    let assigneeId = t.assigneeId
    let assigneeName = t.assigneeName
    if (assigneeId && wsUsers.length > 0) {
      const u = wsUsers.find((usr) => usr.id === assigneeId)
      if (!u) {
        return fail(`Công việc "${t.title}": người thực hiện (${assigneeId}) không tồn tại.`, 400)
      }
      assigneeName = u.name
    } else if (!assigneeId && assigneeName && wsUsers.length > 0) {
      const u = wsUsers.find((usr) => usr.name.toLowerCase() === assigneeName!.trim().toLowerCase())
      if (u) {
        assigneeId = u.id
        assigneeName = u.name
      }
    }

    seenIds.add(t.id)
    normalized.push({
      ...t,
      title: t.title.trim(),
      projectName,
      companyId,
      assigneeId,
      assigneeName,
      progress: t.status === 'Completed' ? 100 : t.progress ?? 0,
    })
  }

  // Kiểm tra các task bị xóa có đang bị Issue tham chiếu không
  if (ws) {
    const nextIdSet = new Set(normalized.map((t) => t.id))
    for (const oldTask of ws.tasks || []) {
      if (!nextIdSet.has(oldTask.id)) {
        const reason = checkTaskReferences(ws, oldTask.id, allWorkspaces)
        if (reason) {
          return fail(`Không thể xóa công việc "${oldTask.title}" vì ${reason}.`)
        }
      }
    }
  }

  return ok(normalized)
}

export function validateAndSyncIssues(
  ws: StoredWorkspace | undefined,
  nextIssues: WorkspaceIssue[],
  allWorkspaces: StoredWorkspace[]
): IntegrityResult<WorkspaceIssue[]> {
  const seenIds = new Set<string>()
  const effectiveProjects = getEffectiveProjects(ws, allWorkspaces)
  const effectiveTasks = getEffectiveTasks(ws, allWorkspaces)
  const wsUsers = ws?.users || []
  const targetCompId = ws?.companyId || ws?.company?.id || 'comp_voc'

  const normalized: WorkspaceIssue[] = []
  for (const iss of nextIssues) {
    if (!iss.id || !iss.title || !iss.title.trim()) {
      return fail('Mỗi Issue phải có ID và tiêu đề hợp lệ.', 400)
    }
    if (seenIds.has(iss.id)) {
      return fail(`Trùng mã Issue (PK): ${iss.id}`, 400)
    }

    let projectName = iss.projectName
    let companyId = iss.companyId || targetCompId
    if (iss.projectId) {
      const proj = effectiveProjects.find((p) => p.id === iss.projectId)
      if (!proj) {
        return fail(`Issue "${iss.title}": dự án (${iss.projectId}) không tồn tại.`, 400)
      }
      projectName = proj.name
      companyId = proj.companyId || companyId
    }

    let taskTitle = iss.taskTitle
    if (iss.taskId) {
      const task = effectiveTasks.find((t) => t.id === iss.taskId)
      if (!task) {
        return fail(`Issue "${iss.title}": công việc (${iss.taskId}) không tồn tại.`, 400)
      }
      if (iss.projectId && task.projectId && task.projectId !== iss.projectId) {
        return fail(`Issue "${iss.title}": công việc "${task.title}" không thuộc dự án đã chọn.`, 400)
      }
      taskTitle = task.title
    }

    let assigneeId = iss.assigneeId
    let assigneeName = iss.assigneeName
    if (assigneeId && wsUsers.length > 0) {
      const u = wsUsers.find((usr) => usr.id === assigneeId)
      if (!u) {
        return fail(`Issue "${iss.title}": người xử lý (${assigneeId}) không tồn tại.`, 400)
      }
      assigneeName = u.name
    }

    let reporterId = iss.reporterId
    let reporterName = iss.reporterName
    if (reporterId && wsUsers.length > 0) {
      const u = wsUsers.find((usr) => usr.id === reporterId)
      if (!u) {
        return fail(`Issue "${iss.title}": người báo cáo (${reporterId}) không tồn tại.`, 400)
      }
      reporterName = u.name
    }

    seenIds.add(iss.id)
    normalized.push({
      ...iss,
      title: iss.title.trim(),
      projectName,
      taskTitle,
      companyId,
      assigneeId,
      assigneeName,
      reporterId,
      reporterName,
    })
  }

  return ok(normalized)
}

// ==========================================
// 5. DOCUMENT TYPE & DOCUMENT PK-FK
// ==========================================

export function checkDocTypeReferences(
  ws: StoredWorkspace | undefined,
  typeId: string,
  allWorkspaces: StoredWorkspace[]
): string | null {
  const docs = getEffectiveDocs(ws, allWorkspaces)
  const docRef = docs.find((d) => d.typeId === typeId)
  if (docRef) {
    return `tài liệu "${docRef.title}" đang sử dụng loại tài liệu này`
  }
  return null
}

export function validateAndSyncDocumentTypes(
  ws: StoredWorkspace | undefined,
  nextTypes: DocumentType[],
  allWorkspaces: StoredWorkspace[]
): IntegrityResult<{
  documentTypes: DocumentType[]
  renamedTypes: Map<string, string>
}> {
  const seenIds = new Set<string>()
  const seenNames = new Set<string>()
  const targetCompId = ws?.companyId || ws?.company?.id || 'comp_voc'

  const normalized: DocumentType[] = []
  for (const dt of nextTypes) {
    if (!dt.id || !dt.name || !dt.name.trim()) {
      return fail('Mỗi loại tài liệu phải có ID và tên hợp lệ.', 400)
    }
    if (seenIds.has(dt.id)) {
      return fail(`Trùng mã loại tài liệu (PK): ${dt.id}`, 400)
    }
    const cleanName = dt.name.trim().toLowerCase()
    if (seenNames.has(cleanName)) {
      return fail(`Tên loại tài liệu "${dt.name.trim()}" bị trùng lặp.`, 400)
    }
    seenIds.add(dt.id)
    seenNames.add(cleanName)
    normalized.push({
      ...dt,
      name: dt.name.trim(),
      companyId: dt.companyId || targetCompId,
    })
  }

  if (ws) {
    const nextIdSet = new Set(normalized.map((t) => t.id))
    for (const oldType of ws.documentTypes || []) {
      if (!nextIdSet.has(oldType.id)) {
        const reason = checkDocTypeReferences(ws, oldType.id, allWorkspaces)
        if (reason) {
          return fail(`Không thể xóa loại tài liệu "${oldType.name}" vì ${reason}.`)
        }
      }
    }
  }

  const renamedTypes = new Map<string, string>()
  if (ws) {
    for (const nt of normalized) {
      const ot = (ws.documentTypes || []).find((x) => x.id === nt.id)
      if (ot && ot.name !== nt.name) {
        renamedTypes.set(nt.id, nt.name)
      }
    }
  }

  return ok({ documentTypes: normalized, renamedTypes })
}

export function validateAndSyncDocuments(
  ws: StoredWorkspace | undefined,
  nextDocs: WorkspaceDocument[],
  allWorkspaces: StoredWorkspace[]
): IntegrityResult<WorkspaceDocument[]> {
  const seenIds = new Set<string>()
  const effectiveTypes = getEffectiveDocTypes(ws, allWorkspaces)
  const effectiveProjects = getEffectiveProjects(ws, allWorkspaces)
  const targetCompId = ws?.companyId || ws?.company?.id || 'comp_voc'

  const normalized: WorkspaceDocument[] = []
  for (const d of nextDocs) {
    if (!d.id || !d.title || !d.title.trim()) {
      return fail('Mỗi tài liệu phải có ID và tiêu đề hợp lệ.', 400)
    }
    if (seenIds.has(d.id)) {
      return fail(`Trùng mã tài liệu (PK): ${d.id}`, 400)
    }
    const docType = effectiveTypes.find((t) => t.id === d.typeId)
    if (!docType) {
      return fail(`Tài liệu "${d.title}": loại tài liệu (${d.typeId}) không tồn tại.`, 400)
    }

    let projectName = d.projectName
    if (d.projectId) {
      const proj = effectiveProjects.find((p) => p.id === d.projectId)
      if (!proj) {
        return fail(`Tài liệu "${d.title}": dự án (${d.projectId}) không tồn tại.`, 400)
      }
      projectName = proj.name
    }

    seenIds.add(d.id)
    normalized.push({
      ...d,
      title: d.title.trim(),
      typeName: docType.name,
      projectName,
      companyId: d.companyId || targetCompId,
    })
  }

  return ok(normalized)
}

// ==========================================
// 6. MEETING ROOMS & BOOKINGS PK-FK
// ==========================================

export function validateMeetingRoomsConfig(
  ws: StoredWorkspace | undefined,
  configs: MeetingRoomConfig[]
): IntegrityResult<MeetingRoomConfig[]> {
  const now = Date.now()
  const bookings = ws?.meetingBookings || []

  for (const cfg of configs) {
    if (!cfg.roomId) {
      return fail('Cấu hình phòng họp thiếu roomId.', 400)
    }
    const maxUsers = Number(cfg.maxUsers)
    if (isNaN(maxUsers) || maxUsers < 1) {
      return fail(`Phòng "${cfg.roomName}": số lượng người tối đa phải từ 1 trở lên.`, 400)
    }
    const conflictingBooking = bookings.find(
      (b) => b.roomId === cfg.roomId && b.endTimestamp > now && (b.participants?.length || 0) > maxUsers
    )
    if (conflictingBooking) {
      return fail(
        `Không thể giảm sức chứa phòng "${cfg.roomName}" xuống ${maxUsers} vì lịch họp "${conflictingBooking.reason}" (${conflictingBooking.date}) đã có ${conflictingBooking.participants.length} người tham gia.`
      )
    }
  }
  return ok(configs)
}

export function validateMeetingBookingPayload(
  ws: StoredWorkspace | undefined,
  candidate: {
    roomId: string
    startTimestamp: number
    endTimestamp: number
    participants?: string[]
  },
  excludeBookingId?: string
): IntegrityResult {
  if (!candidate.roomId) {
    return fail('Vui lòng chọn phòng họp.', 400)
  }
  if (candidate.startTimestamp >= candidate.endTimestamp) {
    return fail('Thời gian bắt đầu phải sớm hơn thời gian kết thúc.', 400)
  }

  // Nếu workspace đã lưu rooms trên bản đồ, kiểm tra phòng họp tồn tại
  if (ws && Array.isArray(ws.rooms) && ws.rooms.length > 0) {
    const roomExists = ws.rooms.some((r) => r.id === candidate.roomId)
    if (!roomExists) {
      return fail('Phòng họp được chọn không còn tồn tại trên bản đồ Workspace.', 400)
    }
  }

  const currentBookings = ws?.meetingBookings || []
  const overlap = currentBookings.find(
    (b) =>
      b.id !== excludeBookingId &&
      b.roomId === candidate.roomId &&
      candidate.startTimestamp < b.endTimestamp &&
      candidate.endTimestamp > b.startTimestamp
  )
  if (overlap) {
    return fail(
      `Khoảng thời gian này đã có cuộc họp khác (${overlap.startTime} - ${overlap.endTime})! Vui lòng chọn khung giờ khác.`,
      400
    )
  }

  const roomCfg = (ws?.meetingRooms || []).find((r) => r.roomId === candidate.roomId)
  const participantCount = Array.isArray(candidate.participants) ? candidate.participants.length : 0
  if (roomCfg && roomCfg.maxUsers > 0 && participantCount > roomCfg.maxUsers) {
    return fail(
      `Số người tham gia (${participantCount}) vượt quá sức chứa tối đa của phòng (${roomCfg.maxUsers} người).`,
      400
    )
  }

  return ok()
}

// ==========================================
// 7. SHIFTS & ATTENDANCE PK-FK
// ==========================================

function doShiftTimeWindowsOverlap(
  aFlexible: boolean,
  aShiftType: ShiftType | undefined,
  bFlexible: boolean,
  bShiftType: ShiftType | undefined
): boolean {
  if (aFlexible || bFlexible) return true
  if (!aShiftType || !bShiftType) return true
  const aStart = parseHHmmToMinutes(aShiftType.startTime)
  const aEnd = parseHHmmToMinutes(aShiftType.endTime)
  const bStart = parseHHmmToMinutes(bShiftType.startTime)
  const bEnd = parseHHmmToMinutes(bShiftType.endTime)
  if (aStart === null || aEnd === null || bStart === null || bEnd === null) return true
  return aStart < bEnd && aEnd > bStart
}

function checkAssignmentOverlapConflicts(
  candidate: ShiftAssignment,
  otherAssignments: ShiftAssignment[],
  shiftTypes: ShiftType[],
  workShifts: WorkShift[]
): string | null {
  const candWorkShift = candidate.workShiftId
    ? workShifts.find((w) => w.id === candidate.workShiftId)
    : undefined
  const candFlexible = candWorkShift ? candWorkShift.isFlexible : candidate.isFlexible
  const candShiftTypeId = candWorkShift ? candWorkShift.shiftTypeId : candidate.shiftTypeId
  const candShiftType = !candFlexible && candShiftTypeId
    ? shiftTypes.find((st) => st.id === candShiftTypeId)
    : undefined
  const candDays = new Set(
    candWorkShift?.workingDays?.length ? candWorkShift.workingDays : candidate.workingDays
  )

  for (const other of otherAssignments) {
    if (other.id === candidate.id) continue
    // Kiểm tra có chung userId không
    const sharedUserIds = (candidate.userIds || []).filter((uid) =>
      (other.userIds || []).includes(uid)
    )
    if (sharedUserIds.length === 0) continue

    // Kiểm tra giao khoảng ngày hiệu lực
    if (candidate.startDate > other.endDate || candidate.endDate < other.startDate) continue

    // Kiểm tra giao ngày làm trong tuần
    const otherWorkShift = other.workShiftId
      ? workShifts.find((w) => w.id === other.workShiftId)
      : undefined
    const otherDays = otherWorkShift?.workingDays?.length
      ? otherWorkShift.workingDays
      : other.workingDays
    const hasCommonWeekday = otherDays.some((d) => candDays.has(d))
    if (!hasCommonWeekday) continue

    // Kiểm tra giao khung giờ làm việc
    const otherFlexible = otherWorkShift ? otherWorkShift.isFlexible : other.isFlexible
    const otherShiftTypeId = otherWorkShift ? otherWorkShift.shiftTypeId : other.shiftTypeId
    const otherShiftType = !otherFlexible && otherShiftTypeId
      ? shiftTypes.find((st) => st.id === otherShiftTypeId)
      : undefined

    if (doShiftTimeWindowsOverlap(candFlexible, candShiftType, otherFlexible, otherShiftType)) {
      const uid = sharedUserIds[0]
      const idx = (candidate.userIds || []).indexOf(uid)
      const uName = candidate.userNames?.[idx] || uid
      return `Nhân viên "${uName}" bị trùng lịch với phân ca khác (${other.startDate} → ${other.endDate}).`
    }
  }
  return null
}

export function validateSaveShiftType(
  ws: StoredWorkspace | undefined,
  candidate: ShiftType
): IntegrityResult {
  if (!candidate.name || !candidate.name.trim()) {
    return fail('Tên loại ca làm là bắt buộc.', 400)
  }
  const startMin = parseHHmmToMinutes(candidate.startTime)
  const endMin = parseHHmmToMinutes(candidate.endTime)
  if (startMin === null || endMin === null || startMin >= endMin) {
    return fail('Thời gian bắt đầu phải sớm hơn thời gian kết thúc.', 400)
  }

  const shiftTypes = (ws?.shiftTypes || []).slice()
  const dup = shiftTypes.find(
    (s) => s.id !== candidate.id && s.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()
  )
  if (dup) {
    return fail(`Tên loại ca làm "${candidate.name.trim()}" đã tồn tại.`, 400)
  }
  if (
    candidate.defaultHolidayTypeId &&
    !(ws?.holidayTypes || []).some((h) => h.id === candidate.defaultHolidayTypeId)
  ) {
    return fail('Bộ ngày nghỉ mặc định được chọn không tồn tại.', 400)
  }

  // Nếu đang sửa ShiftType đã gán cho các phân ca, kiểm tra không gây trùng giờ giữa các phân ca của cùng nhân viên
  const updatedShiftTypes = shiftTypes.some((s) => s.id === candidate.id)
    ? shiftTypes.map((s) => (s.id === candidate.id ? candidate : s))
    : [...shiftTypes, candidate]

  const assignments = ws?.shiftAssignments || []
  const workShifts = ws?.workShifts || []
  for (const sa of assignments) {
    const conflict = checkAssignmentOverlapConflicts(sa, assignments, updatedShiftTypes, workShifts)
    if (conflict) {
      return fail(`Không thể cập nhật giờ ca làm vì gây mâu thuẫn: ${conflict}`)
    }
  }

  return ok()
}

export function validateDeleteShiftType(
  ws: StoredWorkspace | undefined,
  shiftTypeId: string
): IntegrityResult {
  const wsRef = (ws?.workShifts || []).find((w) => !w.isFlexible && w.shiftTypeId === shiftTypeId)
  if (wsRef) {
    return fail(`Không thể xóa loại ca làm vì đang được sử dụng bởi ca làm "${wsRef.name}".`)
  }
  const saRef = (ws?.shiftAssignments || []).find((a) => !a.isFlexible && a.shiftTypeId === shiftTypeId)
  if (saRef) {
    return fail(`Không thể xóa loại ca làm vì đang được gán trong phân ca (${saRef.startDate} → ${saRef.endDate}).`)
  }
  const attRef = (ws?.attendanceRecords || []).find((r) => r.shiftTypeId === shiftTypeId)
  if (attRef) {
    return fail(`Không thể xóa loại ca làm vì đã có lịch sử chấm công (ngày ${attRef.date}).`)
  }
  return ok()
}

export function validateSaveHolidayType(
  ws: StoredWorkspace | undefined,
  candidate: HolidayType
): IntegrityResult {
  if (!candidate.name || !candidate.name.trim()) {
    return fail('Tên loại ngày nghỉ là bắt buộc.', 400)
  }
  const holidayTypes = ws?.holidayTypes || []
  const dup = holidayTypes.find(
    (h) => h.id !== candidate.id && h.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()
  )
  if (dup) {
    return fail(`Tên loại ngày nghỉ "${candidate.name.trim()}" đã tồn tại.`, 400)
  }

  // Nếu sửa bộ ngày nghỉ đang gắn với phân ca đã có bản ghi chấm công, không được đánh dấu ngày đã chấm công là ngày nghỉ
  const dateSet = new Set(candidate.dates || [])
  const workShiftIdsUsingHoliday = new Set(
    (ws?.workShifts || []).filter((w) => w.holidayTypeId === candidate.id).map((w) => w.id)
  )
  const assignmentIdsUsingHoliday = new Set(
    (ws?.shiftAssignments || [])
      .filter(
        (a) =>
          a.holidayTypeId === candidate.id ||
          (a.workShiftId && workShiftIdsUsingHoliday.has(a.workShiftId))
      )
      .map((a) => a.id)
  )

  const conflictingAtt = (ws?.attendanceRecords || []).find(
    (r) => assignmentIdsUsingHoliday.has(r.assignmentId) && dateSet.has(r.date)
  )
  if (conflictingAtt) {
    return fail(
      `Không thể thêm ngày ${conflictingAtt.date} vào danh sách ngày nghỉ vì nhân viên "${conflictingAtt.userName}" đã chấm công vào ngày này.`
    )
  }

  return ok()
}

export function validateDeleteHolidayType(
  ws: StoredWorkspace | undefined,
  holidayTypeId: string
): IntegrityResult {
  const wsRef = (ws?.workShifts || []).find((w) => w.holidayTypeId === holidayTypeId)
  if (wsRef) {
    return fail(`Không thể xóa loại ngày nghỉ vì đang gắn với ca làm "${wsRef.name}".`)
  }
  const saRef = (ws?.shiftAssignments || []).find((a) => a.holidayTypeId === holidayTypeId)
  if (saRef) {
    return fail(`Không thể xóa loại ngày nghỉ vì đang gắn với phân ca (${saRef.startDate} → ${saRef.endDate}).`)
  }
  return ok()
}

export function validateSaveWorkShift(
  ws: StoredWorkspace | undefined,
  candidate: WorkShift
): IntegrityResult {
  if (!candidate.name || !candidate.name.trim()) {
    return fail('Tên ca làm là bắt buộc.', 400)
  }
  if (!Array.isArray(candidate.workingDays) || candidate.workingDays.length === 0) {
    return fail('Vui lòng chọn ít nhất 1 ngày làm trong tuần.', 400)
  }
  const shiftTypes = ws?.shiftTypes || []
  const holidayTypes = ws?.holidayTypes || []

  if (!candidate.isFlexible) {
    if (!candidate.shiftTypeId || !shiftTypes.some((s) => s.id === candidate.shiftTypeId)) {
      return fail('Loại ca làm được chọn không tồn tại.', 400)
    }
  }
  if (candidate.holidayTypeId && !holidayTypes.some((h) => h.id === candidate.holidayTypeId)) {
    return fail('Loại ngày nghỉ được chọn không tồn tại.', 400)
  }

  const workShifts = (ws?.workShifts || []).slice()
  const dup = workShifts.find(
    (w) => w.id !== candidate.id && w.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()
  )
  if (dup) {
    return fail(`Tên ca làm "${candidate.name.trim()}" đã tồn tại.`, 400)
  }

  // Nếu sửa Ca làm đã có chấm công: không được loại bỏ thứ trong tuần hoặc thêm ngày nghỉ mâu thuẫn với AttendanceRecord
  const relatedAssignments = (ws?.shiftAssignments || []).filter((a) => a.workShiftId === candidate.id)
  if (relatedAssignments.length > 0) {
    const relIds = new Set(relatedAssignments.map((a) => a.id))
    const hol = candidate.holidayTypeId
      ? holidayTypes.find((h) => h.id === candidate.holidayTypeId)
      : undefined
    const holDates = new Set(hol?.dates || [])

    for (const rec of ws?.attendanceRecords || []) {
      if (!relIds.has(rec.assignmentId)) continue
      const [y, m, d] = rec.date.split('-').map(Number)
      const wd = new Date(y, m - 1, d).getDay()
      if (!candidate.workingDays.includes(wd)) {
        return fail(
          `Không thể bỏ ngày làm trong tuần vì nhân viên "${rec.userName}" đã chấm công vào ngày ${rec.date}.`
        )
      }
      if (holDates.has(rec.date)) {
        return fail(
          `Không thể gán loại ngày nghỉ chứa ngày ${rec.date} vì nhân viên "${rec.userName}" đã chấm công ngày này.`
        )
      }
    }

    // Kiểm tra việc sửa ca làm không gây trùng lịch giữa các phân ca của cùng một nhân viên
    const updatedWorkShifts = workShifts.some((w) => w.id === candidate.id)
      ? workShifts.map((w) => (w.id === candidate.id ? candidate : w))
      : [...workShifts, candidate]
    const allAssignments = ws?.shiftAssignments || []
    for (const sa of relatedAssignments) {
      const conflict = checkAssignmentOverlapConflicts(sa, allAssignments, shiftTypes, updatedWorkShifts)
      if (conflict) {
        return fail(`Không thể cập nhật ca làm vì gây trùng lịch: ${conflict}`)
      }
    }
  }

  return ok()
}

export function validateDeleteWorkShift(
  ws: StoredWorkspace | undefined,
  workShiftId: string
): IntegrityResult {
  const saRef = (ws?.shiftAssignments || []).find((a) => a.workShiftId === workShiftId)
  if (saRef) {
    return fail(`Không thể xóa ca làm vì đang được gán trong phân ca (${saRef.startDate} → ${saRef.endDate}).`)
  }
  const attRef = (ws?.attendanceRecords || []).find((r) => r.workShiftId === workShiftId)
  if (attRef) {
    return fail(`Không thể xóa ca làm vì đã có lịch sử chấm công (ngày ${attRef.date}).`)
  }
  return ok()
}

export function validateSaveShiftAssignment(
  ws: StoredWorkspace | undefined,
  candidate: ShiftAssignment
): IntegrityResult<ShiftAssignment> {
  if (!Array.isArray(candidate.userIds) || candidate.userIds.length === 0) {
    return fail('Vui lòng chọn ít nhất một nhân viên.', 400)
  }
  if (!candidate.startDate || !candidate.endDate || candidate.startDate > candidate.endDate) {
    return fail('Thời gian phân ca (Start - End) không hợp lệ.', 400)
  }
  const workShifts = ws?.workShifts || []
  const shiftTypes = ws?.shiftTypes || []
  const linkedShift = candidate.workShiftId
    ? workShifts.find((w) => w.id === candidate.workShiftId)
    : undefined
  if (!linkedShift) {
    return fail('Vui lòng chọn ca làm hợp lệ.', 400)
  }

  // Kiểm tra userIds hợp lệ
  const wsUsers = ws?.users || []
  const resolvedNames: string[] = []
  for (let i = 0; i < candidate.userIds.length; i++) {
    const uid = candidate.userIds[i]
    const u = wsUsers.find((usr) => usr.id === uid)
    if (u) {
      resolvedNames.push(u.name)
    } else if (ws?.ownerId && uid === ws.ownerId) {
      resolvedNames.push(ws.ownerName || candidate.userNames?.[i] || uid)
    } else if (wsUsers.length === 0) {
      resolvedNames.push(candidate.userNames?.[i] || uid)
    } else {
      return fail(`Nhân viên (${uid}) không tồn tại trong danh sách thành viên Workspace.`, 400)
    }
  }

  const normalized: ShiftAssignment = {
    ...candidate,
    userIds: Array.from(new Set(candidate.userIds)),
    userNames: resolvedNames,
    workShiftId: linkedShift.id,
    isFlexible: Boolean(linkedShift.isFlexible),
    shiftTypeId: linkedShift.isFlexible ? undefined : linkedShift.shiftTypeId,
    holidayTypeId: linkedShift.holidayTypeId || undefined,
    workingDays: Array.isArray(linkedShift.workingDays) ? linkedShift.workingDays.map(Number) : [1, 2, 3, 4, 5],
  }

  // Nếu đang sửa phân ca đã có bản ghi chấm công: không được gỡ user đã chấm công hoặc thu hẹp ngày làm mất bản ghi chấm công
  const existingAtts = (ws?.attendanceRecords || []).filter((r) => r.assignmentId === normalized.id)
  for (const rec of existingAtts) {
    if (!normalized.userIds.includes(rec.userId)) {
      return fail(
        `Không thể bỏ nhân viên "${rec.userName}" khỏi phân ca này vì đã có dữ liệu chấm công (ngày ${rec.date}).`
      )
    }
    if (rec.date < normalized.startDate || rec.date > normalized.endDate) {
      return fail(
        `Không thể thu hẹp thời gian phân ca vì nhân viên "${rec.userName}" đã chấm công vào ngày ${rec.date}.`
      )
    }
  }

  // Kiểm tra trùng lịch với các phân ca khác của cùng nhân viên
  const overlapErr = checkAssignmentOverlapConflicts(
    normalized,
    ws?.shiftAssignments || [],
    shiftTypes,
    workShifts
  )
  if (overlapErr) {
    return fail(overlapErr)
  }

  return ok(normalized)
}

export function validateDeleteShiftAssignment(
  ws: StoredWorkspace | undefined,
  assignmentId: string
): IntegrityResult {
  const attRef = (ws?.attendanceRecords || []).find((r) => r.assignmentId === assignmentId)
  if (attRef) {
    return fail(
      `Không thể xóa phân ca vì nhân viên "${attRef.userName}" đã chấm công trong phân ca này (ngày ${attRef.date}).`
    )
  }
  return ok()
}

export function validateAttendanceCheckIn(
  ws: StoredWorkspace | undefined,
  params: { userId: string; userName?: string; assignmentId: string; date: string; now?: Date }
): IntegrityResult<{
  resolvedUserId: string
  workShiftId?: string
  shiftTypeId?: string
  shiftName: string
  isFlexible: boolean
  lateEntry: boolean
  status: 'Present' | 'Late'
}> {
  const now = params.now || new Date()
  const assignment = (ws?.shiftAssignments || []).find((a) => a.id === params.assignmentId)
  if (!assignment) {
    return fail('Phân ca làm không tồn tại.', 400)
  }
  if (assignment.status === 'Inactive') {
    return fail('Phân ca làm này đang ở trạng thái Ngưng hoạt động (Inactive).', 400)
  }

  let resolvedUserId = params.userId
  if (!assignment.userIds.includes(params.userId)) {
    const cleanName = (params.userName || '').trim().toLowerCase()
    const matchedUser = cleanName
      ? (ws?.users || []).find(
          (u) =>
            assignment.userIds.includes(u.id) &&
            ((u.name && u.name.trim().toLowerCase() === cleanName) ||
              (u.username && u.username.trim().toLowerCase() === cleanName))
        )
      : undefined
    if (matchedUser) {
      resolvedUserId = matchedUser.id
    } else {
      return fail('Bạn không thuộc danh sách nhân viên của phân ca này.', 403)
    }
  }
  if (params.date < assignment.startDate || params.date > assignment.endDate) {
    return fail('Ngày chấm công nằm ngoài thời gian hiệu lực của phân ca.', 400)
  }

  const workShift = assignment.workShiftId
    ? (ws?.workShifts || []).find((w) => w.id === assignment.workShiftId)
    : undefined
  const isFlexible = workShift ? workShift.isFlexible : assignment.isFlexible
  const shiftTypeId = workShift ? workShift.shiftTypeId : assignment.shiftTypeId
  const holidayTypeId = workShift ? workShift.holidayTypeId : assignment.holidayTypeId
  const workingDays = workShift?.workingDays?.length
    ? workShift.workingDays
    : assignment.workingDays || [1, 2, 3, 4, 5]

  const [y, m, d] = params.date.split('-').map(Number)
  const weekday = new Date(y, m - 1, d).getDay()
  if (!workingDays.includes(weekday)) {
    return fail('Hôm nay không nằm trong ngày làm việc của ca làm.', 400)
  }

  const holidayType = holidayTypeId
    ? (ws?.holidayTypes || []).find((h) => h.id === holidayTypeId)
    : undefined
  if (holidayType && (holidayType.dates || []).includes(params.date)) {
    return fail(`Hôm nay là ngày nghỉ (${holidayType.name}).`, 400)
  }

  const shiftType = !isFlexible && shiftTypeId
    ? (ws?.shiftTypes || []).find((s) => s.id === shiftTypeId)
    : undefined

  let lateEntry = false
  if (!isFlexible) {
    if (!shiftType) {
      return fail('Không tìm thấy cấu hình loại ca làm.', 400)
    }
    const startMin = parseHHmmToMinutes(shiftType.startTime)
    if (startMin !== null) {
      const nowMin = now.getHours() * 60 + now.getMinutes()
      const windowStart = Math.max(0, startMin - 30)
      if (nowMin < windowStart) {
        return fail('Chưa đến giờ chấm công (chỉ mở trước giờ vào ca 30 phút).', 400)
      }
      const grace = Math.max(0, Number(shiftType.lateEntryGraceMinutes || 0))
      if (nowMin > startMin + grace) {
        lateEntry = true
      }
    }
  }

  return ok({
    resolvedUserId,
    workShiftId: workShift?.id || assignment.workShiftId,
    shiftTypeId: isFlexible ? undefined : shiftType?.id || shiftTypeId,
    shiftName: isFlexible
      ? workShift?.name || 'Chấm công tự do'
      : shiftType?.name || workShift?.name || 'Ca làm',
    isFlexible,
    lateEntry,
    status: lateEntry ? 'Late' : 'Present',
  })
}
