import React, { useState, useEffect } from 'react'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'

import DescriptionIcon from '@mui/icons-material/Description'
import CategoryIcon from '@mui/icons-material/Category'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

import { useAppSelector } from '../hooks'
import {
  DocumentType,
  WorkspaceDocument,
  WorkspaceProject,
  WorkspaceUser,
  DEFAULT_DOCUMENT_TYPES,
  DEFAULT_DOCUMENTS,
} from '../types/core'
import DocumentTypeConfigDialog from './DocumentTypeConfigDialog'
import DocumentUploadDialog from './DocumentUploadDialog'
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
  projects?: WorkspaceProject[]
  users?: WorkspaceUser[]
}

export default function DocumentSidebar({ projects = [], users = [] }: Props) {
  const designMode = useAppSelector((state) => state.workspace.designMode)
  const roomId = useAppSelector((state) => state.room.roomId)
  const currentUserName = useAppSelector((state) => state.user.playerName)
  const currentUserId = useAppSelector((state) => state.user.userId)

  const [visible, setVisible] = useState(() => {
    const stored = localStorage.getItem('skyoffice_document_sidebar_visible')
    return stored !== 'false'
  })

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('skyoffice_document_sidebar_collapsed') === 'true'
  })

  // State Document Types & Documents
  const [documentTypes, setDocumentTypes] = useState<DocumentType[]>(() => {
    try {
      const stored = localStorage.getItem(`skyoffice_doc_types_${roomId}`)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.error(e)
    }
    return DEFAULT_DOCUMENT_TYPES
  })

  const [documents, setDocuments] = useState<WorkspaceDocument[]>(() => {
    try {
      const stored = localStorage.getItem(`skyoffice_docs_${roomId}`)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.error(e)
    }
    return DEFAULT_DOCUMENTS
  })

  // Dialogs
  const [openTypeDialog, setOpenTypeDialog] = useState(false)
  const [openDocDialog, setOpenDocDialog] = useState(false)

  // Fetch từ server khi roomId thay đổi
  useEffect(() => {
    if (!roomId) return

    let isMounted = true
    const fetchDocumentsData = async () => {
      try {
        const res = await fetch(`/api/workspaces/${roomId}/documents-data`)
        if (res.ok) {
          const data = await res.json()
          if (data.success && isMounted) {
            if (data.documentTypes && data.documentTypes.length > 0) {
              setDocumentTypes(data.documentTypes)
              localStorage.setItem(`skyoffice_doc_types_${roomId}`, JSON.stringify(data.documentTypes))
            }
            if (data.documents && data.documents.length > 0) {
              setDocuments(data.documents)
              localStorage.setItem(`skyoffice_docs_${roomId}`, JSON.stringify(data.documents))
            }
          }
        }
      } catch (err) {
        console.warn('Could not load documents from API, using cached state', err)
      }
    }

    fetchDocumentsData()
    return () => {
      isMounted = false
    }
  }, [roomId])

  const toggleCollapse = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('skyoffice_document_sidebar_collapsed', String(next))
  }

  const handleToggleVisible = (nextVal: boolean) => {
    setVisible(nextVal)
    localStorage.setItem('skyoffice_document_sidebar_visible', String(nextVal))
  }

  if (designMode) return null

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
        <Tooltip title="Mở thanh Document (Loại tài liệu, Upload...)">
          <ToggleOpenPill onClick={() => handleToggleVisible(true)}>
            <IconBadge style={{ width: 22, height: 22, borderRadius: 6 }}>
              <DescriptionIcon sx={{ fontSize: 13 }} />
            </IconBadge>
            <span className="label">Document</span>
            <ChevronRightIcon className="chevron-icon" />
          </ToggleOpenPill>
        </Tooltip>
      ) : (
        <SidebarCard $collapsed={collapsed}>
          {/* Header bar */}
          <HeaderRow>
            <HeaderLeft>
              <IconBadge>
                <DescriptionIcon sx={{ fontSize: 16 }} />
              </IconBadge>
              <TitleText>
                <span className="name">Document</span>
                <Chip
                  label="Frappe"
                  size="small"
                  sx={{
                    height: '16px',
                    fontSize: '9px',
                    fontWeight: 700,
                    backgroundColor: 'rgba(14, 165, 233, 0.15)',
                    color: '#38bdf8',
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

              <Tooltip title="Ẩn thanh Document">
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
                {/* 1. Module Loại Document */}
                <ModuleItem
                  $accentColor="#0ea5e9"
                  onClick={() => setOpenTypeDialog(true)}
                >
                  <ModuleLeft>
                    <ModuleIconBox $color="#38bdf8" $bg="rgba(14, 165, 233, 0.15)">
                      <CategoryIcon sx={{ fontSize: 18 }} />
                    </ModuleIconBox>
                    <ModuleTextBlock>
                      <span className="module-title">Loại Document</span>
                      <span className="module-sub">
                        {documentTypes.length} loại tài liệu • Thiết lập phân loại
                      </span>
                    </ModuleTextBlock>
                  </ModuleLeft>
                  <ChevronRightIcon className="chevron" sx={{ fontSize: 18 }} />
                </ModuleItem>

                {/* 2. Module Document (Upload & Quản lý) */}
                <ModuleItem
                  $accentColor="#10b981"
                  onClick={() => setOpenDocDialog(true)}
                >
                  <ModuleLeft>
                    <ModuleIconBox $color="#34d399" $bg="rgba(16, 185, 129, 0.15)">
                      <CloudUploadIcon sx={{ fontSize: 18 }} />
                    </ModuleIconBox>
                    <ModuleTextBlock>
                      <span className="module-title">Document</span>
                      <span className="module-sub">
                        {documents.length} tài liệu • Upload & Quản lý file
                      </span>
                    </ModuleTextBlock>
                  </ModuleLeft>
                  <ChevronRightIcon className="chevron" sx={{ fontSize: 18 }} />
                </ModuleItem>
              </ModuleList>

              <FooterNote>
                <span>Chuẩn Frappe Document Management</span>
                <span>{documents.length} files đã lưu</span>
              </FooterNote>
            </>
          )}
        </SidebarCard>
      )}

      {/* Dialog Loại Document */}
      <DocumentTypeConfigDialog
        open={openTypeDialog}
        onClose={() => setOpenTypeDialog(false)}
        roomId={roomId}
        documentTypes={documentTypes}
        documents={documents}
        onSave={(updated) => setDocumentTypes(updated)}
      />

      {/* Dialog Document (Upload & Quản lý) */}
      <DocumentUploadDialog
        open={openDocDialog}
        onClose={() => setOpenDocDialog(false)}
        roomId={roomId}
        documents={documents}
        documentTypes={documentTypes}
        projects={projects}
        users={safeUsers}
        currentUserName={currentUserName}
        onSave={(updated) => setDocuments(updated)}
      />
    </>
  )
}
