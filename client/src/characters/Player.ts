import Phaser from 'phaser'
import { PlayerBehavior } from '../../../types/PlayerBehavior'
import { IAvatarCustomization } from '../../../types/IOfficeState'
import { ensureCustomAvatarTexture } from '../utils/AvatarCustomizer'
/**
 * shifting distance for sitting animation
 * format: direction: [xShift, yShift, depthShift]
 */
export const sittingShiftData = {
  up: [0, 3, -10],
  down: [0, 3, 1],
  left: [0, -8, 10],
  right: [0, -8, 10],
}

export function extractBaseCharacterName(textureOrAnim: string): string {
  if (!textureOrAnim) return 'adam'
  const firstPart = textureOrAnim.split('_')[0].toLowerCase()
  if (['adam', 'ash', 'lucy', 'nancy'].includes(firstPart)) {
    return firstPart
  }
  return 'adam'
}

export default class Player extends Phaser.Physics.Arcade.Sprite {
  playerId: string
  playerTexture: string
  characterName: string
  playerBehavior = PlayerBehavior.IDLE
  readyToConnect = false
  videoConnected = false
  playerName: Phaser.GameObjects.Text
  playerStatusCircle?: Phaser.GameObjects.Arc
  statusColor = '#107c41'
  playerContainer: Phaser.GameObjects.Container
  private playerDialogBubble: Phaser.GameObjects.Container
  private pinnedDialogBubble: Phaser.GameObjects.Container
  private pinnedBubbleHeight = 0
  private pinnedChatText = ''
  private timeoutID?: number
  avatarCustomization: IAvatarCustomization = {
    skinColor: '#f5cfa0',
    hairColor: '#4a3728',
    outfitType: 'casual',
    outfitColor: '#3b82f6',
  }

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    id: string,
    frame?: string | number
  ) {
    super(scene, x, y, texture, frame)

    this.playerId = id
    this.characterName = extractBaseCharacterName(texture)
    this.playerTexture = texture
    this.setDepth(Math.max(0, this.y))

    this.anims.play(`${this.playerTexture}_idle_down`, true)

    this.playerContainer = this.scene.add.container(this.x, this.y - 30).setDepth(5000)

    // add pinnedDialogBubble & dialogBubble to playerContainer
    this.pinnedDialogBubble = this.scene.add.container(0, 0).setDepth(5000)
    this.playerContainer.add(this.pinnedDialogBubble)

    this.playerDialogBubble = this.scene.add.container(0, 0).setDepth(5000)
    this.playerContainer.add(this.playerDialogBubble)

    // add playerName to playerContainer
    this.playerName = this.scene.add
      .text(0, 0, '')
      .setFontFamily('-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif')
      .setFontSize(12)
      .setFontStyle('bold')
      .setResolution(Math.max(3, (window.devicePixelRatio || 1) * 2))
      .setColor('#ffffff')
      .setStroke('#000000', 3)
      .setOrigin(0.5)
    this.playerContainer.add(this.playerName)

    // add playerStatusCircle to playerContainer
    this.playerStatusCircle = this.scene.add
      .circle(0, 0, 4.5, 0x107c41)
      .setStrokeStyle(1.5, 0x000000, 0.8)
    this.playerContainer.add(this.playerStatusCircle)
    this.playerStatusCircle.setVisible(false)

    // Sửa đổi 3: Loại bỏ Physics khỏi playerContainer để tránh trôi lệch khi nhân vật va chạm tường
  }

  updatePlayerNameAndStatus(name?: string, statusColor?: string) {
    if (name !== undefined) {
      this.playerName.setText(name)
    }
    if (statusColor !== undefined && statusColor !== '') {
      this.statusColor = statusColor
      const colorNum = parseInt(statusColor.replace('#', '0x'), 16)
      if (this.playerStatusCircle) {
        this.playerStatusCircle.setFillStyle(isNaN(colorNum) ? 0x107c41 : colorNum)
      }
    }
    this.layoutNameAndStatus()
    if (this.pinnedChatText) {
      this.updatePinnedDialogBubble(this.pinnedChatText)
    }
  }

  layoutNameAndStatus() {
    if (!this.playerStatusCircle || !this.playerName) return
    if (!this.playerName.text) {
      this.playerStatusCircle.setVisible(false)
      return
    }
    this.playerStatusCircle.setVisible(true)
    const radius = 4.5
    const gap = 5
    const textWidth = this.playerName.width
    const totalWidth = radius * 2 + gap + textWidth

    this.playerStatusCircle.setPosition(Math.round(-totalWidth / 2 + radius), 0)
    this.playerName.setPosition(Math.round(-totalWidth / 2 + radius * 2 + gap + textWidth / 2), 0)
  }

  private getDialogBubbleBaseBottomY() {
    return -Math.max(this.playerName.height, 14) / 2 - 3
  }

  private layoutDialogBubbles() {
    if (this.pinnedBubbleHeight > 0) {
      // Hiển thị hộp thoại chat mới ở phía trên đoạn chat đang được ghim
      this.playerDialogBubble.setY(-(this.pinnedBubbleHeight + 6))
    } else {
      this.playerDialogBubble.setY(0)
    }
  }

  updateDialogBubble(content: string) {
    this.clearDialogBubble()

    // preprocessing for dialog bubble text (maximum 70 characters)
    const dialogBubbleText = content.length <= 70 ? content : content.substring(0, 70).concat('...')

    const innerText = this.scene.add
      .text(0, 0, dialogBubbleText, { wordWrap: { width: 165, useAdvancedWrap: true } })
      .setFontFamily('-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif')
      .setFontSize(12)
      .setResolution(3)
      .setColor('#000000')
      .setOrigin(0.5)

    // set dialogBox slightly larger than the text in it
    const innerTextHeight = innerText.height
    const innerTextWidth = innerText.width
    const padX = 5
    const padY = 2
    const dialogBoxWidth = innerTextWidth + padX * 2
    const dialogBoxHeight = innerTextHeight + padY * 2
    const dialogBoxX = -dialogBoxWidth / 2
    const dialogBoxY = this.getDialogBubbleBaseBottomY() - dialogBoxHeight

    innerText.setPosition(0, dialogBoxY + dialogBoxHeight / 2)

    this.playerDialogBubble.add(
      this.scene.add
        .graphics()
        .fillStyle(0xffffff, 1)
        .fillRoundedRect(dialogBoxX, dialogBoxY, dialogBoxWidth, dialogBoxHeight, 3)
        .lineStyle(1, 0x000000, 1)
        .strokeRoundedRect(dialogBoxX, dialogBoxY, dialogBoxWidth, dialogBoxHeight, 3)
    )
    this.playerDialogBubble.add(innerText)

    this.layoutDialogBubbles()

    // After 6 seconds, clear the dialog bubble
    this.timeoutID = window.setTimeout(() => {
      this.clearDialogBubble()
    }, 6000)
  }

  updatePinnedDialogBubble(content: string) {
    this.clearPinnedDialogBubble()

    const trimmed = (content || '').trim()
    if (!trimmed) return

    this.pinnedChatText = trimmed

    // preprocessing for pinned dialog bubble text (maximum 70 characters)
    const bubbleText = trimmed.length <= 70 ? trimmed : trimmed.substring(0, 70).concat('...')

    const innerText = this.scene.add
      .text(0, 0, bubbleText, { wordWrap: { width: 155, useAdvancedWrap: true } })
      .setFontFamily('-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif')
      .setFontSize(12)
      .setResolution(3)
      .setColor('#78350f')
      .setOrigin(0.5)

    const pinAreaWidth = 14
    const padX = 7
    const padY = 4
    const boxWidth = pinAreaWidth + innerText.width + padX * 2
    const boxHeight = Math.max(innerText.height, 14) + padY * 2
    const boxX = -boxWidth / 2
    const boxY = this.getDialogBubbleBaseBottomY() - boxHeight

    innerText.setPosition(boxX + padX + pinAreaWidth + innerText.width / 2, boxY + boxHeight / 2)

    const graphics = this.scene.add.graphics()
    graphics
      .fillStyle(0xfffbeb, 0.98)
      .fillRoundedRect(boxX, boxY, boxWidth, boxHeight, 5)
      .lineStyle(1.5, 0xf59e0b, 1)
      .strokeRoundedRect(boxX, boxY, boxWidth, boxHeight, 5)

    // Vẽ biểu tượng ghim ở bên trái đoạn chat được ghim
    const pinX = boxX + padX + 4
    const pinY = boxY + boxHeight / 2
    graphics
      .fillStyle(0xd97706, 1)
      .fillCircle(pinX, pinY - 3, 2.6)
      .fillStyle(0xf59e0b, 1)
      .fillRoundedRect(pinX - 3.5, pinY - 1.5, 7, 2.4, 1)
      .lineStyle(1.5, 0x92400e, 1)
      .lineBetween(pinX, pinY + 0.9, pinX, pinY + 4.8)

    this.pinnedDialogBubble.add(graphics)
    this.pinnedDialogBubble.add(innerText)
    this.pinnedBubbleHeight = boxHeight
    this.layoutDialogBubbles()
  }

  clearPinnedDialogBubble() {
    this.pinnedChatText = ''
    this.pinnedBubbleHeight = 0
    if (this.pinnedDialogBubble?.scene) {
      this.pinnedDialogBubble.removeAll(true)
    }
    if (this.playerDialogBubble?.scene) {
      this.layoutDialogBubbles()
    }
  }

  refreshCustomTexture() {
    this.playerTexture = ensureCustomAvatarTexture(
      this.scene,
      this.characterName,
      this.avatarCustomization
    )
    this.setTexture(this.playerTexture)
    if (this.anims.currentAnim) {
      const parts = this.anims.currentAnim.key.split('_')
      const animSuffix = parts.slice(parts.length - 2).join('_')
      const newAnimKey = `${this.playerTexture}_${animSuffix}`
      if (this.anims.currentAnim.key !== newAnimKey && this.scene.anims.exists(newAnimKey)) {
        this.anims.play(newAnimKey, true)
      }
    }
  }

  applyAppearance(baseCharacter: string, config: IAvatarCustomization) {
    this.characterName = extractBaseCharacterName(baseCharacter)
    this.avatarCustomization = { ...config }
    this.refreshCustomTexture()
  }

  private clearDialogBubble() {
    clearTimeout(this.timeoutID)
    if (this.playerDialogBubble?.scene) {
      this.playerDialogBubble.removeAll(true)
    }
  }

  destroy(fromScene?: boolean) {
    clearTimeout(this.timeoutID)
    super.destroy(fromScene)
  }
}
