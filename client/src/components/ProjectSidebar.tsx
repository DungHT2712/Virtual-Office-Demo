import React, { useState, useEffect } from 'react'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'

import RocketLaunchIcon from '@mui/icons-material/RocketLaunch'
import TaskAltIcon from '@mui/icons-material/TaskAlt'
import BugReportIcon from '@mui/icons-material/BugReport'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

import { useAppSelector } from '../hooks'
import {
  WorkspaceProject,
  WorkspaceTask,
  WorkspaceIssue,
  WorkspaceCompany,
  WorkspaceUser,
  DEFAULT_PROJECTS,
  DEFAULT_TASKS,
  DEFAULT_ISSUES,
  DEFAULT_COMPANY,
} from '../types/core'
import ProjectConfigDialog from './ProjectConfigDialog'
import TaskConfigDialog from './TaskConfigDialog'
import IssueConfigDialog from './IssueConfigDialog'
import {
  SidebarCard,
  ToggleOpenPill,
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
  company?: WorkspaceCompany
  users?: WorkspaceUser[]
  onProjectsChange?: (projects: WorkspaceProject[]) => void
}

export default function ProjectSidebar({ company, users, onProjectsChange }: Props) {
  const designMode = useAppSelector((state) => state.workspace.designMode)
  const roomId = useAppSelector((state) => state.room.roomId)
  const currentUserName = useAppSelector((state) => state.user.playerName)
  const currentUserId = useAppSelector((state) => state.user.userId)

  const [visible, setVisible] = useState(() => {
    const stored = localStorage.getItem('skyoffice_project_sidebar_visible')
    return stored !== 'false'
  })

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('skyoffice_project_sidebar_collapsed') === 'true'
  })

  // State cho Projects, Tasks & Issues (mặc định trống nếu chưa có dữ liệu)
  const [projects, setProjects] = useState<WorkspaceProject[]>(() => {
    try {
      const stored = localStorage.getItem(`skyoffice_projects_${roomId}`)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.error(e)
    }
    return []
  })

  const [tasks, setTasks] = useState<WorkspaceTask[]>(() => {
    try {
      const stored = localStorage.getItem(`skyoffice_tasks_${roomId}`)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.error(e)
    }
    return []
  })

  const [issues, setIssues] = useState<WorkspaceIssue[]>(() => {
    try {
      const stored = localStorage.getItem(`skyoffice_issues_${roomId}`)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.error(e)
    }
    return []
  })

  // Dialogs
  const [openProjectDialog, setOpenProjectDialog] = useState(false)
  const [openTaskDialog, setOpenTaskDialog] = useState(false)
  const [openIssueDialog, setOpenIssueDialog] = useState(false)

  // Fetch từ server khi roomId thay đổi
  useEffect(() => {
    if (onProjectsChange) onProjectsChange(projects)
  }, [projects, onProjectsChange])

  useEffect(() => {
    if (!roomId) return

    let isMounted = true
    const fetchProjectsData = async () => {
      try {
        const res = await fetch(`/api/workspaces/${roomId}/projects-data`)
        if (res.ok) {
          const data = await res.json()
          if (data.success && isMounted) {
            const nextProjects = Array.isArray(data.projects) ? data.projects : []
            const nextTasks = Array.isArray(data.tasks) ? data.tasks : []
            const nextIssues = Array.isArray(data.issues) ? data.issues : []
            setProjects(nextProjects)
            setTasks(nextTasks)
            setIssues(nextIssues)
            localStorage.setItem(`skyoffice_projects_${roomId}`, JSON.stringify(nextProjects))
            localStorage.setItem(`skyoffice_tasks_${roomId}`, JSON.stringify(nextTasks))
            localStorage.setItem(`skyoffice_issues_${roomId}`, JSON.stringify(nextIssues))
          }
        }
      } catch (err) {
        console.warn('Could not load project data from API, using cached state', err)
      }
    }

    fetchProjectsData()
    return () => {
      isMounted = false
    }
  }, [roomId])

  const toggleCollapse = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('skyoffice_project_sidebar_collapsed', String(next))
  }

  const handleToggleVisible = (nextVal: boolean) => {
    setVisible(nextVal)
    localStorage.setItem('skyoffice_project_sidebar_visible', String(nextVal))
  }

  if (designMode) return null

  const safeCompany = company || DEFAULT_COMPANY
  const safeUsers = users && users.length > 0 ? users : [
    {
      id: currentUserId,
      name: currentUserName,
      username: currentUserName.toLowerCase().replace(/\s+/g, ''),
      role: 'Member',
      status: 'active' as const,
    },
  ]

  return (
    <>
      {!visible ? (
        <Tooltip title="Mở thanh Project (Projects, Tasks...)">
          <ToggleOpenPill
            onClick={() => handleToggleVisible(true)}
            $accentBorder="rgba(245, 158, 11, 0.4)"
            $accentShadow="rgba(245, 158, 11, 0.25)"
            $accentChevron="#fbbf24"
          >
            <IconBadge
              $bg="linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(251, 191, 36, 0.2))"
              $borderColor="rgba(245, 158, 11, 0.35)"
              $color="#fbbf24"
              style={{ width: 22, height: 22, borderRadius: 6 }}
            >
              <RocketLaunchIcon sx={{ fontSize: 13 }} />
            </IconBadge>
            <span className="label">Project</span>
            <ChevronRightIcon className="chevron-icon" />
          </ToggleOpenPill>
        </Tooltip>
      ) : (
        <SidebarCard $collapsed={collapsed}>
          {/* Header bar */}
          <HeaderRow>
            <HeaderLeft>
              <IconBadge
                $bg="linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(251, 191, 36, 0.2))"
                $borderColor="rgba(245, 158, 11, 0.35)"
                $color="#fbbf24"
              >
                <RocketLaunchIcon sx={{ fontSize: 16 }} />
              </IconBadge>
              <TitleText>
                <span className="name">Project</span>
                <Chip
                  label="Frappe"
                  size="small"
                  sx={{
                    height: '16px',
                    fontSize: '9px',
                    fontWeight: 700,
                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                    color: '#fbbf24',
                    borderRadius: '4px',
                  }}
                />
              </TitleText>
            </HeaderLeft>

            <HeaderRightGroup>
              <Tooltip title={collapsed ? 'Mở rộng module' : 'Thu gọn module'}>
                <IconButton
                  size="small"
                  onClick={toggleCollapse}
                  sx={{
                    color: '#94a3b8',
                    padding: '3px',
                    '&:hover': { color: '#f8fafc', background: 'rgba(255, 255, 255, 0.08)' },
                  }}
                >
                  {collapsed ? (
                    <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />
                  ) : (
                    <KeyboardArrowUpIcon sx={{ fontSize: 18 }} />
                  )}
                </IconButton>
              </Tooltip>

              <Tooltip title="Ẩn thanh Project">
                <IconButton
                  size="small"
                  onClick={() => handleToggleVisible(false)}
                  sx={{
                    color: '#94a3b8',
                    padding: '3px',
                    '&:hover': { color: '#f43f5e', background: 'rgba(244, 63, 94, 0.15)' },
                  }}
                >
                  <VisibilityOffIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </HeaderRightGroup>
          </HeaderRow>

          {/* Module List khi mở rộng */}
          {!collapsed && (
            <>
              <ModuleList>
                {/* 1. Module Project */}
                <ModuleItem
                  $accentColor="#f59e0b"
                  onClick={() => setOpenProjectDialog(true)}
                >
                  <ModuleLeft>
                    <ModuleIconBox $color="#fbbf24" $bg="rgba(245, 158, 11, 0.15)">
                      <RocketLaunchIcon sx={{ fontSize: 18 }} />
                    </ModuleIconBox>
                    <ModuleTextBlock>
                      <span className="module-title">Project</span>
                      <span className="module-sub">
                        {projects.length} dự án • Quản lý tiến độ
                      </span>
                    </ModuleTextBlock>
                  </ModuleLeft>
                  <ChevronRightIcon className="chevron" sx={{ fontSize: 18 }} />
                </ModuleItem>

                {/* 2. Module Task */}
                <ModuleItem
                  $accentColor="#10b981"
                  onClick={() => setOpenTaskDialog(true)}
                >
                  <ModuleLeft>
                    <ModuleIconBox $color="#34d399" $bg="rgba(16, 185, 129, 0.15)">
                      <TaskAltIcon sx={{ fontSize: 18 }} />
                    </ModuleIconBox>
                    <ModuleTextBlock>
                      <span className="module-title">Task</span>
                      <span className="module-sub">
                        {tasks.length} công việc • Hạn chót & Giao việc
                      </span>
                    </ModuleTextBlock>
                  </ModuleLeft>
                  <ChevronRightIcon className="chevron" sx={{ fontSize: 18 }} />
                </ModuleItem>

                {/* 3. Module Issue */}
                <ModuleItem
                  $accentColor="#f43f5e"
                  onClick={() => setOpenIssueDialog(true)}
                >
                  <ModuleLeft>
                    <ModuleIconBox $color="#fb7185" $bg="rgba(244, 63, 94, 0.15)">
                      <BugReportIcon sx={{ fontSize: 18 }} />
                    </ModuleIconBox>
                    <ModuleTextBlock>
                      <span className="module-title">Issue</span>
                      <span className="module-sub">
                        {issues.filter((i) => i.status === 'Open' || i.status === 'Replied').length} đang mở • {issues.length} ticket
                      </span>
                    </ModuleTextBlock>
                  </ModuleLeft>
                  <ChevronRightIcon className="chevron" sx={{ fontSize: 18 }} />
                </ModuleItem>
              </ModuleList>

              <FooterNote>
                <span>Chuẩn Frappe Projects & Issue</span>
                <span>{tasks.filter((t) => t.status === 'Completed').length}/{tasks.length} tasks xong</span>
              </FooterNote>
            </>
          )}
        </SidebarCard>
      )}

      {/* Dialog Project */}
      <ProjectConfigDialog
        open={openProjectDialog}
        onClose={() => setOpenProjectDialog(false)}
        roomId={roomId}
        projects={projects}
        tasks={tasks}
        issues={issues}
        company={safeCompany}
        users={safeUsers}
        onSave={(updated) => setProjects(updated)}
      />

      {/* Dialog Task */}
      <TaskConfigDialog
        open={openTaskDialog}
        onClose={() => setOpenTaskDialog(false)}
        roomId={roomId}
        tasks={tasks}
        projects={projects}
        issues={issues}
        users={safeUsers}
        onSave={(updated) => setTasks(updated)}
      />

      {/* Dialog Issue */}
      <IssueConfigDialog
        open={openIssueDialog}
        onClose={() => setOpenIssueDialog(false)}
        roomId={roomId}
        issues={issues}
        projects={projects}
        tasks={tasks}
        users={safeUsers}
        currentUserId={currentUserId}
        currentUserName={currentUserName}
        onSave={(updated) => setIssues(updated)}
      />
    </>
  )
}
