import styled from 'styled-components'

export const SidebarCard = styled.div<{ $collapsed: boolean }>`
  position: relative;
  width: 248px;
  background: rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.45);
  padding: ${(props) => (props.$collapsed ? '8px 12px' : '10px 12px')};
  color: #f8fafc;
  user-select: none;
  pointer-events: auto;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  flex-direction: column;
  gap: 8px;

  @media (max-width: 600px) {
    width: calc(100vw - 32px);
  }
`

export const ToggleOpenPill = styled.div<{
  $accentBorder?: string
  $accentShadow?: string
  $accentChevron?: string
}>`
  position: relative;
  width: fit-content;
  display: flex;
  align-items: center;
  gap: 7px;
  background: rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  padding: 5px 12px 5px 6px;
  color: #f8fafc;
  cursor: pointer;
  user-select: none;
  pointer-events: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  animation: sidebarPillFadeIn 0.2s ease;

  @keyframes sidebarPillFadeIn {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  &:hover {
    background: rgba(30, 41, 59, 0.95);
    border-color: ${(props) => props.$accentBorder || 'rgba(56, 189, 248, 0.4)'};
    transform: translateX(3px);
    box-shadow: 0 6px 20px ${(props) => props.$accentShadow || 'rgba(56, 189, 248, 0.25)'};

    .chevron-icon {
      transform: translateX(2px);
      color: ${(props) => props.$accentChevron || '#38bdf8'};
    }
  }

  .label {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.5px;
    color: #f8fafc;
  }

  .chevron-icon {
    font-size: 16px;
    color: #94a3b8;
    transition: transform 0.2s ease, color 0.2s ease;
  }
`

export const PillIconCircle = styled.div<{
  $bg?: string
  $borderColor?: string
  $color?: string
}>`
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: ${(props) =>
    props.$bg || 'linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(14, 165, 233, 0.2))'};
  border: 1px solid ${(props) => props.$borderColor || 'rgba(56, 189, 248, 0.35)'};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${(props) => props.$color || '#38bdf8'};
  flex-shrink: 0;
`

export const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`

export const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`

export const IconBadge = styled.div<{
  $bg?: string
  $borderColor?: string
  $color?: string
}>`
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: ${(props) =>
    props.$bg || 'linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(14, 165, 233, 0.2))'};
  border: 1px solid ${(props) => props.$borderColor || 'rgba(56, 189, 248, 0.35)'};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${(props) => props.$color || '#38bdf8'};
`

export const TitleText = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;

  .name {
    font-size: 13px;
    font-weight: 700;
    color: #f8fafc;
    letter-spacing: 0.5px;
  }
`

export const HeaderRightGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`

export const ModuleList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 2px;
`

export const ModuleItem = styled.div<{ $accentColor: string }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  background: rgba(30, 41, 59, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(30, 41, 59, 0.85);
    border-color: ${(props) => props.$accentColor};
    transform: translateX(2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);

    .chevron {
      color: ${(props) => props.$accentColor};
      transform: translateX(2px);
    }
  }

  .chevron {
    color: #64748b;
    transition: all 0.2s ease;
  }
`

export const ModuleLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  overflow: hidden;
  min-width: 0;
`

export const ModuleIconBox = styled.div<{ $color: string; $bg: string }>`
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: ${(props) => props.$bg};
  border: 1px solid ${(props) => props.$color}40;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${(props) => props.$color};
  flex-shrink: 0;
`

export const ModuleTextBlock = styled.div`
  display: flex;
  flex-direction: column;
  overflow: hidden;
  line-height: 1.25;

  .module-title {
    font-size: 13px;
    font-weight: 600;
    color: #f8fafc;
  }

  .module-sub {
    font-size: 11px;
    color: #94a3b8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`

export const FooterNote = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 4px 0 4px;
  font-size: 10px;
  color: #64748b;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
`
