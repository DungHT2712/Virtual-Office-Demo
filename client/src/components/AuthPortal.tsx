import React, { useState } from 'react'
import styled from 'styled-components'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Alert from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LoginIcon from '@mui/icons-material/Login'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import PhoneIcon from '@mui/icons-material/Phone'
import LockIcon from '@mui/icons-material/Lock'
import PersonIcon from '@mui/icons-material/Person'
import BadgeIcon from '@mui/icons-material/Badge'

import logo from '../images/logo.png'
import { useAppDispatch } from '../hooks'
import { setAccountSession } from '../stores/UserStore'

const AuthWrapper = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 14px;
  color: #f8fafc;
`

const AuthTitle = styled.h1`
  font-size: 24px;
  font-weight: 700;
  color: #f8fafc;
  text-align: center;
  margin: 0;
`

const AuthSubtitle = styled.p`
  font-size: 13.5px;
  color: #94a3b8;
  text-align: center;
  margin: 0 0 6px 0;
`

const AuthForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 6px;
`

const inputSx = {
  '& .MuiOutlinedInput-root': {
    color: '#f8fafc',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    borderRadius: '10px',
    fontSize: '14px',
    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.16)' },
    '&:hover fieldset': { borderColor: '#38bdf8' },
    '&.Mui-focused fieldset': { borderColor: '#38bdf8' },
  },
  '& .MuiInputLabel-root': { color: '#94a3b8', fontSize: '13.5px' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#38bdf8' },
}

interface AuthPortalProps {
  onSuccess?: () => void
}

export default function AuthPortal({ onSuccess }: AuthPortalProps) {
  const dispatch = useAppDispatch()
  const [mode, setMode] = useState<'login' | 'signup'>('login')

  // Login fields
  const [loginPhone, setLoginPhone] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Signup fields (UID is auto-generated on server & hidden during signup)
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [signupPhone, setSignupPhone] = useState('')
  const [signupPassword, setSignupPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    if (!loginPhone.trim() || !loginPassword) {
      setErrorMsg('Vui lòng nhập Số điện thoại (Phone) và Mật khẩu.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: loginPhone.trim(),
          password: loginPassword,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success || !data.account) {
        setErrorMsg(data.message || 'Đăng nhập thất bại')
        return
      }
      dispatch(setAccountSession(data.account))
      onSuccess?.()
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi kết nối máy chủ khi đăng nhập')
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    if (!fullName.trim() || !username.trim() || !signupPhone.trim() || !signupPassword) {
      setErrorMsg('Vui lòng nhập đầy đủ Full name, Username, Phone và Password.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          phone: signupPhone.trim(),
          password: signupPassword,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success || !data.account) {
        setErrorMsg(data.message || 'Đăng ký thất bại')
        return
      }
      dispatch(setAccountSession(data.account))
      onSuccess?.()
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi kết nối máy chủ khi đăng ký')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthWrapper>
      <div style={{ textAlign: 'center', marginBottom: 2 }}>
        <img src={logo} alt="SkyOffice logo" style={{ height: 50, borderRadius: 8 }} />
      </div>
      <AuthTitle>Chào mừng đến SkyOffice</AuthTitle>
      <AuthSubtitle>
        {mode === 'login'
          ? 'Đăng nhập bằng Số điện thoại & Mật khẩu để vào không gian làm việc'
          : 'Tạo tài khoản mới để bắt đầu quản lý Workspace'}
      </AuthSubtitle>

      <Tabs
        value={mode}
        onChange={(_, val) => {
          setMode(val)
          setErrorMsg('')
        }}
        variant="fullWidth"
        sx={{
          background: 'rgba(15, 23, 42, 0.55)',
          borderRadius: '10px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          minHeight: 42,
          '& .MuiTab-root': {
            color: '#94a3b8',
            textTransform: 'none',
            fontWeight: 700,
            fontSize: 13.5,
            minHeight: 42,
          },
          '& .Mui-selected': { color: '#38bdf8 !important' },
          '& .MuiTabs-indicator': { backgroundColor: '#38bdf8', height: 3 },
        }}
      >
        <Tab icon={<LoginIcon sx={{ fontSize: 17 }} />} iconPosition="start" value="login" label="Đăng nhập" />
        <Tab icon={<PersonAddIcon sx={{ fontSize: 17 }} />} iconPosition="start" value="signup" label="Đăng ký" />
      </Tabs>

      {errorMsg && (
        <Alert
          severity="error"
          onClose={() => setErrorMsg('')}
          sx={{
            backgroundColor: 'rgba(239, 68, 68, 0.14)',
            color: '#fca5a5',
            border: '1px solid rgba(239, 68, 68, 0.35)',
          }}
        >
          {errorMsg}
        </Alert>
      )}

      {mode === 'login' ? (
        <AuthForm onSubmit={handleLogin}>
          <TextField
            label="Phone (Số điện thoại) *"
            value={loginPhone}
            onChange={(e) => setLoginPhone(e.target.value)}
            fullWidth
            size="small"
            placeholder="VD: 0912345678"
            sx={inputSx}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PhoneIcon sx={{ color: '#64748b', fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Password (Mật khẩu) *"
            type={showPassword ? 'text' : 'password'}
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            fullWidth
            size="small"
            sx={inputSx}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockIcon sx={{ color: '#64748b', fontSize: 18 }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small" sx={{ color: '#94a3b8' }}>
                    {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={<LoginIcon />}
            sx={{
              mt: 0.5,
              py: 1.15,
              background: '#0284c7',
              color: '#fff',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '10px',
              '&:hover': { background: '#0369a1' },
            }}
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>
        </AuthForm>
      ) : (
        <AuthForm onSubmit={handleSignup}>
          <TextField
            label="Full name (Họ và tên) *"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            fullWidth
            size="small"
            placeholder="VD: Nguyễn Văn A"
            sx={inputSx}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <BadgeIcon sx={{ color: '#64748b', fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Username (Tên hiển thị) *"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            fullWidth
            size="small"
            placeholder="VD: nguyenvana"
            sx={inputSx}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonIcon sx={{ color: '#64748b', fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Phone (Số điện thoại - duy nhất) *"
            value={signupPhone}
            onChange={(e) => setSignupPhone(e.target.value)}
            fullWidth
            size="small"
            placeholder="VD: 0912345678"
            sx={inputSx}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PhoneIcon sx={{ color: '#64748b', fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Password (Mật khẩu) *"
            type={showPassword ? 'text' : 'password'}
            value={signupPassword}
            onChange={(e) => setSignupPassword(e.target.value)}
            fullWidth
            size="small"
            placeholder="Tối thiểu 4 ký tự"
            sx={inputSx}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockIcon sx={{ color: '#64748b', fontSize: 18 }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small" sx={{ color: '#94a3b8' }}>
                    {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={<PersonAddIcon />}
            sx={{
              mt: 0.5,
              py: 1.15,
              background: '#10b981',
              color: '#0f172a',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '10px',
              '&:hover': { background: '#34d399' },
            }}
          >
            {loading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
          </Button>
        </AuthForm>
      )}
    </AuthWrapper>
  )
}
