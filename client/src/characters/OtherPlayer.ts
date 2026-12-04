import Phaser from 'phaser'
import Player, { extractBaseCharacterName } from './Player'
import MyPlayer from './MyPlayer'
import Chair from '../items/Chair'
import { sittingShiftData } from './Player'
import WebRTC from '../web/WebRTC'
import { Event, phaserEvents } from '../events/EventCenter'
import { OutfitType } from '../../../types/IOfficeState'

export default class OtherPlayer extends Player {
  private targetPosition: [number, number]
  private lastUpdateTimestamp?: number
  private connectionBufferTime = 0
  private connected = false
  private myPlayer?: MyPlayer
  private chairOnSit?: Chair
  skinColor = '#f5cfa0'
  hairColor = '#4a3728'
  outfitType: OutfitType = 'casual'
  outfitColor = '#3b82f6'
  floor = 1

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    id: string,
    name: string,
    frame?: string | number
  ) {
    super(scene, x, y, texture, id, frame)
    this.targetPosition = [x, y]

    this.updatePlayerNameAndStatus(name, '#107c41')
    // Đã gỡ bỏ playContainerBody
  }

  makeCall(myPlayer: MyPlayer, webRTC: WebRTC) {
    this.myPlayer = myPlayer
    const myPlayerId = myPlayer.playerId
    if (
      !this.connected &&
      this.connectionBufferTime >= 750 &&
      myPlayer.readyToConnect &&
      this.readyToConnect &&
      myPlayer.videoConnected &&
      myPlayerId > this.playerId
    ) {
      webRTC.connectToNewUser(this.playerId)
      this.connected = true
      this.connectionBufferTime = 0
    }
  }

  updateOtherPlayer(field: string, value: number | string | boolean) {
    switch (field) {
      case 'name':
        if (typeof value === 'string') {
          this.updatePlayerNameAndStatus(value, undefined)
        }
        break

      case 'statusColor':
        if (typeof value === 'string') {
          this.updatePlayerNameAndStatus(undefined, value)
        }
        break

      case 'x':
        if (typeof value === 'number') {
          this.targetPosition[0] = value
        }
        break

      case 'y':
        if (typeof value === 'number') {
          this.targetPosition[1] = value
        }
        break

      case 'anim':
        if (typeof value === 'string') {
          const detectedBase = extractBaseCharacterName(value)
          if (detectedBase && detectedBase !== this.characterName) {
            this.characterName = detectedBase
            this.refreshCustomTexture()
          }
          const animParts = value.split('_')
          const animState = animParts[animParts.length - 2] || 'idle'
          const animDir = animParts[animParts.length - 1] || 'down'
          const customAnimKey = `${this.playerTexture}_${animState}_${animDir}`
          if (this.anims.animationManager.exists(customAnimKey)) {
            this.anims.play(customAnimKey, true)
          } else if (this.anims.animationManager.exists(value)) {
            this.anims.play(value, true)
          }
          this.syncChairOccupancy(animState === 'sit')
        }
        break

      case 'skinColor':
        if (typeof value === 'string') {
          this.skinColor = value
          this.avatarCustomization.skinColor = value
          this.refreshCustomTexture()
        }
        break

      case 'hairColor':
        if (typeof value === 'string') {
          this.hairColor = value
          this.avatarCustomization.hairColor = value
          this.refreshCustomTexture()
        }
        break

      case 'outfitType':
        if (typeof value === 'string') {
          this.outfitType = value as OutfitType
          this.avatarCustomization.outfitType = this.outfitType
          this.refreshCustomTexture()
        }
        break

      case 'outfitColor':
        if (typeof value === 'string') {
          this.outfitColor = value
          this.avatarCustomization.outfitColor = value
          this.refreshCustomTexture()
        }
        break

      case 'readyToConnect':
        if (typeof value === 'boolean') {
          this.readyToConnect = value
        }
        break

      case 'videoConnected':
        if (typeof value === 'boolean') {
          this.videoConnected = value
          if (!value && this.connected) {
            phaserEvents.emit(Event.PLAYER_DISCONNECTED, this.playerId)
            this.connected = false
          }
        }
        break

      case 'floor':
        if (typeof value === 'number') {
          this.floor = value
        }
        break

      case 'pinnedChat':
        if (typeof value === 'string') {
          this.updatePinnedDialogBubble(value)
        }
        break
    }
  }

  private syncChairOccupancy(isSitting: boolean) {
    const gameScene = this.scene as any
    if (!gameScene?.chairsGroup) return

    if (isSitting) {
      let closestChair: Chair | null = null
      let minDist = 48
      gameScene.chairsGroup.getChildren().forEach((c: any) => {
        const ch = c as Chair
        const dist = Phaser.Math.Distance.Between(this.x, this.y, ch.x, ch.y)
        if (dist < minDist) {
          minDist = dist
          closestChair = ch
        }
      })
      if (closestChair) {
        if (this.chairOnSit && this.chairOnSit !== closestChair) {
          if (this.chairOnSit.occupiedBy === this.playerId) {
            this.chairOnSit.occupiedBy = null
            this.chairOnSit.clearDialogBox()
          }
        }
        this.chairOnSit = closestChair
        closestChair.occupiedBy = this.playerId
        closestChair.clearDialogBox()
      }
    } else {
      if (this.chairOnSit) {
        if (this.chairOnSit.occupiedBy === this.playerId) {
          this.chairOnSit.occupiedBy = null
          this.chairOnSit.clearDialogBox()
        }
        this.chairOnSit = undefined
      }
    }
  }

  destroy(fromScene?: boolean) {
    this.syncChairOccupancy(false)
    this.playerContainer.destroy()

    super.destroy(fromScene)
  }

  /** preUpdate is called every frame for every game object. */
  preUpdate(t: number, dt: number) {
    super.preUpdate(t, dt)

    // if Phaser has not updated the canvas (when the game tab is not active) for more than 1 sec
    // directly snap player to their current locations
    if (this.lastUpdateTimestamp && t - this.lastUpdateTimestamp > 750) {
      this.lastUpdateTimestamp = t
      this.x = this.targetPosition[0]
      this.y = this.targetPosition[1]
      this.body.reset(this.targetPosition[0], this.targetPosition[1])
      this.playerContainer.setPosition(this.targetPosition[0], this.targetPosition[1] - 30)
      return
    }

    this.lastUpdateTimestamp = t
    this.setDepth(Math.max(0, this.y)) // change player.depth based on player.y, clamping to at least 0

    const animKey = this.anims.currentAnim ? this.anims.currentAnim.key : ''
    const animParts = animKey ? animKey.split('_') : []
    const animState = animParts.length >= 2 ? animParts[animParts.length - 2] : ''
    const isSitting = animState === 'sit'

    if (isSitting) {
      const animDir = animParts[animParts.length - 1]
      const sittingShift = (sittingShiftData as any)[animDir]
      if (sittingShift) {
        // set hardcoded depth (differs between directions) if player sits down
        this.setDepth(this.depth + sittingShift[2])
      }
      if (!this.chairOnSit) {
        this.syncChairOccupancy(true)
      }
    } else if (this.chairOnSit) {
      this.syncChairOccupancy(false)
    }

    const speed = 200 // speed is in unit of pixels per second
    const delta = (speed / 1000) * dt // minimum distance that a player can move in a frame (dt is in unit of ms)
    let dx = this.targetPosition[0] - this.x
    let dy = this.targetPosition[1] - this.y

    // if the player is close enough to the target position, directly snap the player to that position
    if (Math.abs(dx) < delta) {
      this.x = this.targetPosition[0]
      this.playerContainer.x = this.targetPosition[0]
      dx = 0
    }
    if (Math.abs(dy) < delta) {
      this.y = this.targetPosition[1]
      this.playerContainer.y = this.targetPosition[1] - 30
      dy = 0
    }

    // if the player is still far from target position, impose a constant velocity towards it
    let vx = 0
    let vy = 0
    if (dx > 0) vx += speed
    else if (dx < 0) vx -= speed
    if (dy > 0) vy += speed
    else if (dy < 0) vy -= speed

    // update character velocity
    this.setVelocity(vx, vy)
    if (vx !== 0 || vy !== 0) {
      this.body.velocity.setLength(speed)
    } else {
      this.body.reset(this.x, this.y)
    }

    // Tự động đồng bộ animation chạy/đứng theo hướng chuyển động thực tế
    if (!isSitting) {
      if (vx !== 0 || vy !== 0 || Math.abs(this.targetPosition[0] - this.x) > 2 || Math.abs(this.targetPosition[1] - this.y) > 2) {
        let dir = 'down'
        const moveX = vx !== 0 ? vx : (this.targetPosition[0] - this.x)
        const moveY = vy !== 0 ? vy : (this.targetPosition[1] - this.y)
        if (Math.abs(moveX) > Math.abs(moveY)) {
          dir = moveX > 0 ? 'right' : 'left'
        } else {
          dir = moveY > 0 ? 'down' : 'up'
        }
        const runKey = `${this.playerTexture}_run_${dir}`
        if (this.anims.currentAnim?.key !== runKey && this.anims.animationManager.exists(runKey)) {
          this.anims.play(runKey, true)
        }
      } else if (vx === 0 && vy === 0 && dx === 0 && dy === 0) {
        if (this.anims.currentAnim && this.anims.currentAnim.key.includes('_run_')) {
          const parts = this.anims.currentAnim.key.split('_')
          const dir = parts[parts.length - 1] || 'down'
          const idleKey = `${this.playerTexture}_idle_${dir}`
          if (this.anims.animationManager.exists(idleKey)) {
            this.anims.play(idleKey, true)
          }
        }
      }
    }

    // Neo cứng container theo OtherPlayer
    this.playerContainer.setPosition(this.x, this.y - 30)

    // while currently connected with myPlayer
    // if myPlayer and the otherPlayer stop overlapping, delete video stream
    this.connectionBufferTime += dt
    if (
      this.connected &&
      !this.body.embedded &&
      this.body.touching.none &&
      this.connectionBufferTime >= 750
    ) {
      if (this.x < 610 && this.y > 515 && this.myPlayer!.x < 610 && this.myPlayer!.y > 515) return
      phaserEvents.emit(Event.PLAYER_DISCONNECTED, this.playerId)
      this.connectionBufferTime = 0
      this.connected = false
    }
  }
}

declare global {
  namespace Phaser.GameObjects {
    interface GameObjectFactory {
      otherPlayer(
        x: number,
        y: number,
        texture: string,
        id: string,
        name: string,
        frame?: string | number
      ): OtherPlayer
    }
  }
}

Phaser.GameObjects.GameObjectFactory.register(
  'otherPlayer',
  function (
    this: Phaser.GameObjects.GameObjectFactory,
    x: number,
    y: number,
    texture: string,
    id: string,
    name: string,
    frame?: string | number
  ) {
    const sprite = new OtherPlayer(this.scene, x, y, texture, id, name, frame)

    this.displayList.add(sprite)
    this.updateList.add(sprite)

    this.scene.physics.world.enableBody(sprite, Phaser.Physics.Arcade.DYNAMIC_BODY)

    const collisionScale = [6, 4]
    sprite.body
      .setSize(sprite.width * collisionScale[0], sprite.height * collisionScale[1])
      .setOffset(
        sprite.width * (1 - collisionScale[0]) * 0.5,
        sprite.height * (1 - collisionScale[1]) * 0.5 + 17
      )

    return sprite
  }
)
