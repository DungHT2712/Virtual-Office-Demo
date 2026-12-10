import styled from 'styled-components'
import Dialog from '@mui/material/Dialog'

export const StyledConfigDialog = styled(Dialog)<{ $maxWidth?: string }>`
  .MuiDialog-container {
    @media (min-width: 960px) {
      padding-left: 268px;
      padding-right: 16px;
    }
  }
  .MuiDialog-paper {
    background: #0f172a;
    color: #f8fafc;
    border-radius: 16px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6);
    max-width: ${(props) => props.$maxWidth || '620px'};
    width: 100%;
    margin: 16px auto;
  }
`

export const DialogHeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
`

export const DialogHeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`

export const DialogHeaderIconBox = styled.div<{
  $bg?: string
  $borderColor?: string
  $color?: string
}>`
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: ${(props) => props.$bg || 'rgba(56, 189, 248, 0.12)'};
  border: 1px solid ${(props) => props.$borderColor || 'rgba(56, 189, 248, 0.3)'};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${(props) => props.$color || '#38bdf8'};
`

export const DialogTitleGroup = styled.div`
  display: flex;
  flex-direction: column;

  .title {
    font-size: 16px;
    font-weight: 700;
    color: #f8fafc;
  }

  .subtitle {
    font-size: 12px;
    color: #94a3b8;
  }
`

export const DialogSectionCard = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
`

export const DialogCardTitle = styled.div<{ $color?: string }>`
  font-size: 13px;
  font-weight: 700;
  color: ${(props) => props.$color || '#38bdf8'};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
`

export const DialogFormGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`

export const FormPopupDialog = styled(Dialog)<{ $maxWidth?: string }>`
  .MuiDialog-paper {
    background: #0f172a;
    color: #f8fafc;
    border-radius: 16px;
    border: 1px solid rgba(56, 189, 248, 0.25);
    box-shadow: 0 24px 50px rgba(0, 0, 0, 0.72);
    max-width: ${(props) => props.$maxWidth || '600px'};
    width: 94vw;
    margin: 16px auto;
  }
`
