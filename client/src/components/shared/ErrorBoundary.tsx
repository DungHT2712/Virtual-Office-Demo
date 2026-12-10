import React from 'react'
import Button from '@mui/material/Button'
import RefreshIcon from '@mui/icons-material/Refresh'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'

interface ErrorBoundaryProps {
  name?: string
  compact?: boolean
  children: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export default class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Lỗi hiển thị giao diện không xác định',
    }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`[ErrorBoundary:${this.props.name || 'App'}]`, error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.compact) {
        return (
          <div
            style={{
              width: 248,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(15, 23, 42, 0.94)',
              border: '1px solid rgba(244, 63, 94, 0.45)',
              color: '#fecdd3',
              fontSize: 12,
              pointerEvents: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
              <WarningAmberIcon sx={{ fontSize: 16, color: '#fb7185' }} />
              <span>Lỗi {this.props.name || 'tính năng'}</span>
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', wordBreak: 'break-word' }}>
              {this.state.errorMessage}
            </div>
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshIcon sx={{ fontSize: 14 }} />}
              onClick={this.handleReset}
              sx={{
                alignSelf: 'flex-start',
                color: '#f8fafc',
                borderColor: 'rgba(244, 63, 94, 0.5)',
                textTransform: 'none',
                fontSize: 11,
                py: 0.25,
              }}
            >
              Khôi phục
            </Button>
          </div>
        )
      }

      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(8px)',
            zIndex: 20000,
            padding: 20,
            pointerEvents: 'auto',
          }}
        >
          <div
            style={{
              maxWidth: 440,
              width: '100%',
              background: '#0f172a',
              border: '1px solid rgba(244, 63, 94, 0.4)',
              borderRadius: 16,
              padding: 24,
              color: '#f8fafc',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <WarningAmberIcon sx={{ fontSize: 28, color: '#fb7185' }} />
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                Tính năng {this.props.name || 'ứng dụng'} gặp sự cố hiển thị
              </div>
            </div>
            <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
              Hệ thống đã chặn lỗi để tránh trắng màn hình. Chi tiết: {this.state.errorMessage}
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
              <Button
                variant="outlined"
                onClick={this.handleReset}
                startIcon={<RefreshIcon />}
                sx={{ color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)', textTransform: 'none' }}
              >
                Thử khôi phục
              </Button>
              <Button
                variant="contained"
                onClick={() => window.location.reload()}
                sx={{ bgcolor: '#0284c7', textTransform: 'none' }}
              >
                Tải lại trang
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
