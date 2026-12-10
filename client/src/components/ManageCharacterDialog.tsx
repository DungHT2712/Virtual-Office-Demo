import React, { useState, useRef, useEffect } from 'react'
import styled from 'styled-components'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Alert from '@mui/material/Alert'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import InputAdornment from '@mui/material/InputAdornment'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import LockResetIcon from '@mui/icons-material/LockReset'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'

import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation } from 'swiper'
import 'swiper/css'
import 'swiper/css/navigation'

import Adam from '../images/login/Adam_login.png'
import Ash from '../images/login/Ash_login.png'
import Lucy from '../images/login/Lucy_login.png'
import Nancy from '../images/login/Nancy_login.png'

import { useAppSelector, useAppDispatch } from '../hooks'
import {
  setPlayerName,
  setAvatar,
  setAvatarCustomization,
  setAccountSession,
} from '../stores/UserStore'
import { OutfitType } from '../../../types/IOfficeState'
import { renderAvatarPreviewCanvas } from '../utils/AvatarCustomizer'

const SKIN_PRESETS = ['#fde2c8', '#f5cfa0', '#e0ac69', '#c68642', '#8d5524']
const HAIR_PRESETS = ['#1c1c1c', '#4a3728', '#8b4513', '#d4af37', '#b91c1c', '#3b82f6']
const OUTFIT_PRESETS = ['#3b82f6', '#1e293b', '#dc2626', '#16a34a', '#9333ea', '#f59e0b']

const OUTFIT_TYPES: { label: string; value: OutfitType }[] = [
  { label: 'Bình thường', value: 'casual' },
  { label: 'Worker (đồ vest)', value: 'worker' },
]

const avatars = [
  { name: 'adam', label: 'Adam', img: Adam },
  { name: 'ash', label: 'Ash', img: Ash },
  { name: 'lucy', label: 'Lucy', img: Lucy },
  { name: 'nancy', label: 'Nancy', img: Nancy },
]

const DialogWrapper = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 840px;
  color: #f1f5f9;
`

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;

  .back-btn {
    color: #94a3b8;
    &:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.1);
    }
  }

  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 700;
    color: #f8fafc;
    display: flex;
    align-items: center;
    gap: 8px;
  }
`

const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 28px;
  align-items: start;

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`

const AvatarColumn = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;

  --swiper-navigation-size: 20px;

  .swiper {
    width: 180px;
    height: 220px;
    border-radius: 12px;
    background: #111422;
    border: 2px solid rgba(255, 255, 255, 0.1);
    overflow: hidden;
  }

  .swiper-slide {
    display: flex;
    justify-content: center;
    align-items: center;
    background: #2a2e45;
  }

  canvas {
    width: 120px;
    height: 170px;
    image-rendering: pixelated;
    object-fit: contain;
  }

  .avatar-label {
    font-size: 14px;
    font-weight: 700;
    color: #38bdf8;
  }
`

const ControlsColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`

const AccountGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: 7px;

  label {
    font-size: 12px;
    font-weight: 700;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
`

const ColorGrid = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`

const ColorCircle = styled.button<{ $color: string; $active: boolean }>`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: ${(props) => props.$color};
  border: ${(props) => (props.$active ? '3px solid #ffffff' : '2px solid rgba(255, 255, 255, 0.2)')};
  box-shadow: ${(props) => (props.$active ? '0 0 8px rgba(255, 255, 255, 0.6)' : 'none')};
  cursor: pointer;
  transition: transform 0.15s;

  &:hover {
    transform: scale(1.15);
  }
`

const ColorPickerInput = styled.input`
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  background: transparent;
`

const OutfitTypeRow = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
`

const OutfitTypeButton = styled.button<{ $active: boolean }>`
  background: ${(props) => (props.$active ? 'rgba(56, 189, 248, 0.18)' : 'rgba(255, 255, 255, 0.04)')};
  border: 2px solid ${(props) => (props.$active ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)')};
  border-radius: 8px;
  padding: 8px 4px;
  color: ${(props) => (props.$active ? '#38bdf8' : '#e2e8f0')};
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #38bdf8;
  }
`

const Bottom = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
`

const inputSx = {
  '& .MuiOutlinedInput-root': {
    color: '#ffffff',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    borderRadius: '8px',
    fontSize: '13.5px',
    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.15)' },
    '&:hover fieldset': { borderColor: '#38bdf8' },
    '&.Mui-focused fieldset': { borderColor: '#38bdf8' },
  },
  '& .MuiInputLabel-root': { color: '#94a3b8', fontSize: '13px' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#38bdf8' },
}

interface ManageCharacterDialogProps {
  onBack: () => void
}

export default function ManageCharacterDialog({ onBack }: ManageCharacterDialogProps) {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector((state) => state.user)

  const initialAvatarIndex = Math.max(
    0,
    avatars.findIndex((a) => a.name === currentUser.avatar)
  )

  let initialOutfit: OutfitType = currentUser.outfitType || 'casual'
  if ((initialOutfit as any) === 'suit') initialOutfit = 'worker'
  if ((initialOutfit as any) === 'dress') initialOutfit = 'casual'

  const [fullName, setFullName] = useState<string>(currentUser.fullName || '')
  const [username, setUsername] = useState<string>(currentUser.username || currentUser.playerName || 'Guest')
  const [phone, setPhone] = useState<string>(currentUser.phone || '')
  const [avatarIndex, setAvatarIndex] = useState<number>(initialAvatarIndex)
  const [skinColor, setSkinColor] = useState<string>(currentUser.skinColor || '#f5cfa0')
  const [hairColor, setHairColor] = useState<string>(currentUser.hairColor || '#4a3728')
  const [outfitType, setOutfitType] = useState<OutfitType>(initialOutfit)
  const [outfitColor, setOutfitColor] = useState<string>(currentUser.outfitColor || '#3b82f6')

  const [saving, setSaving] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [copiedUid, setCopiedUid] = useState(false)

  // Change Password Popup state
  const [openPwDialog, setOpenPwDialog] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [pwSaving, setPwSaving] = useState(false)
  const [pwError, setPwError] = useState('')
  const [pwSuccess, setPwSuccess] = useState('')

  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([])

  useEffect(() => {
    avatars.forEach((avatar, idx) => {
      const targetCanvas = canvasRefs.current[idx]
      if (!targetCanvas) return

      const img = new Image()
      const handleLoad = () => {
        renderAvatarPreviewCanvas(targetCanvas, img, {
          skinColor,
          hairColor,
          outfitType,
          outfitColor,
        })
      }
      img.onload = handleLoad
      img.src = avatar.img
      if (img.complete) {
        handleLoad()
      }
    })
  }, [avatarIndex, skinColor, hairColor, outfitType, outfitColor])

  const handleCopyUid = () => {
    if (!currentUser.userId) return
    navigator.clipboard?.writeText(currentUser.userId).catch(() => null)
    setCopiedUid(true)
    setTimeout(() => setCopiedUid(false), 1800)
  }

  const handleSave = async () => {
    setErrorMsg('')
    const cleanUsername = username.trim()
    const cleanFullName = fullName.trim()
    const cleanPhone = phone.trim()

    if (!cleanUsername) {
      setErrorMsg('Username không được để trống.')
      return
    }
    if (currentUser.accountAuthenticated && (!cleanFullName || !cleanPhone)) {
      setErrorMsg('Full name và Phone không được để trống.')
      return
    }

    const finalAvatar = avatars[avatarIndex].name

    if (currentUser.accountAuthenticated && currentUser.userId) {
      setSaving(true)
      try {
        const res = await fetch(`/api/auth/account/${encodeURIComponent(currentUser.userId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: cleanFullName,
            username: cleanUsername,
            phone: cleanPhone,
            avatar: finalAvatar,
            skinColor,
            hairColor,
            outfitType,
            outfitColor,
          }),
        })
        const data = await res.json()
        if (!res.ok || !data.success || !data.account) {
          setErrorMsg(data.message || 'Không thể cập nhật thông tin tài khoản.')
          return
        }
        dispatch(setAccountSession(data.account))
      } catch (err: any) {
        setErrorMsg(err?.message || 'Lỗi kết nối khi lưu tài khoản')
        return
      } finally {
        setSaving(false)
      }
    } else {
      dispatch(setPlayerName(cleanUsername))
      dispatch(setAvatar(finalAvatar))
      dispatch(
        setAvatarCustomization({
          skinColor,
          hairColor,
          outfitType,
          outfitColor,
        })
      )
    }

    setSavedSuccess(true)
    setTimeout(() => {
      setSavedSuccess(false)
      onBack()
    }, 600)
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwError('')
    setPwSuccess('')
    if (!oldPassword || !newPassword) {
      setPwError('Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPwError('Xác nhận mật khẩu mới không khớp.')
      return
    }
    setPwSaving(true)
    try {
      const res = await fetch(
        `/api/auth/account/${encodeURIComponent(currentUser.userId)}/change-password`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oldPassword, newPassword }),
        }
      )
      const data = await res.json()
      if (!res.ok || !data.success) {
        setPwError(data.message || 'Không thể đổi mật khẩu.')
        return
      }
      setPwSuccess('Đổi mật khẩu thành công!')
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => {
        setOpenPwDialog(false)
        setPwSuccess('')
      }, 900)
    } catch (err: any) {
      setPwError(err?.message || 'Lỗi kết nối khi đổi mật khẩu')
    } finally {
      setPwSaving(false)
    }
  }

  return (
    <DialogWrapper>
      <Header>
        <IconButton className="back-btn" onClick={onBack}>
          <ArrowBackIcon />
        </IconButton>
        <h2>
          <ManageAccountsIcon /> Manage Account
        </h2>
        <div style={{ width: 40 }} />
      </Header>

      {errorMsg && (
        <Alert
          severity="error"
          onClose={() => setErrorMsg('')}
          sx={{
            mb: 2,
            backgroundColor: 'rgba(239, 68, 68, 0.14)',
            color: '#fca5a5',
            border: '1px solid rgba(239, 68, 68, 0.35)',
          }}
        >
          {errorMsg}
        </Alert>
      )}

      <ContentGrid>
        {/* Cột Trái: Avatar Swiper & Live Preview (Change Skin) */}
        <AvatarColumn>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
            Change Skin
          </div>
          <Swiper
            modules={[Navigation]}
            navigation
            initialSlide={initialAvatarIndex}
            spaceBetween={0}
            slidesPerView={1}
            onSlideChange={(swiper) => {
              setAvatarIndex(swiper.activeIndex)
            }}
          >
            {avatars.map((av, idx) => (
              <SwiperSlide key={av.name}>
                <canvas
                  ref={(el) => {
                    canvasRefs.current[idx] = el
                  }}
                />
              </SwiperSlide>
            ))}
          </Swiper>
          <div className="avatar-label">
            Model: {avatars[avatarIndex].label}
          </div>
          {currentUser.accountAuthenticated && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<LockResetIcon />}
              onClick={() => {
                setPwError('')
                setPwSuccess('')
                setOldPassword('')
                setNewPassword('')
                setConfirmPassword('')
                setOpenPwDialog(true)
              }}
              sx={{
                mt: 0.5,
                color: '#fbbf24',
                borderColor: 'rgba(245, 158, 11, 0.45)',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '12px',
                width: '100%',
                '&:hover': { background: 'rgba(245, 158, 11, 0.12)', borderColor: '#fbbf24' },
              }}
            >
              Change Password
            </Button>
          )}
        </AvatarColumn>

        {/* Cột Phải: Thông tin tài khoản & Change Skin */}
        <ControlsColumn>
          {currentUser.accountAuthenticated ? (
            <AccountGrid>
              <TextField
                label="UID"
                size="small"
                value={currentUser.userId || ''}
                InputProps={{
                  readOnly: true,
                  endAdornment: (
                    <InputAdornment position="end">
                      <Tooltip title={copiedUid ? 'Đã sao chép!' : 'Sao chép UID'}>
                        <IconButton size="small" onClick={handleCopyUid} sx={{ color: copiedUid ? '#34d399' : '#38bdf8' }}>
                          <ContentCopyIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />
              <TextField
                label="Username (Hiển thị trong Workspace)"
                size="small"
                value={username}
                placeholder="Nhập username..."
                onChange={(e) => setUsername(e.target.value)}
                sx={inputSx}
              />
              <TextField
                label="Full name"
                size="small"
                value={fullName}
                placeholder="Nhập họ và tên..."
                onChange={(e) => setFullName(e.target.value)}
                sx={inputSx}
              />
              <TextField
                label="Phone"
                size="small"
                value={phone}
                placeholder="Nhập số điện thoại..."
                onChange={(e) => setPhone(e.target.value)}
                sx={inputSx}
              />
            </AccountGrid>
          ) : (
            <TextField
              label="Username (Hiển thị trong Workspace)"
              size="small"
              fullWidth
              value={username}
              placeholder="Nhập username..."
              onChange={(e) => setUsername(e.target.value)}
              sx={inputSx}
            />
          )}

          {/* Màu da */}
          <Section>
            <label>Màu Da (Skin Tone)</label>
            <ColorGrid>
              {SKIN_PRESETS.map((color) => (
                <ColorCircle
                  key={color}
                  $color={color}
                  $active={skinColor.toLowerCase() === color.toLowerCase()}
                  onClick={() => setSkinColor(color)}
                />
              ))}
              <ColorPickerInput
                type="color"
                value={skinColor}
                onChange={(e) => setSkinColor(e.target.value)}
              />
            </ColorGrid>
          </Section>

          {/* Màu tóc */}
          <Section>
            <label>Màu Tóc (Hair Color)</label>
            <ColorGrid>
              {HAIR_PRESETS.map((color) => (
                <ColorCircle
                  key={color}
                  $color={color}
                  $active={hairColor.toLowerCase() === color.toLowerCase()}
                  onClick={() => setHairColor(color)}
                />
              ))}
              <ColorPickerInput
                type="color"
                value={hairColor}
                onChange={(e) => setHairColor(e.target.value)}
              />
            </ColorGrid>
          </Section>

          {/* Kiểu trang phục */}
          <Section>
            <label>Kiểu Trang Phục (Outfit)</label>
            <OutfitTypeRow>
              {OUTFIT_TYPES.map((ot) => (
                <OutfitTypeButton
                  key={ot.value}
                  $active={outfitType === ot.value}
                  onClick={() => setOutfitType(ot.value)}
                >
                  {ot.label}
                </OutfitTypeButton>
              ))}
            </OutfitTypeRow>
          </Section>

          {/* Màu trang phục */}
          <Section>
            <label>Màu Trang Phục (Outfit Color)</label>
            <ColorGrid>
              {OUTFIT_PRESETS.map((color) => (
                <ColorCircle
                  key={color}
                  $color={color}
                  $active={outfitColor.toLowerCase() === color.toLowerCase()}
                  onClick={() => setOutfitColor(color)}
                />
              ))}
              <ColorPickerInput
                type="color"
                value={outfitColor}
                onChange={(e) => setOutfitColor(e.target.value)}
              />
            </ColorGrid>
          </Section>
        </ControlsColumn>
      </ContentGrid>

      <Bottom>
        <Button variant="outlined" onClick={onBack} sx={{ color: '#94a3b8', borderColor: '#475569', textTransform: 'none' }}>
          Hủy Bỏ
        </Button>
        <Button
          variant="contained"
          startIcon={<CheckCircleIcon />}
          onClick={handleSave}
          disabled={saving}
          sx={{
            background: savedSuccess ? '#16a34a' : '#0284c7',
            color: '#ffffff',
            fontWeight: 700,
            textTransform: 'none',
            '&:hover': { background: '#0369a1' },
          }}
        >
          {saving ? 'Đang lưu...' : savedSuccess ? 'Đã Lưu Thiết Lập!' : 'Lưu Thiết Lập Tài Khoản'}
        </Button>
      </Bottom>

      {/* Popup Change Password */}
      <Dialog
        open={openPwDialog}
        onClose={() => setOpenPwDialog(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            background: '#0f172a',
            color: '#f8fafc',
            borderRadius: '14px',
            border: '1px solid rgba(245, 158, 11, 0.35)',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: 1 }}>
          <LockResetIcon sx={{ color: '#fbbf24' }} /> Change Password
        </DialogTitle>
        <form onSubmit={handleChangePassword}>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.8, pt: 1 }}>
            {pwError && (
              <Alert severity="error" sx={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5' }}>
                {pwError}
              </Alert>
            )}
            {pwSuccess && (
              <Alert severity="success" sx={{ background: 'rgba(16,185,129,0.15)', color: '#6ee7b7' }}>
                {pwSuccess}
              </Alert>
            )}
            <TextField
              label="Mật khẩu cũ (Old Password) *"
              type={showPw ? 'text' : 'password'}
              size="small"
              fullWidth
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              sx={inputSx}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowPw(!showPw)} sx={{ color: '#94a3b8' }}>
                      {showPw ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              label="Mật khẩu mới (New Password) *"
              type={showPw ? 'text' : 'password'}
              size="small"
              fullWidth
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              sx={inputSx}
            />
            <TextField
              label="Xác nhận mật khẩu mới *"
              type={showPw ? 'text' : 'password'}
              size="small"
              fullWidth
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              sx={inputSx}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpenPwDialog(false)} sx={{ color: '#94a3b8', textTransform: 'none' }}>
              Hủy
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={pwSaving}
              sx={{ bgcolor: '#f59e0b', color: '#0f172a', fontWeight: 700, textTransform: 'none', '&:hover': { bgcolor: '#fbbf24' } }}
            >
              {pwSaving ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </DialogWrapper>
  )
}
