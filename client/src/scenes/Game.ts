import Phaser from 'phaser'

import { createCharacterAnims } from '../anims/CharacterAnims'

import Item from '../items/Item'
import Chair from '../items/Chair'
import Computer from '../items/Computer'
import Whiteboard from '../items/Whiteboard'
import '../characters/MyPlayer'
import '../characters/OtherPlayer'
import MyPlayer from '../characters/MyPlayer'
import OtherPlayer from '../characters/OtherPlayer'
import PlayerSelector from '../characters/PlayerSelector'
import Player, { extractBaseCharacterName } from '../characters/Player'
import Network from '../services/Network'
import { IPlayer, OutfitType } from '../../../types/IOfficeState'
import { PlayerBehavior } from '../../../types/PlayerBehavior'
import { ItemType } from '../../../types/Items'

import store from '../stores'
import { setFocused, setShowChat } from '../stores/ChatStore'
import {
  setErrorNotice,
  setSuccessNotice,
  setSelectedTool,
  setCloneTemplate,
  setCloneTemplates,
  setCloneContinuous,
  setSelectedFurnitureIds,
  clearSelectedFurnitureIds,
  setCurrentFloor,
  addOrUpdateRoom,
  addOrUpdateFurniture,
} from '../stores/WorkspaceStore'
import { setLoggedIn } from '../stores/UserStore'
import { setMeetingData } from '../stores/MeetingStore'
import { NavKeys, Keyboard } from '../../../types/KeyboardState'
import { Pathfinder } from '../utils/Pathfinder'
import { phaserEvents, Event } from '../events/EventCenter'
import {
  registerFurnitureTextures,
  ensureCustomRugTexture,
  ensureVaseTexture,
  ensureGrassTexture,
  isAutumnGrass,
  getFlowerTypeFromItem,
  ensureModularTableTexture,
  ensureWoodenChairTexture,
  ensureSingleSofaTexture,
  ensureModularSofaTexture,
} from '../utils/FurnitureTextures'

export default class Game extends Phaser.Scene {
  network!: Network
  private cursors!: NavKeys
  private keyE!: Phaser.Input.Keyboard.Key
  private keyR!: Phaser.Input.Keyboard.Key
  private map!: Phaser.Tilemaps.Tilemap
  private groundLayer!: Phaser.Tilemaps.TilemapLayer
  private gridOverlay?: Phaser.GameObjects.Grid
  private ghostMarker?: Phaser.GameObjects.Rectangle
  myPlayer!: MyPlayer
  private playerSelector!: Phaser.GameObjects.Zone
  private otherPlayers!: Phaser.Physics.Arcade.Group
  private otherPlayerMap = new Map<string, OtherPlayer>()
  computerMap = new Map<string, Computer>()
  private whiteboardMap = new Map<string, Whiteboard>()
  private pathfinder?: Pathfinder
  private targetMarker?: Phaser.GameObjects.Arc

  // Gather Town Mapmaker state
  private furnitureMap = new Map<string, Phaser.GameObjects.GameObject>()
  private roomZonesMap = new Map<
    string,
    { graphics: Phaser.GameObjects.Graphics; text: Phaser.GameObjects.Text }
  >()
  private isDraggingRoom = false
  private roomStartTile: { x: number; y: number } | null = null
  private roomDragGraphics?: Phaser.GameObjects.Graphics
  private roomDragText?: Phaser.GameObjects.Text
  private areaSelectGraphics?: Phaser.GameObjects.Graphics
  private areaSelectText?: Phaser.GameObjects.Text
  private selectedHighlightGraphics?: Phaser.GameObjects.Graphics
  private isAreaSelecting = false
  private areaSelectStartTile: { x: number; y: number } | null = null
  private roomWallsMap = new Map<string, Phaser.GameObjects.GameObject[]>()
  private isRightClickDragging = false
  private panLastPointerX = 0
  private panLastPointerY = 0
  private chairsGroup!: Phaser.Physics.Arcade.StaticGroup
  private computersGroup!: Phaser.Physics.Arcade.StaticGroup
  private whiteboardsGroup!: Phaser.Physics.Arcade.StaticGroup
  private obstaclesGroup!: Phaser.Physics.Arcade.StaticGroup

  // Hệ thống Tầng (Floors)
  currentFloor = 1
  private floorDoorsMap = new Map<string, { container: Phaser.GameObjects.Container }>()
  private doorCooldown = 0

  // Kiểm soát quyền truy cập phòng họp riêng tư
  private lastSafeTilePos: { x: number; y: number } | null = null
  private lastRestrictedNoticeTime = 0
  private lastMeetingBadgeCheckTime = 0
  private privateRoomBarriers = new Map<string, Phaser.GameObjects.GameObject>()

  constructor() {
    super('game')
  }

  registerKeys() {
    this.cursors = {
      ...this.input.keyboard.createCursorKeys(),
      ...(this.input.keyboard.addKeys('W,S,A,D') as Keyboard),
    }

    this.keyE = this.input.keyboard.addKey('E')
    this.keyR = this.input.keyboard.addKey('R')

    // Bắt sự kiện phím R và E ngay lập tức khi vừa nhấn xuống (KeyDown event-driven)
    // Loại bỏ hoàn toàn độ trễ của cơ chế polling và triệt tiêu lỗi phải bấm 2 lần (double R)
    this.keyR.on('down', () => {
      const state = store.getState()
      if (state.chat.focused) return
      if (this.myPlayer && this.network) {
        this.myPlayer.interactR(this.network)
      }
    })

    this.keyE.on('down', () => {
      const state = store.getState()
      if (state.chat.focused) return
      if (this.myPlayer && this.network) {
        this.myPlayer.interactE(this.network)
      }
    })

    this.input.keyboard.disableGlobalCapture()
    this.input.keyboard.on('keydown-ENTER', () => {
      store.dispatch(setShowChat(true))
      store.dispatch(setFocused(true))
    })
    this.input.keyboard.on('keydown-ESC', () => {
      const state = store.getState()
      if (state.workspace.selectedFurnitureIds?.length > 0) {
        store.dispatch(clearSelectedFurnitureIds())
        this.drawSelectedHighlights([])
        store.dispatch(setSuccessNotice('Đã hủy chọn các nội thất.'))
        return
      }
      if (state.workspace.selectedTool) {
        store.dispatch(setSelectedTool(null))
        store.dispatch(setCloneTemplate(null))
        store.dispatch(setCloneTemplates([]))
        store.dispatch(setCloneContinuous(false))
        store.dispatch(setSuccessNotice('Đã dừng chế độ đặt / nhân bản.'))
        return
      }
      store.dispatch(setShowChat(false))
    })
    this.input.keyboard.on('keydown-DELETE', () => {
      const state = store.getState()
      if (state.workspace.selectedFurnitureIds?.length > 0) {
        const count = state.workspace.selectedFurnitureIds.length
        state.workspace.selectedFurnitureIds.forEach((id) => {
          this.network.removeFurniture(id)
        })
        store.dispatch(clearSelectedFurnitureIds())
        this.drawSelectedHighlights([])
        store.dispatch(setSuccessNotice(`Đã xóa nhanh ${count} nội thất khỏi bản đồ!`))
      }
    })
    this.input.keyboard.on('keydown-BACKSPACE', () => {
      const state = store.getState()
      if (state.workspace.selectedFurnitureIds?.length > 0) {
        const count = state.workspace.selectedFurnitureIds.length
        state.workspace.selectedFurnitureIds.forEach((id) => {
          this.network.removeFurniture(id)
        })
        store.dispatch(clearSelectedFurnitureIds())
        this.drawSelectedHighlights([])
        store.dispatch(setSuccessNotice(`Đã xóa nhanh ${count} nội thất khỏi bản đồ!`))
      }
    })
  }

  disableKeys() {
    this.input.keyboard.enabled = false
  }

  enableKeys() {
    this.input.keyboard.enabled = true
  }

  create(data: { network: Network }) {
    if (!data.network) {
      throw new Error('server instance missing')
    } else {
      this.network = data.network
    }

    this.registerKeys()
    createCharacterAnims(this.anims)
    registerFurnitureTextures(this)

    // Khởi tạo các nhóm vật lý tương tác
    this.chairsGroup = this.physics.add.staticGroup({ classType: Chair })
    this.computersGroup = this.physics.add.staticGroup({ classType: Computer })
    this.whiteboardsGroup = this.physics.add.staticGroup({ classType: Whiteboard })
    this.obstaclesGroup = this.physics.add.staticGroup()

    // Khởi tạo kích thước sàn gạch theo Workspace đã chọn (Nhỏ: 20x20, Vừa: 50x50, Lớn: 70x70, Siêu lớn: 100x100)
    const wsState = store.getState().workspace
    let wsWidth = (this.network as any).room?.state?.workspace?.width || wsState.workspace?.width
    let wsHeight = (this.network as any).room?.state?.workspace?.height || wsState.workspace?.height
    const sizeType = (this.network as any).room?.state?.workspace?.sizeType || wsState.workspace?.sizeType

    if (!wsWidth || !wsHeight || (wsWidth === 50 && sizeType === 'SMALL')) {
      if (sizeType === 'SMALL') {
        wsWidth = 20
        wsHeight = 20
      } else if (sizeType === 'LARGE') {
        wsWidth = 70
        wsHeight = 70
      } else if (sizeType === 'XLARGE') {
        wsWidth = 100
        wsHeight = 100
      } else {
        wsWidth = 50
        wsHeight = 50
      }
    }
    wsWidth = Math.max(20, Number(wsWidth) || 50)
    wsHeight = Math.max(20, Number(wsHeight) || 50)
    const mapWidthInPixels = wsWidth * 32
    const mapHeightInPixels = wsHeight * 32

    // Tạo bản đồ sàn gạch sạch sẽ (không có bất kỳ thiết kế nào trên map khi mới tạo)
    this.map = this.make.tilemap({
      tileWidth: 32,
      tileHeight: 32,
      width: wsWidth,
      height: wsHeight,
    })
    const FloorAndGround = this.map.addTilesetImage('FloorAndGround', 'tiles_wall', 32, 32, 0, 0, 0)!
    this.groundLayer = this.map.createBlankLayer('Ground', FloorAndGround)!
    this.groundLayer.setDepth(-1000)
    // Lát toàn bộ mặt sàn bằng sàn gạch bình thường đúng theo kích thước được chọn
    this.groundLayer.fill(411, 0, 0, wsWidth, wsHeight)

    // Khởi tạo player tại tâm của sàn gạch với nhân vật đã được thiết lập từ trang chủ
    const userState = store.getState().user
    const charName = userState.playerName || 'Guest'
    const charAvatar = userState.avatar || 'adam'
    const customization = {
      skinColor: userState.skinColor || '#f5cfa0',
      hairColor: userState.hairColor || '#4a3728',
      outfitType: userState.outfitType || 'casual',
      outfitColor: userState.outfitColor || '#3b82f6',
    }

    const spawnX = Math.floor(wsWidth / 2) * 32 + 16
    const spawnY = Math.floor(wsHeight / 2) * 32 + 16
    this.myPlayer = this.add.myPlayer(spawnX, spawnY, charAvatar, this.network.mySessionId)
    this.myPlayer.setCollideWorldBounds(true)
    this.playerSelector = new PlayerSelector(this, spawnX, spawnY, 96, 96)
    this.myPlayer.playerSelector = this.playerSelector

    // Tự động áp dụng tên, ngoại hình và kết nối ngay vào Workspace
    try {
      this.myPlayer.setPlayerName(charName)
      if (userState.currentStatus) {
        this.myPlayer.setPlayerStatus(userState.currentStatus.color, userState.currentStatus.name)
      }
      this.myPlayer.setCharacterCustomization(charAvatar, customization)
      const animKey = this.myPlayer.anims?.currentAnim?.key || `${charAvatar}_idle_down`
      this.network.updatePlayer(spawnX, spawnY, animKey)
      this.network.updatePlayerName(charName, customization, {
        statusColor: userState.currentStatus?.color || '#107c41',
        statusName: userState.currentStatus?.name || 'Sẵn sàng',
      })
    } catch (e) {
      console.warn('Error setting initial player appearance in Game.create:', e)
    }

    // Kiểm tra cấu hình xem Workspace có bắt buộc xác thực tài khoản User hay không
    const targetRoomId = (this.network as any).room?.id || store.getState().room.roomId
    const storedAuth = targetRoomId ? sessionStorage.getItem(`ws_auth_${targetRoomId}`) : null
    const wsRequireLogin = (this.network as any).room?.metadata?.requireLogin
    const wsOwnerId = (this.network as any).room?.metadata?.ownerId
    const isOwner = wsOwnerId && wsOwnerId === userState.userId

    // Nếu Workspace không yêu cầu đăng nhập, hoặc user là chủ sở hữu, hoặc user đã xác thực tài khoản:
    // Tự động kết nối và vào thẳng không gian văn phòng ảo
    if (!wsRequireLogin || isOwner || storedAuth) {
      try {
        this.network.readyToConnect()
      } catch (e) {}
      store.dispatch(setLoggedIn(true))
    }

    this.otherPlayers = this.physics.add.group({ classType: OtherPlayer })

    // Camera follow & world bounds theo đúng kích thước sàn gạch (mở rộng 10 ô để thấy sky bên ngoài)
    const skyMargin = 10 * (this.map?.tileWidth || 32)
    this.physics.world.setBounds(0, 0, mapWidthInPixels, mapHeightInPixels)
    this.cameras.main.setBounds(
      -skyMargin,
      -skyMargin,
      mapWidthInPixels + skyMargin * 2,
      mapHeightInPixels + skyMargin * 2
    )
    const initialMinZoom = this.getMinZoom()
    this.cameras.main.zoom = Math.max(1.2, initialMinZoom)
    this.cameras.main.centerOn(spawnX, spawnY)
    this.cameras.main.startFollow(this.myPlayer, true, 0.1, 0.1)
    if (this.myPlayer) {
      this.myPlayer.setVisible(true)
      this.myPlayer.setAlpha(1)
      if (this.myPlayer.playerContainer) {
        this.myPlayer.playerContainer.setVisible(true)
        this.myPlayer.playerContainer.setAlpha(1)
      }
    }

    this.scale.on('resize', () => {
      this.clampCameraZoom()
    })

    this.physics.add.collider(this.myPlayer, this.obstaclesGroup, (player, obstacle) => {
      for (const [roomId, barrier] of this.privateRoomBarriers.entries()) {
        if (barrier === obstacle) {
          const now = this.time.now
          if (now - this.lastRestrictedNoticeTime > 2500) {
            this.lastRestrictedNoticeTime = now
            store.dispatch(
              setErrorNotice(
                'Phòng này đang họp, bạn không được mời để tham gia cuộc họp này, vui lòng liên hệ chủ phòng'
              )
            )
          }
          break
        }
      }
    })

    this.physics.add.overlap(
      this.playerSelector,
      [this.chairsGroup, this.computersGroup, this.whiteboardsGroup],
      this.handleItemSelectorOverlap,
      undefined,
      this
    )

    this.physics.add.overlap(
      this.myPlayer,
      this.otherPlayers,
      this.handlePlayersOverlap,
      undefined,
      this
    )

    // Gather Town Mapmaker: Lưới Grid Overlay 32x32 và Ghost Snapping Marker
    this.gridOverlay = this.add
      .grid(
        this.map.widthInPixels / 2,
        this.map.heightInPixels / 2,
        this.map.widthInPixels,
        this.map.heightInPixels,
        32,
        32,
        0x000000,
        0,
        0xffffff,
        0.05
      )
      .setDepth(-950)
      .setVisible(false)

    this.ghostMarker = this.add
      .rectangle(0, 0, 32, 32, 0x38bdf8, 0.45)
      .setStrokeStyle(2, 0xffffff, 0.9)
      .setDepth(9998)
      .setVisible(false)

    // Vô hiệu hóa menu chuột phải mặc định của trình duyệt để hỗ trợ kéo bản đồ bằng chuột phải
    this.input.mouse?.disableContextMenu()
    if (this.game.canvas) {
      this.game.canvas.oncontextmenu = (e: MouseEvent) => e.preventDefault()
    }
    const handleWindowMouseUp = (e: MouseEvent) => {
      if (e.button === 2) {
        this.isRightClickDragging = false
      }
    }
    window.addEventListener('mouseup', handleWindowMouseUp)

    // Xây dựng bộ tìm đường A* (Pathfinder)
    this.rebuildPathfinder()

    // Register network multiplayer event listeners
    this.network.onPlayerJoined(this.handlePlayerJoined, this)
    this.network.onPlayerLeft(this.handlePlayerLeft, this)
    this.network.onMyPlayerReady(this.handleMyPlayerReady, this)
    this.network.onMyPlayerVideoConnected(this.handleMyVideoConnected, this)
    this.network.onPlayerUpdated(this.handlePlayerUpdated, this)
    this.network.onItemUserAdded(this.handleItemUserAdded, this)
    this.network.onItemUserRemoved(this.handleItemUserRemoved, this)
    this.network.onChatMessageAdded(this.handleChatMessageAdded, this)

    // Khởi tạo ngay lập tức tất cả người chơi đã có mặt trước đó trong phòng
    if ((this.network as any).room?.state?.players) {
      (this.network as any).room.state.players.forEach((player: IPlayer, key: string) => {
        if (key !== this.network.mySessionId && player.name && player.name !== '') {
          this.handlePlayerJoined(player, key)
        }
      })
    }

    // [DYNAMIC MAPMAKER LOGIC]: Lắng nghe thay đổi từ Colyseus State
    const handleWorkspaceUpdated = (ws: any) => {
      if (
        ws &&
        ws.width &&
        ws.height &&
        this.map &&
        (this.map.width !== ws.width || this.map.height !== ws.height)
      ) {
        this.updateWorkspaceDimensions(ws.width, ws.height)
      } else {
        this.renderFloorDoors()
        this.refreshFloorVisibility()
      }
    }
    phaserEvents.on(Event.WORKSPACE_UPDATED, handleWorkspaceUpdated, this)

    phaserEvents.on(Event.FURNITURE_PLACED, this.handleFurniturePlaced, this)
    phaserEvents.on(Event.FURNITURE_REMOVED, this.handleFurnitureRemoved, this)

    phaserEvents.on(Event.ROOM_LAYOUT_ADDED, this.handleRoomLayoutAdded, this)
    phaserEvents.on(Event.ROOM_LAYOUT_REMOVED, this.handleRoomLayoutRemoved, this)
    phaserEvents.on(Event.DESIGN_MODE_TOGGLED, this.setDesignModeView, this)

    // Khởi tạo ngay lập tức tất cả các phân vùng phòng (mapRooms - phòng họp, phòng làm việc...) đã có trên bản đồ
    const existingRooms = store.getState().workspace.rooms || {}
    Object.values(existingRooms).forEach((room) => {
      this.handleRoomLayoutAdded(room)
    })
    if ((this.network as any).room?.state?.mapRooms) {
      (this.network as any).room.state.mapRooms.forEach((room: any, key: string) => {
        const roomData = {
          id: key,
          roomType: room.roomType,
          name: room.name,
          gridX: room.gridX,
          gridY: room.gridY,
          width: room.width,
          height: room.height,
          doorX: room.doorX,
          doorY: room.doorY,
          floor: room.floor || 1,
        }
        store.dispatch(addOrUpdateRoom(roomData))
        this.handleRoomLayoutAdded(roomData)
      })
    }

    // Khởi tạo ngay lập tức tất cả nội thất (furniture) đã có trên bản đồ
    const existingFurns = store.getState().workspace.furnitures || {}
    Object.values(existingFurns).forEach((furn) => {
      this.handleFurniturePlaced(furn)
    })
    if ((this.network as any).room?.state?.furniture) {
      (this.network as any).room.state.furniture.forEach((item: any, key: string) => {
        const furnData = {
          id: key,
          itemType: item.itemType,
          gridX: item.gridX,
          gridY: item.gridY,
          orientation: item.orientation,
          itemDirection: item.itemDirection,
          tint: item.tint,
          floor: item.floor || 1,
        }
        store.dispatch(addOrUpdateFurniture(furnData))
        this.handleFurniturePlaced(furnData)
      })
    }

    this.renderFloorDoors()
    this.refreshFloorVisibility()
    this.rebuildPathfinder()

    // Tải ngay thông tin phòng họp & lịch họp của Workspace để áp dụng quyền truy cập
    const currentWsId = (this.network as any).room?.id || store.getState().room.roomId
    if (currentWsId) {
      fetch(`/api/workspaces/${currentWsId}/meeting-data`)
        .then((res) => res.json())
        .then((data) => {
          if (data && data.success) {
            store.dispatch(
              setMeetingData({
                meetingRooms: data.meetingRooms || [],
                meetingBookings: data.meetingBookings || [],
              })
            )
            this.updateMeetingRoomBadges()
          }
        })
        .catch((e) => console.warn('Error fetching meeting data on game create:', e))
    }

    const handleMeetingDataUpdated = () => {
      this.updateMeetingRoomBadges()
    }
    phaserEvents.on('MEETING_DATA_UPDATED', handleMeetingDataUpdated, this)

    // Dọn dẹp toàn bộ event listeners và entity khi Scene dừng lại (tránh leak và duplicate listeners)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('mouseup', handleWindowMouseUp)
      phaserEvents.off('MEETING_DATA_UPDATED', handleMeetingDataUpdated, this)
      this.network.offPlayerJoined(this.handlePlayerJoined, this)
      this.network.offPlayerLeft(this.handlePlayerLeft, this)
      this.network.offMyPlayerReady(this.handleMyPlayerReady, this)
      this.network.offMyPlayerVideoConnected(this.handleMyVideoConnected, this)
      this.network.offPlayerUpdated(this.handlePlayerUpdated, this)
      this.network.offItemUserAdded(this.handleItemUserAdded, this)
      this.network.offItemUserRemoved(this.handleItemUserRemoved, this)
      this.network.offChatMessageAdded(this.handleChatMessageAdded, this)

      phaserEvents.off(Event.WORKSPACE_UPDATED, handleWorkspaceUpdated, this)
      phaserEvents.off(Event.FURNITURE_PLACED, this.handleFurniturePlaced, this)
      phaserEvents.off(Event.FURNITURE_REMOVED, this.handleFurnitureRemoved, this)
      phaserEvents.off(Event.ROOM_LAYOUT_ADDED, this.handleRoomLayoutAdded, this)
      phaserEvents.off(Event.ROOM_LAYOUT_REMOVED, this.handleRoomLayoutRemoved, this)
      phaserEvents.off(Event.DESIGN_MODE_TOGGLED, this.setDesignModeView, this)

      this.otherPlayerMap.forEach((player) => {
        this.otherPlayers.remove(player, true, true)
        player.destroy()
      })
      this.otherPlayerMap.clear()
    })

    // Hiệu ứng vòng tròn đánh dấu vị trí click chuột
    this.targetMarker = this.add.circle(0, 0, 8, 0x42eacb, 0.65)
    this.targetMarker.setStrokeStyle(2, 0xffffff, 0.9)
    this.targetMarker.setVisible(false)
    this.targetMarker.setDepth(9999)

    // Đồ họa Drag & Drop preview khi kéo thả phân vùng phòng
    this.roomDragGraphics = this.add.graphics().setDepth(9997)
    this.roomDragText = this.add
      .text(0, 0, '', {
        fontFamily: 'Arial',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#000000cc',
        padding: { x: 6, y: 3 },
      })
      .setDepth(9999)
      .setVisible(false)

    // Đồ họa quét chọn vùng nhiều nội thất (Shift + Kéo chuột)
    this.selectedHighlightGraphics = this.add.graphics().setDepth(9996)
    this.areaSelectGraphics = this.add.graphics().setDepth(9998)
    this.areaSelectText = this.add
      .text(0, 0, '', {
        fontFamily: 'Arial',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#ef4444dd',
        padding: { x: 8, y: 4 },
      })
      .setDepth(9999)
      .setVisible(false)

    // [CAMERA ZOOM]: Phóng to / Thu nhỏ bằng cuộn chuột (hoặc Ctrl + Scroll)
    this.input.on(
      'wheel',
      (pointer: Phaser.Input.Pointer, _gameObjects: any, _deltaX: number, deltaY: number) => {
        const rawEvent = pointer.event as WheelEvent | undefined
        const state = store.getState()
        const isDesign = state.workspace.designMode

        if (rawEvent) {
          rawEvent.preventDefault()
        }

        const zoomFactor = deltaY > 0 ? 0.9 : 1.1
        const currentZoom = this.cameras.main.zoom

        if (isDesign) {
          // Trong chế độ Design: Cho phép zoom nhỏ (tối thiểu 0.2) để nhìn thấy sky và tổng quát toàn bộ bản đồ
          const newZoom = Phaser.Math.Clamp(currentZoom * zoomFactor, 0.2, 3.5)
          this.cameras.main.setZoom(newZoom)
        } else {
          // Trong chế độ chơi: Cho phép thu nhỏ để thấy sky bên ngoài nhưng giới hạn ở phạm vi 3 ô
          const minZoom = this.getMinZoom()
          const maxZoom = Math.max(3.5, minZoom + 1.5)
          const newZoom = Phaser.Math.Clamp(currentZoom * zoomFactor, minZoom, maxZoom)
          this.cameras.main.setZoom(newZoom)
          this.clampCameraBounds()
        }
      }
    )

    // [GATHER MAPMAKER PREVIEW & DRAG]: Lắng nghe pointermove để hiển thị Ghost Preview snap to 32x32 và Right-Click Pan
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      // 1. Xử lý di chuyển bản đồ bằng chuột phải (Right-Click Drag to Pan)
      if (this.isRightClickDragging || pointer.rightButtonDown()) {
        const dx = (pointer.x - this.panLastPointerX) / this.cameras.main.zoom
        const dy = (pointer.y - this.panLastPointerY) / this.cameras.main.zoom
        this.cameras.main.scrollX -= dx
        this.cameras.main.scrollY -= dy
        this.panLastPointerX = pointer.x
        this.panLastPointerY = pointer.y
        if (!store.getState().workspace.designMode) {
          this.clampCameraBounds()
        }
        return
      }

      const state = store.getState()
      const isDesign = state.workspace.designMode
      const selectedTool = state.workspace.selectedTool

      if (this.gridOverlay) {
        this.gridOverlay.setVisible(isDesign)
      }

      if (!isDesign) {
        this.ghostMarker?.setVisible(false)
        if (this.roomDragGraphics) this.roomDragGraphics.clear()
        if (this.roomDragText) this.roomDragText.setVisible(false)
        return
      }

      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      const gridX = Math.floor(worldPoint.x / 32)
      const gridY = Math.floor(worldPoint.y / 32)
      const snapX = gridX * 32 + 16
      const snapY = gridY * 32 + 16

      const wsW = state.workspace.workspace.width || 30
      const wsH = state.workspace.workspace.height || 30

      // Nếu chuột nằm ngoài bản đồ
      if (gridX < 0 || gridY < 0 || gridX >= wsW || gridY >= wsH) {
        this.ghostMarker?.setVisible(false)
        if (this.roomDragGraphics) this.roomDragGraphics.clear()
        if (this.roomDragText) this.roomDragText.setVisible(false)
        if (this.areaSelectGraphics) this.areaSelectGraphics.clear()
        if (this.areaSelectText) this.areaSelectText.setVisible(false)
        return
      }

      // Quét chọn vùng nhiều nội thất khi giữ Shift
      if (this.isAreaSelecting && this.areaSelectStartTile) {
        this.ghostMarker?.setVisible(false)
        const clampedX = Math.max(0, Math.min(gridX, wsW - 1))
        const clampedY = Math.max(0, Math.min(gridY, wsH - 1))
        const startX = Math.max(0, Math.min(this.areaSelectStartTile.x, wsW - 1))
        const startY = Math.max(0, Math.min(this.areaSelectStartTile.y, wsH - 1))

        const minX = Math.min(startX, clampedX)
        const minY = Math.min(startY, clampedY)
        const w = Math.abs(clampedX - startX) + 1
        const h = Math.abs(clampedY - startY) + 1

        const furnituresInArea = Object.values(state.workspace.furnitures).filter(
          (f) => f.gridX >= minX && f.gridX < minX + w && f.gridY >= minY && f.gridY < minY + h
        )

        if (this.areaSelectGraphics) {
          this.areaSelectGraphics.clear()
          this.areaSelectGraphics.fillStyle(0xef4444, 0.22)
          this.areaSelectGraphics.fillRect(minX * 32, minY * 32, w * 32, h * 32)
          this.areaSelectGraphics.lineStyle(2, 0xf87171, 0.95)
          this.areaSelectGraphics.strokeRect(minX * 32, minY * 32, w * 32, h * 32)
        }

        if (this.areaSelectText) {
          this.areaSelectText.setText(
            `🧹 Quét chọn: ${furnituresInArea.length} nội thất (${w}x${h} ô)\nThả chuột để chọn và xóa nhanh`
          )
          this.areaSelectText.setPosition(minX * 32 + 6, minY * 32 + 6)
          this.areaSelectText.setVisible(true)
        }
        return
      }

      // 2. Khi chưa chọn công cụ (!selectedTool): Luôn hiển thị ô con trỏ design snap theo lưới 32x32
      if (!selectedTool) {
        if (this.roomDragGraphics) this.roomDragGraphics.clear()
        if (this.roomDragText) this.roomDragText.setVisible(false)
        if (this.ghostMarker) {
          this.ghostMarker.setSize(32, 32)
          this.ghostMarker.setPosition(snapX, snapY)
          this.ghostMarker.setFillStyle(0x38bdf8, 0.25)
          this.ghostMarker.setStrokeStyle(2, 0xffffff, 0.85)
          this.ghostMarker.setVisible(true)
        }
        return
      }

      // Chế độ PHÒNG: Xử lý kéo thả tạo Bounding Box
      if (selectedTool.startsWith('room_')) {
        const roomType = selectedTool.replace('room_', '')
        let roomColor = 0x38bdf8
        if (roomType === 'office') roomColor = 0x4ade80
        if (roomType === 'lounge') roomColor = 0xfb923c
        if (roomType === 'pantry') roomColor = 0xc084fc

        if (this.isDraggingRoom && this.roomStartTile) {
          this.ghostMarker?.setVisible(false)
          const wsW = state.workspace.workspace.width || 30
          const wsH = state.workspace.workspace.height || 30
          const clampedX = Math.max(0, Math.min(gridX, wsW - 1))
          const clampedY = Math.max(0, Math.min(gridY, wsH - 1))
          const startX = Math.max(0, Math.min(this.roomStartTile.x, wsW - 1))
          const startY = Math.max(0, Math.min(this.roomStartTile.y, wsH - 1))

          const minX = Math.min(startX, clampedX)
          const minY = Math.min(startY, clampedY)
          const w = Math.abs(clampedX - startX) + 1
          const h = Math.abs(clampedY - startY) + 1

          const existingRooms = Object.values(state.workspace.rooms || {})
          const isOverlap = existingRooms.some(
            (r) =>
              (r.floor || 1) === this.currentFloor &&
              minX < r.gridX + r.width &&
              minX + w > r.gridX &&
              minY < r.gridY + r.height &&
              minY + h > r.gridY
          )

          if (this.roomDragGraphics) {
            this.roomDragGraphics.clear()
            const fillCol = isOverlap ? 0xef4444 : roomColor
            const fillAlpha = isOverlap ? 0.35 : 0.22
            this.roomDragGraphics.fillStyle(fillCol, fillAlpha)
            this.roomDragGraphics.fillRect(minX * 32, minY * 32, w * 32, h * 32)
            this.roomDragGraphics.lineStyle(2, fillCol, 0.95)
            this.roomDragGraphics.strokeRect(minX * 32, minY * 32, w * 32, h * 32)
          }

          if (this.roomDragText) {
            if (isOverlap) {
              this.roomDragText.setText(`Vùng phòng bị trùng đè lên phòng khác! Không thể đặt`)
              this.roomDragText.setColor('#ef4444')
            } else {
              this.roomDragText.setText(`${w}x${h} ô (${w * 32}x${h * 32}px) - Kéo để mở rộng`)
              this.roomDragText.setColor('#ffffff')
            }
            this.roomDragText.setPosition(minX * 32 + 6, minY * 32 + 6)
            this.roomDragText.setVisible(true)
          }
        } else {
          // Chưa kéo: Hiển thị marker 1 ô để hướng dẫn bắt đầu kéo
          if (this.ghostMarker) {
            this.ghostMarker.setSize(32, 32)
            this.ghostMarker.setPosition(snapX, snapY)
            this.ghostMarker.setFillStyle(roomColor, 0.4)
            this.ghostMarker.setStrokeStyle(2, roomColor, 1)
            this.ghostMarker.setVisible(true)
          }
        }
        return
      }

      // Chế độ NỘI THẤT & CỬA TẦNG (Bàn, ghế, máy tính, bảng trắng, bình hoa, thảm, cửa tầng, tẩy xóa)
      if (this.ghostMarker) {
        this.ghostMarker.setSize(32, 32)
        this.ghostMarker.setPosition(snapX, snapY)
        this.ghostMarker.setVisible(true)

        if (selectedTool === 'place_new_floor_door' || selectedTool?.startsWith('move_floor_door:')) {
          this.ghostMarker.setAngle(0)
          const stateFurnitures = Object.values(state.workspace.furnitures)
          const hasSolid = stateFurnitures.some(
            (f) =>
              f.gridX === gridX &&
              f.gridY === gridY &&
              (f.floor || 1) === this.currentFloor &&
              !f.itemType.startsWith('rug')
          )
          if (hasSolid) {
            this.ghostMarker.setFillStyle(0xef4444, 0.5)
            this.ghostMarker.setStrokeStyle(2, 0xf87171, 1)
          } else {
            this.ghostMarker.setFillStyle(0x0284c7, 0.5)
            this.ghostMarker.setStrokeStyle(2, 0x38bdf8, 1)
          }
          return
        }

        if (selectedTool === 'clone') {
          const templates =
            state.workspace.cloneTemplates && state.workspace.cloneTemplates.length > 0
              ? state.workspace.cloneTemplates
              : state.workspace.cloneTemplate
              ? [state.workspace.cloneTemplate]
              : []

          if (templates.length > 0) {
            const tableTemplate = templates.find((t) => t.itemType === 'table')
            const computerTemplate = templates.find((t) => t.itemType === 'computer')
            const groundTemplate = templates.find(
              (t) => t.itemType.startsWith('rug') || t.itemType.startsWith('grass')
            )
            const solidTemplates = templates.filter(
              (t) =>
                !t.itemType.startsWith('rug') &&
                !t.itemType.startsWith('grass') &&
                t.itemType !== 'computer'
            )

            let canPlace = true

            // 1. Máy tính: Nếu không có bàn đi kèm trong bản nhân bản, bắt buộc phải có sẵn bàn tại ô
            if (computerTemplate && !tableTemplate) {
              const hasTable = Object.values(state.workspace.furnitures).some(
                (f) => f.itemType === 'table' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
              )
              const hasExistingComputer = Object.values(state.workspace.furnitures).some(
                (f) => f.itemType === 'computer' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
              )
              if (!hasTable || hasExistingComputer) {
                canPlace = false
              }
            }

            // 2. Vật thể đặc (Bàn, ghế, bình hoa, bảng trắng, tường, cây lớn, bụi):
            // Cho phép đặt lên thảm trải sàn hoặc thảm cỏ!
            // Chỉ KHÔNG được đè lên các vật thể đặc khác:
            if (canPlace && solidTemplates.length > 0) {
              const existingSolid = Object.values(state.workspace.furnitures).some(
                (f) =>
                  f.gridX === gridX &&
                  f.gridY === gridY &&
                  (f.floor || 1) === this.currentFloor &&
                  !f.itemType.startsWith('rug') &&
                  !f.itemType.startsWith('grass') &&
                  f.itemType !== 'computer'
              )
              if (existingSolid) {
                canPlace = false
              }
            }

            // 3. Thảm trải sàn hoặc thảm cỏ:
            // ĐƯỢC PHÉP ĐẶT LÊN Ô ĐÃ CÓ BÀN, GHẾ, MÁY TÍNH HOẶC VẬT DỤNG KHÁC!
            // Chỉ không đè lên thảm trải sàn/thảm cỏ khác cùng ô:
            if (canPlace && groundTemplate) {
              const existingGround = Object.values(state.workspace.furnitures).some(
                (f) =>
                  f.gridX === gridX &&
                  f.gridY === gridY &&
                  (f.floor || 1) === this.currentFloor &&
                  (f.itemType.startsWith('rug') || f.itemType.startsWith('grass'))
              )
              if (existingGround) {
                canPlace = false
              }
            }

            if (!canPlace) {
              this.ghostMarker.setFillStyle(0xef4444, 0.5) // Đỏ: không hợp lệ
              this.ghostMarker.setStrokeStyle(2, 0xf87171, 1)
              this.ghostMarker.setAngle(0)
            } else {
              this.ghostMarker.setFillStyle(0x22c55e, 0.5) // Xanh lá: hợp lệ
              this.ghostMarker.setStrokeStyle(2, 0x4ade80, 1)
              if (tableTemplate) {
                this.ghostMarker.setAngle((tableTemplate.orientation || 0) * 90)
              } else if (computerTemplate && !tableTemplate) {
                const tableAtTile = Object.values(state.workspace.furnitures).find(
                  (f) => f.itemType === 'table' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
                )
                this.ghostMarker.setAngle((tableAtTile?.orientation || 0) * 90)
              } else {
                this.ghostMarker.setAngle((templates[0].orientation || 0) * 90)
              }
            }
          }
        } else if (selectedTool === 'computer') {
          const tableAtTile = Object.values(state.workspace.furnitures).find(
            (f) => f.itemType === 'table' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
          )
          const hasExistingComputer = Object.values(state.workspace.furnitures).some(
            (f) => f.itemType === 'computer' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
          )
          if (tableAtTile && !hasExistingComputer) {
            this.ghostMarker.setFillStyle(0x22c55e, 0.5) // Xanh lá: Hợp lệ (đặt trên bàn)
            this.ghostMarker.setStrokeStyle(2, 0x4ade80, 1)
            this.ghostMarker.setAngle((tableAtTile.orientation || 0) * 90)
          } else {
            this.ghostMarker.setFillStyle(0xef4444, 0.5) // Đỏ: Thiếu bàn hoặc đã có máy tính
            this.ghostMarker.setStrokeStyle(2, 0xf87171, 1)
            this.ghostMarker.setAngle(0)
          }
        } else {
          this.ghostMarker.setAngle(0)
          if (selectedTool?.startsWith('rug')) {
            const colorHex = selectedTool.includes(':') ? selectedTool.split(':')[1] : '#2563eb'
            const numColor = parseInt(colorHex.replace('#', ''), 16) || 0x2563eb
            this.ghostMarker.setFillStyle(numColor, 0.5)
            this.ghostMarker.setStrokeStyle(2, 0xffffff, 1)
          } else if (selectedTool?.startsWith('grass')) {
            const autumn = isAutumnGrass(selectedTool)
            this.ghostMarker.setFillStyle(autumn ? 0xd97706 : 0x22c55e, 0.5)
            this.ghostMarker.setStrokeStyle(2, autumn ? 0xfbbf24 : 0x86efac, 1)
          } else if (selectedTool === 'wall') {
            this.ghostMarker.setFillStyle(0x64748b, 0.5)
            this.ghostMarker.setStrokeStyle(2, 0x94a3b8, 1)
          } else if (selectedTool === 'tree_large') {
            this.ghostMarker.setFillStyle(0x16a34a, 0.5)
            this.ghostMarker.setStrokeStyle(2, 0x4ade80, 1)
          } else if (selectedTool === 'bush') {
            this.ghostMarker.setFillStyle(0x84cc16, 0.5)
            this.ghostMarker.setStrokeStyle(2, 0xa3e635, 1)
          } else if (selectedTool === 'eraser') {
            this.ghostMarker.setFillStyle(0xf97316, 0.5)
            this.ghostMarker.setStrokeStyle(2, 0xfb923c, 1)
          } else {
            this.ghostMarker.setFillStyle(0x38bdf8, 0.5)
            this.ghostMarker.setStrokeStyle(2, 0x7dd3fc, 1)
          }
        }
      }
    })

    // [MAPMAKER CLICK-TO-PLACE & DRAG START]: Xử lý nhấn chuột
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // 1. Nhấn chuột phải để bắt đầu kéo bản đồ (Right-Click Drag to Pan)
      if (pointer.button === 2) {
        this.isRightClickDragging = true
        this.panLastPointerX = pointer.x
        this.panLastPointerY = pointer.y
        return
      }

      if (pointer.button !== 0 || !this.myPlayer) return

      // Bỏ qua nếu click vào UI DOM HTML
      const evtTarget = pointer.event?.target as HTMLElement | null
      if (evtTarget && evtTarget !== this.game.canvas && evtTarget.tagName !== 'CANVAS') return

      const state = store.getState()
      const isDesign = state.workspace.designMode
      const selectedTool = state.workspace.selectedTool
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      const gridX = Math.floor(worldPoint.x / 32)
      const gridY = Math.floor(worldPoint.y / 32)

      if (isDesign) {
        const wsW = state.workspace.workspace.width || 30
        const wsH = state.workspace.workspace.height || 30
        if (gridX < 0 || gridY < 0 || gridX >= wsW || gridY >= wsH) {
          return
        }

        // 0. Giữ Shift để quét chọn vùng nhiều nội thất (Area Selection)
        if (pointer.event?.shiftKey) {
          this.isAreaSelecting = true
          this.areaSelectStartTile = { x: gridX, y: gridY }
          this.ghostMarker?.setVisible(false)
          if (this.areaSelectGraphics) this.areaSelectGraphics.clear()
          if (this.areaSelectText) this.areaSelectText.setVisible(false)
          return
        }

        // Chế độ ĐẶT CỬA TẦNG MỚI (place_new_floor_door)
        if (selectedTool === 'place_new_floor_door') {
          const hasSolid = Object.values(state.workspace.furnitures).some(
            (f) =>
              f.gridX === gridX &&
              f.gridY === gridY &&
              (f.floor || 1) === this.currentFloor &&
              !f.itemType.startsWith('rug')
          )
          if (hasSolid) {
            store.dispatch(
              setErrorNotice('Toạ độ này đã có vật dụng khác! Vui lòng chọn ô trống để đặt cửa tầng.')
            )
            return
          }
          this.network.createFloor(gridX, gridY)
          store.dispatch(setSelectedTool(null))
          store.dispatch(
            setSuccessNotice(`Đã đặt cửa tại (${gridX}, ${gridY}) và tạo tầng mới thành công!`)
          )
          return
        }

        // Chế độ ĐỔI VỊ TRÍ CỬA TẦNG (move_floor_door:<doorId>)
        if (selectedTool?.startsWith('move_floor_door:')) {
          const doorId = selectedTool.replace('move_floor_door:', '')
          const hasSolid = Object.values(state.workspace.furnitures).some(
            (f) =>
              f.gridX === gridX &&
              f.gridY === gridY &&
              (f.floor || 1) === this.currentFloor &&
              !f.itemType.startsWith('rug')
          )
          if (hasSolid) {
            store.dispatch(
              setErrorNotice('Toạ độ này đã có vật dụng khác! Vui lòng chọn ô trống để đặt cửa.')
            )
            return
          }
          this.network.updateFloorDoor(doorId, gridX, gridY)
          store.dispatch(setSelectedTool(null))
          store.dispatch(
            setSuccessNotice(`Đã chuyển vị trí cửa sang ô (${gridX}, ${gridY}) thành công!`)
          )
          return
        }

        // Tìm kiếm đối tượng tại vị trí click trên tầng hiện tại
        const clickedFurns = Object.values(state.workspace.furnitures).filter(
          (f) => f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
        )
        const clickedRoom = Object.values(state.workspace.rooms).find(
          (r) =>
            gridX >= r.gridX &&
            gridX < r.gridX + r.width &&
            gridY >= r.gridY &&
            gridY < r.gridY + r.height &&
            (r.floor || 1) === this.currentFloor
        )

        // 1. Chế độ TẨY XÓA (Eraser)
        if (selectedTool === 'eraser') {
          if (clickedFurns.length > 0) {
            const sortedForDelete = [...clickedFurns].sort((a, b) => {
              const getWeight = (item: any) => {
                if (item.itemType === 'computer') return 3
                if (!item.itemType.startsWith('rug')) return 2
                return 1
              }
              return getWeight(b) - getWeight(a)
            })
            this.network.removeFurniture(sortedForDelete[0].id)
            store.dispatch(setSuccessNotice('Đã xóa vật thể khỏi bản đồ.'))
            return
          }
          if (clickedRoom) {
            this.network.removeRoom(clickedRoom.id)
            store.dispatch(setSuccessNotice(`Đã xóa phân vùng "${clickedRoom.name}" khỏi bản đồ.`))
            return
          }
          return
        }

        // 2. Chế độ Con trỏ tự do (!selectedTool): Click vào nội thất hoặc phòng để sửa / đổi hướng / xóa
        if (!selectedTool) {
          if (clickedFurns.length > 0) {
            phaserEvents.emit(Event.OPEN_FURNITURE_DIALOG, clickedFurns)
            return
          }
          if (clickedRoom) {
            phaserEvents.emit(Event.OPEN_ROOM_DIALOG, clickedRoom)
            return
          }
          return
        }

        // 3. Chế độ PHÒNG: Bắt đầu kéo thả diện tích phòng (Drag to size)
        if (selectedTool.startsWith('room_')) {
          this.isDraggingRoom = true
          this.roomStartTile = { x: gridX, y: gridY }
          this.ghostMarker?.setVisible(false)
          return
        }

        // 4. Chế độ NHÂN BẢN NỘI THẤT (Clone)
        if (selectedTool === 'clone') {
          const templates =
            state.workspace.cloneTemplates && state.workspace.cloneTemplates.length > 0
              ? state.workspace.cloneTemplates
              : state.workspace.cloneTemplate
              ? [state.workspace.cloneTemplate]
              : []

          if (templates.length === 0) return

          const tableTemplate = templates.find((t) => t.itemType === 'table')
          const computerTemplate = templates.find((t) => t.itemType === 'computer')
          const groundTemplate = templates.find(
            (t) => t.itemType.startsWith('rug') || t.itemType.startsWith('grass')
          )
          const otherSolidTemplates = templates.filter(
            (t) =>
              !t.itemType.startsWith('rug') &&
              !t.itemType.startsWith('grass') &&
              t.itemType !== 'computer' &&
              t.itemType !== 'table'
          )

          // 1. Kiểm tra điều kiện Máy Tính:
          // Nếu nhân bản máy tính mà KHÔNG nhân bản bàn, bắt buộc ô click phải có sẵn 1 cái bàn
          if (computerTemplate && !tableTemplate) {
            const hasTable = Object.values(state.workspace.furnitures).some(
              (f) => f.itemType === 'table' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
            )
            if (!hasTable) {
              store.dispatch(
                setErrorNotice(
                  'Máy tính bắt buộc phải được đặt trên Bàn! Vui lòng đặt Bàn tại ô này trước.'
                )
              )
              return
            }
            const hasExistingComputer = Object.values(state.workspace.furnitures).some(
              (f) => f.itemType === 'computer' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
            )
            if (hasExistingComputer) {
              store.dispatch(
                setErrorNotice('Bàn tại vị trí này đã có sẵn một máy tính!')
              )
              return
            }
          }

          // 2. Kiểm tra vật thể đặc (Bàn hoặc vật thể khác):
          // Cho phép đặt lên thảm trải sàn hoặc thảm cỏ có sẵn!
          if (tableTemplate || otherSolidTemplates.length > 0) {
            const existingSolid = Object.values(state.workspace.furnitures).find(
              (f) =>
                f.gridX === gridX &&
                f.gridY === gridY &&
                (f.floor || 1) === this.currentFloor &&
                !f.itemType.startsWith('rug') &&
                !f.itemType.startsWith('grass') &&
                f.itemType !== 'computer'
            )
            if (existingSolid) {
              store.dispatch(
                setErrorNotice(`Toạ độ (${gridX}, ${gridY}) đã có vật dụng khác chiếm chỗ!`)
              )
              return
            }
          }

          // 3. Kiểm tra Thảm / Thảm cỏ:
          // Thảm/Thảm cỏ có thể đặt lên các ô đã có bàn, ghế hoặc vật phẩm khác; chỉ chặn nếu ô đó đã có thảm hoặc cỏ khác!
          if (groundTemplate) {
            const existingGround = Object.values(state.workspace.furnitures).some(
              (f) =>
                f.gridX === gridX &&
                f.gridY === gridY &&
                (f.floor || 1) === this.currentFloor &&
                (f.itemType.startsWith('rug') || f.itemType.startsWith('grass'))
            )
            if (existingGround) {
              store.dispatch(
                setErrorNotice('Tại ô này đã có sẵn một tấm thảm hoặc thảm cỏ khác!')
              )
              return
            }
          }

          // --- ĐẶT CÁC VẬT PHẨM THEO THỨ TỰ HỢP LÝ: Thảm/Thảm cỏ -> Bàn -> Vật thể đặc -> Máy tính ---
          const timestamp = Date.now()

          // A. Đặt thảm hoặc thảm cỏ nếu có (lớp dưới cùng)
          if (groundTemplate) {
            const base = groundTemplate.itemType.split(':')[0]
            this.network.placeFurniture({
              id: `${base}_${timestamp}_${Math.floor(Math.random() * 10000)}_0`,
              itemType: groundTemplate.itemType,
              gridX,
              gridY,
              orientation: groundTemplate.orientation || 0,
              itemDirection: groundTemplate.itemDirection,
              tint: groundTemplate.tint || 0xffffff,
              floor: this.currentFloor,
            })
          }

          // B. Đặt bàn nếu có
          if (tableTemplate) {
            this.network.placeFurniture({
              id: `table_${timestamp}_${Math.floor(Math.random() * 10000)}_1`,
              itemType: tableTemplate.itemType,
              gridX,
              gridY,
              orientation: tableTemplate.orientation || 0,
              itemDirection: tableTemplate.itemDirection,
              tint: tableTemplate.tint || 0xffffff,
              floor: this.currentFloor,
            })
          }

          // C. Đặt các vật thể đặc khác nếu có (bình hoa ngẫu nhiên giữa hoa lan, đào, mai)
          otherSolidTemplates.forEach((other, idx) => {
            const base = other.itemType.split(':')[0]
            let itemTypeToPlace = other.itemType
            if (base === 'vase') {
              const flower = ['dao', 'mai', 'lan'][Math.floor(Math.random() * 3)]
              itemTypeToPlace = `vase:${flower}`
            }
            this.network.placeFurniture({
              id: `${base}_${timestamp}_${Math.floor(Math.random() * 10000)}_${idx + 2}`,
              itemType: itemTypeToPlace,
              gridX,
              gridY,
              orientation: other.orientation || 0,
              itemDirection: other.itemDirection,
              tint: other.tint || 0xffffff,
              floor: this.currentFloor,
            })
          })

          // D. Đặt máy tính nếu có
          if (computerTemplate) {
            const existingTable = Object.values(state.workspace.furnitures).find(
              (f) => f.itemType === 'table' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
            )
            const tableOrientation = tableTemplate
              ? tableTemplate.orientation || 0
              : existingTable?.orientation || 0

            this.network.placeFurniture({
              id: `computer_${timestamp}_${Math.floor(Math.random() * 10000)}_9`,
              itemType: computerTemplate.itemType,
              gridX,
              gridY,
              orientation: tableOrientation,
              itemDirection: computerTemplate.itemDirection,
              tint: computerTemplate.tint || 0xffffff,
              floor: this.currentFloor,
            })
          }

          const label = templates
            .map((t) => {
              const base = t.itemType.split(':')[0]
              if (base === 'table') return 'Bàn làm việc'
              if (base === 'computer') return 'Máy tính'
              if (base === 'rug') return 'Thảm trải sàn'
              if (base === 'chair') return 'Ghế ngồi'
              if (base === 'vase') return 'Bình hoa'
              if (base === 'whiteboard') return 'Bảng trắng'
              if (base === 'wall') return 'Tường'
              if (base === 'grass') return 'Thảm cỏ'
              if (base === 'tree_large') return 'Cây lớn'
              if (base === 'tree_small') return 'Cây nhỏ'
              if (base === 'bush') return 'Bụi cỏ'
              return base
            })
            .join(' + ')

          const isContinuous = state.workspace.cloneContinuous
          if (isContinuous) {
            store.dispatch(
              setSuccessNotice(
                `Đã đặt [${label}] tại (${gridX}, ${gridY})! Tiếp tục bấm để đặt thêm, hoặc nhấn ESC để dừng.`
              )
            )
          } else {
            store.dispatch(
              setSuccessNotice(`Đã đặt [${label}] nhân bản tại ô (${gridX}, ${gridY}) thành công!`)
            )
            store.dispatch(setSelectedTool(null))
            store.dispatch(setCloneTemplate(null))
            store.dispatch(setCloneTemplates([]))
          }
          return
        }

        // 5. Chế độ ĐẶT NỘI THẤT (Bàn, Ghế, Máy tính 1 màn hình, Bình hoa, Thảm, ...)
        if (selectedTool === 'computer') {
          const hasTable = Object.values(state.workspace.furnitures).some(
            (f) => f.itemType === 'table' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
          )
          if (!hasTable) {
            store.dispatch(
              setErrorNotice('Máy tính bắt buộc phải được đặt trên Bàn! Vui lòng đặt Bàn tại ô này trước.')
            )
            return
          }
          const hasExistingComputer = Object.values(state.workspace.furnitures).some(
            (f) => f.itemType === 'computer' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
          )
          if (hasExistingComputer) {
            store.dispatch(
              setErrorNotice('Bàn tại vị trí này đã có sẵn một máy tính!')
            )
            return
          }
        }

        const tableAtTile = Object.values(state.workspace.furnitures).find(
          (f) => f.itemType === 'table' && f.gridX === gridX && f.gridY === gridY && (f.floor || 1) === this.currentFloor
        )
        let orientation = selectedTool === 'computer' ? tableAtTile?.orientation || 0 : 0
        let toolToPlace = selectedTool
        if (selectedTool === 'vase') {
          const flower = ['dao', 'mai', 'lan'][Math.floor(Math.random() * 3)]
          toolToPlace = `vase:${flower}`
        }
        this.network.placeFurniture(toolToPlace, gridX, gridY, orientation, undefined, undefined, this.currentFloor)
        const toolLabels: Record<string, string> = {
          table: 'bàn ghép làm việc',
          chair: 'ghế xoay văn phòng',
          chair_wood: 'ghế gỗ tự nhiên',
          chair_sofa: 'sofa đơn êm ái',
          sofa_multi: 'sofa băng dài / ghép',
          computer: 'máy tính lên bàn',
          vase: 'bình hoa tươi',
          whiteboard: 'bảng trắng',
          wall: 'tường ngăn',
          grass: 'thảm cỏ',
          tree_large: 'cây lớn ăn quả',
          bush: 'bụi cỏ',
        }
        const toolLabel = selectedTool.startsWith('rug')
          ? 'thảm trải sàn'
          : selectedTool.startsWith('grass')
          ? isAutumnGrass(selectedTool)
            ? 'thảm cỏ vàng lá thu'
            : 'thảm cỏ xanh tươi'
          : selectedTool.startsWith('vase')
          ? 'bình hoa tươi'
          : toolLabels[selectedTool] || selectedTool
        store.dispatch(
          setSuccessNotice(`Đã đặt ${toolLabel} tại ô (${gridX}, ${gridY}) thành công!`)
        )
        return
      }

      // Khi không ở Design Mode: Xử lý click-to-move (hỗ trợ cả chế độ Mouse và WASD)
      if (!this.pathfinder) return
      if (this.myPlayer.playerBehavior === PlayerBehavior.SITTING) return
      if (!state.user.loggedIn) return
      if (state.user.movementMode === 'joystick') return
      if (state.computer.computerDialogOpen || state.whiteboard.whiteboardDialogOpen) return

      const targetTileX = Math.floor(worldPoint.x / 32)
      const targetTileY = Math.floor(worldPoint.y / 32)
      const restriction = this.isTileRestrictedForMyPlayer(targetTileX, targetTileY)

      let targetWorldX = worldPoint.x
      let targetWorldY = worldPoint.y

      // Nếu click vào phòng họp đang họp riêng tư: cho phép click di chuyển đến rìa (cổng ra vào của phòng họp)
      if (restriction.restricted && restriction.room) {
        const outTile = this.getOutsideDoorTile(restriction.room)
        targetWorldX = outTile.x * 32 + 16
        targetWorldY = outTile.y * 32 + 16

        // Nếu người chơi đã đứng ngay sát cửa phòng họp thì thông báo luôn
        const playerTileX = Math.floor(this.myPlayer.x / 32)
        const playerTileY = Math.floor(this.myPlayer.y / 32)
        if (Math.abs(playerTileX - outTile.x) <= 1 && Math.abs(playerTileY - outTile.y) <= 1) {
          store.dispatch(
            setErrorNotice(
              'Phòng này đang họp, bạn không được mời để tham gia cuộc họp này, vui lòng liên hệ chủ phòng'
            )
          )
        }
      }

      const footY = this.myPlayer.y + this.myPlayer.height * 0.35
      const path = this.pathfinder.findPath(this.myPlayer.x, footY, targetWorldX, targetWorldY)

      if (path.length > 0) {
        this.myPlayer.setMovePath(path)
        const finalPoint = path[path.length - 1]
        if (this.targetMarker) {
          this.targetMarker.setPosition(finalPoint.x, finalPoint.y)
          this.targetMarker.setVisible(true)
          this.tweens.killTweensOf(this.targetMarker)
          this.targetMarker.setScale(1)
          this.targetMarker.setAlpha(0.85)
          this.tweens.add({
            targets: this.targetMarker,
            scale: 1.5,
            alpha: 0,
            duration: 600,
            onComplete: () => this.targetMarker?.setVisible(false),
          })
        }
      }
    })

    // [MAPMAKER DRAG END & RIGHT-CLICK UP]: Nhả chuột
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      // Nhả chuột phải: Kết thúc kéo bản đồ
      if (pointer.button === 2) {
        this.isRightClickDragging = false
        return
      }

      if (pointer.button !== 0) return

      const state = store.getState()
      const isDesign = state.workspace.designMode
      const selectedTool = state.workspace.selectedTool

      // Hoàn thành quét chọn nhiều nội thất khi giữ Shift
      if (isDesign && this.isAreaSelecting && this.areaSelectStartTile) {
        this.isAreaSelecting = false
        if (this.areaSelectGraphics) this.areaSelectGraphics.clear()
        if (this.areaSelectText) this.areaSelectText.setVisible(false)

        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
        const endGridX = Math.floor(worldPoint.x / 32)
        const endGridY = Math.floor(worldPoint.y / 32)

        const wsW = state.workspace.workspace.width || 30
        const wsH = state.workspace.workspace.height || 30
        const clampedEndX = Math.max(0, Math.min(endGridX, wsW - 1))
        const clampedEndY = Math.max(0, Math.min(endGridY, wsH - 1))
        const clampedStartX = Math.max(0, Math.min(this.areaSelectStartTile.x, wsW - 1))
        const clampedStartY = Math.max(0, Math.min(this.areaSelectStartTile.y, wsH - 1))

        const minX = Math.min(clampedStartX, clampedEndX)
        const minY = Math.min(clampedStartY, clampedEndY)
        const w = Math.abs(clampedEndX - clampedStartX) + 1
        const h = Math.abs(clampedEndY - clampedStartY) + 1
        this.areaSelectStartTile = null

        const furnituresInArea = Object.values(state.workspace.furnitures).filter(
          (f) => f.gridX >= minX && f.gridX < minX + w && f.gridY >= minY && f.gridY < minY + h
        )

        const currentSelected = state.workspace.selectedFurnitureIds || []
        const newIds = furnituresInArea.map((f) => f.id)

        let nextIds: string[]
        if (w === 1 && h === 1) {
          if (newIds.length === 0) {
            // Click ra khoảng trống khi giữ Shift -> Không làm gì hoặc giữ nguyên
            return
          }
          const singleId = newIds[0]
          if (currentSelected.includes(singleId)) {
            nextIds = currentSelected.filter((id) => id !== singleId)
          } else {
            nextIds = [...currentSelected, singleId]
          }
        } else {
          if (newIds.length === 0) {
            store.dispatch(setSuccessNotice('Không có nội thất nào trong vùng quét.'))
            return
          }
          nextIds = Array.from(new Set([...currentSelected, ...newIds]))
        }

        store.dispatch(setSelectedFurnitureIds(nextIds))
        this.drawSelectedHighlights(nextIds)
        if (nextIds.length > 0) {
          store.dispatch(
            setSuccessNotice(
              `Đã chọn ${nextIds.length} nội thất! Bấm nút "Xóa Nhanh" hoặc phím Delete để xóa.`
            )
          )
        } else {
          store.dispatch(setSuccessNotice('Đã hủy chọn các nội thất.'))
        }
        return
      }

      if (isDesign && this.isDraggingRoom && this.roomStartTile && selectedTool?.startsWith('room_')) {
        this.isDraggingRoom = false
        if (this.roomDragGraphics) this.roomDragGraphics.clear()
        if (this.roomDragText) this.roomDragText.setVisible(false)

        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
        const endGridX = Math.floor(worldPoint.x / 32)
        const endGridY = Math.floor(worldPoint.y / 32)

        const wsW = state.workspace.workspace.width || 30
        const wsH = state.workspace.workspace.height || 30
        const clampedEndX = Math.max(0, Math.min(endGridX, wsW - 1))
        const clampedEndY = Math.max(0, Math.min(endGridY, wsH - 1))
        const clampedStartX = Math.max(0, Math.min(this.roomStartTile.x, wsW - 1))
        const clampedStartY = Math.max(0, Math.min(this.roomStartTile.y, wsH - 1))

        const minX = Math.min(clampedStartX, clampedEndX)
        const minY = Math.min(clampedStartY, clampedEndY)
        const width = Math.abs(clampedEndX - clampedStartX) + 1
        const height = Math.abs(clampedEndY - clampedStartY) + 1
        this.roomStartTile = null

        // Kiểm tra diện tích phòng tối thiểu: 3x3 ô để có tường và lối đi bên trong
        if (width < 3 || height < 3) {
          store.dispatch(setErrorNotice('Phòng phải có kích thước tối thiểu từ 3x3 ô trở lên!'))
          return
        }

        // Kiểm tra không cho phép các phòng đè nhau
        const existingRooms = Object.values(state.workspace.rooms || {})
        const isOverlap = existingRooms.some(
          (r) =>
            (r.floor || 1) === this.currentFloor &&
            minX < r.gridX + r.width &&
            minX + width > r.gridX &&
            minY < r.gridY + r.height &&
            minY + height > r.gridY
        )
        if (isOverlap) {
          store.dispatch(
            setErrorNotice('Không thể tạo phòng đè lên phòng khác! Vui lòng chọn khu vực còn trống.')
          )
          return
        }

        // Tự động tính toán cửa ra vào ở giữa cạnh dưới cùng của phòng
        const doorX = Math.floor(minX + width / 2)
        const doorY = minY + height - 1

        const roomType = selectedTool.replace('room_', '')
        const roomId = `room_${Date.now()}`
        const typeLabels: Record<string, string> = {
          meeting: 'Phòng Họp',
          office: 'Phòng Làm Việc',
          lounge: 'Phòng Nghỉ',
          pantry: 'Khu Pantry',
        }
        const roomName = `${typeLabels[roomType] || 'Phòng'} ${width}x${height} ô`

        this.network.updateRoom(roomId, roomType, roomName, minX, minY, width, height, doorX, doorY, this.currentFloor)
        store.dispatch(
          setSuccessNotice(`Đã tạo ${roomName} với tường bao quanh và cửa ra vào thành công!`)
        )
      }
    })

    this.renderFloorDoors()
    this.refreshFloorVisibility()
  }

  /**
   * Cập nhật lưới tìm đường A* khi bản đồ hoặc vật cản thay đổi
   */
  rebuildPathfinder() {
    if (!this.map || !this.groundLayer) return
    // Chỉ tính obstaclesGroup (bàn, tường, bình hoa, cây...) là vật cản thực sự có collider
    // chairsGroup không có collider với người chơi nên để người chơi đi qua mượt mà giống như khi dùng WASD
    this.pathfinder = new Pathfinder(this.map, this.groundLayer, [
      this.obstaclesGroup,
    ])
  }

  /**
   * Cập nhật kích thước bản đồ và giới hạn vật lý theo kích thước workspace được đồng bộ từ server
   */
  updateWorkspaceDimensions(newWidth: number, newHeight: number) {
    if (!this.map || (this.map.width === newWidth && this.map.height === newHeight)) return

    const mapWidthInPixels = newWidth * 32
    const mapHeightInPixels = newHeight * 32

    if (this.groundLayer) {
      this.groundLayer.destroy()
    }
    this.map.destroy()

    this.map = this.make.tilemap({
      tileWidth: 32,
      tileHeight: 32,
      width: newWidth,
      height: newHeight,
    })
    const FloorAndGround = this.map.addTilesetImage('FloorAndGround', 'tiles_wall', 32, 32, 0, 0, 0)!
    this.groundLayer = this.map.createBlankLayer('Ground', FloorAndGround)!
    this.groundLayer.setDepth(-1000)
    this.groundLayer.fill(411, 0, 0, newWidth, newHeight)

    const skyMargin = 10 * 32
    this.physics.world.setBounds(0, 0, mapWidthInPixels, mapHeightInPixels)
    this.cameras.main.setBounds(
      -skyMargin,
      -skyMargin,
      mapWidthInPixels + skyMargin * 2,
      mapHeightInPixels + skyMargin * 2
    )

    if (this.myPlayer) {
      const clampedX = Phaser.Math.Clamp(this.myPlayer.x, 16, mapWidthInPixels - 16)
      const clampedY = Phaser.Math.Clamp(this.myPlayer.y, 16, mapHeightInPixels - 16)
      this.myPlayer.setPosition(clampedX, clampedY)
      this.myPlayer.setCollideWorldBounds(true)
      this.network.updatePlayer(clampedX, clampedY, this.myPlayer.anims.currentAnim.key)
    }

    this.rebuildPathfinder()
    this.renderFloorDoors()
    this.refreshFloorVisibility()
  }

  /**
   * Hiển thị cửa nối giữa các tầng trên tầng hiện tại
   */
  renderFloorDoors() {
    this.floorDoorsMap.forEach((entry) => {
      entry.container.destroy()
    })
    this.floorDoorsMap.clear()

    const state = store.getState()
    const doors = state.workspace.floorsConfig?.doors || []

    doors.forEach((door) => {
      const isUp = door.fromFloor === this.currentFloor
      const isDown = door.toFloor === this.currentFloor

      if (!isUp && !isDown) return

      const worldX = door.gridX * 32 + 16
      const worldY = door.gridY * 32 + 16

      const container = this.add.container(worldX, worldY)
      container.setDepth(worldY)

      const textureKey = isUp ? 'floor_door_up' : 'floor_door_down'
      const sprite = this.add.sprite(0, 0, textureKey)

      const targetFloorNum = isUp ? door.toFloor : door.fromFloor
      const labelText = isUp ? `⬆ T${targetFloorNum}` : `⬇ T${targetFloorNum}`

      const label = this.add.text(0, -18, labelText, {
        fontFamily: 'Arial',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: isUp ? '#2563ebdd' : '#059669dd',
        padding: { x: 3, y: 1 },
      }).setOrigin(0.5, 0.5)

      container.add([sprite, label])
      this.floorDoorsMap.set(door.id, { container })
    })
  }

  /**
   * Cập nhật hiển thị vật phẩm, phòng, người chơi theo tầng hiện tại
   */
  refreshFloorVisibility() {
    const state = store.getState()
    const furnitures = state.workspace.furnitures || {}
    const rooms = state.workspace.rooms || {}

    this.furnitureMap.forEach((obj, id) => {
      const item = furnitures[id]
      const itemFloor = item?.floor ?? 1
      const isVisible = itemFloor === this.currentFloor
      obj.setVisible(isVisible)
      if ((obj as any).body) {
        (obj as any).body.enable = isVisible
      }
    })

    this.roomZonesMap.forEach((zone, id) => {
      const room = rooms[id]
      const roomFloor = room?.floor ?? 1
      const isVisible = roomFloor === this.currentFloor
      zone.graphics.setVisible(isVisible)
      zone.text.setVisible(isVisible)
    })

    this.roomWallsMap.forEach((walls, id) => {
      const room = rooms[id]
      const roomFloor = room?.floor ?? 1
      const isVisible = roomFloor === this.currentFloor
      walls.forEach((w) => {
        w.setVisible(isVisible)
        if ((w as any).body) {
          (w as any).body.enable = isVisible
        }
      })
    })

    this.otherPlayerMap.forEach((otherPlayer, id) => {
      const serverPlayer = this.network?.room?.state?.players?.get(id)
      const playerFloor = otherPlayer.floor ?? serverPlayer?.floor ?? 1
      const isVisible = playerFloor === this.currentFloor && !state.workspace.designMode
      otherPlayer.setVisible(isVisible)
      if (otherPlayer.playerContainer) {
        otherPlayer.playerContainer.setVisible(isVisible)
      }
    })

    this.rebuildPathfinder()
  }

  /**
   * Di chuyển người chơi giữa các tầng
   */
  changeFloor(targetFloor: number, targetX?: number, targetY?: number) {
    if (this.currentFloor === targetFloor) return
    this.currentFloor = targetFloor
    store.dispatch(setCurrentFloor(targetFloor))

    if (targetX !== undefined && targetY !== undefined && this.myPlayer) {
      this.myPlayer.setPosition(targetX * 32 + 16, targetY * 32 + 16)
      if (this.myPlayer.playerContainer) {
        this.myPlayer.playerContainer.setPosition(targetX * 32 + 16, targetY * 32 + 16 - 30)
      }
    }

    if (this.network) {
      this.network.switchPlayerFloor(
        targetFloor,
        targetX !== undefined ? targetX * 32 + 16 : undefined,
        targetY !== undefined ? targetY * 32 + 16 : undefined
      )
    }

    this.renderFloorDoors()
    this.refreshFloorVisibility()
    store.dispatch(setSuccessNotice(`Đã chuyển tới Tầng ${targetFloor}`))
  }

  /**
   * Chế độ 2D Toàn Bản Đồ khi bật Design Mode
   */
  setDesignModeView(enable: boolean) {
    if (!this.map || !this.cameras?.main) return

    if (enable) {
      // BẬT DESIGN MODE: Cho phép nhìn thấy sky và zoom nhỏ lại để nhìn tổng quát toàn bộ bản đồ
      this.scene.wake('background')
      this.cameras.main.stopFollow()
      this.cameras.main.removeBounds()

      const centerX = this.map.widthInPixels / 2
      const centerY = this.map.heightInPixels / 2
      const padding = 80
      // Tính zoom vừa vặn khung nhìn, trừ đi 420px chiều rộng của thanh công cụ bên phải
      const availableWidth = Math.max(300, this.cameras.main.width - 440)
      const zoomX = (availableWidth - padding) / this.map.widthInPixels
      const zoomY = (this.cameras.main.height - padding) / this.map.heightInPixels
      const fitZoom = Math.max(0.2, Math.min(zoomX, zoomY, 1.2))

      // Dịch tâm camera sang một chút để bản đồ 2D nằm ở trung tâm của phần hiển thị thoáng đãng
      const targetPanX = centerX + (420 / 2) / fitZoom

      this.cameras.main.pan(targetPanX, centerY, 500, 'Power2')
      this.cameras.main.zoomTo(fitZoom, 500, 'Power2')

      // Ẩn hoàn toàn nhân vật để chỉ thấy bản đồ 2D và thao tác thiết kế sạch sẽ
      if (this.myPlayer) {
        this.myPlayer.setVisible(false)
        if (this.myPlayer.playerContainer) this.myPlayer.playerContainer.setVisible(false)
      }
      this.otherPlayers?.getChildren().forEach((p) => {
        const player = p as Player
        player.setVisible(false)
        if (player.playerContainer) player.playerContainer.setVisible(false)
      })
      if (this.playerSelector) this.playerSelector.setVisible(false)
      this.gridOverlay?.setVisible(true)
    } else {
      // THOÁT DESIGN MODE: Trở về chế độ chơi, khóa camera theo giới hạn 10 ô và hiện sky
      const skyMargin = 10 * (this.map?.tileWidth || 32)
      const mapWidthInPixels = this.map.widthInPixels
      const mapHeightInPixels = this.map.heightInPixels
      this.cameras.main.setBounds(
        -skyMargin,
        -skyMargin,
        mapWidthInPixels + skyMargin * 2,
        mapHeightInPixels + skyMargin * 2
      )
      // Hiện lại nhân vật khi thoát Design Mode
      if (this.myPlayer) {
        this.myPlayer.setVisible(true)
        this.myPlayer.setAlpha(1)
        if (this.myPlayer.playerContainer) this.myPlayer.playerContainer.setVisible(true)
      }
      this.otherPlayers?.getChildren().forEach((p) => {
        const player = p as Player
        player.setVisible(true)
        player.setAlpha(1)
        if (player.playerContainer) player.playerContainer.setVisible(true)
      })
      if (this.playerSelector) this.playerSelector.setVisible(true)
      const minZoom = this.getMinZoom()
      this.cameras.main.zoomTo(Math.max(1.2, minZoom), 500, 'Power2')
      if (this.myPlayer) {
        this.cameras.main.startFollow(this.myPlayer, true, 0.08, 0.08)
      }
      this.gridOverlay?.setVisible(false)
      this.ghostMarker?.setVisible(false)
      this.drawSelectedHighlights([])
      if (this.areaSelectGraphics) this.areaSelectGraphics.clear()
      if (this.areaSelectText) this.areaSelectText.setVisible(false)
    }
  }

  /**
   * Vẽ khung viền đỏ nổi bật đánh dấu các nội thất đang được quét chọn
   */
  drawSelectedHighlights(ids: string[]) {
    if (!this.selectedHighlightGraphics) return
    this.selectedHighlightGraphics.clear()
    if (!ids || ids.length === 0) return

    const state = store.getState()
    this.selectedHighlightGraphics.fillStyle(0xef4444, 0.35)
    this.selectedHighlightGraphics.lineStyle(2, 0xffffff, 1)

    ids.forEach((id) => {
      const furn = state.workspace.furnitures[id]
      if (furn) {
        this.selectedHighlightGraphics?.fillRect(furn.gridX * 32, furn.gridY * 32, 32, 32)
        this.selectedHighlightGraphics?.strokeRect(furn.gridX * 32, furn.gridY * 32, 32, 32)
      }
    })
  }

  private addObjectFromTiled(
    group: Phaser.Physics.Arcade.StaticGroup,
    object: Phaser.Types.Tilemaps.TiledObject,
    key: string,
    tilesetName: string
  ) {
    const actualX = object.x! + object.width! * 0.5
    const actualY = object.y! - object.height! * 0.5
    const obj = group
      .get(actualX, actualY, key, object.gid! - this.map.getTileset(tilesetName).firstgid)
      .setDepth(actualY)
    return obj
  }

  private addGroupFromTiled(
    objectLayerName: string,
    key: string,
    tilesetName: string,
    collidable: boolean
  ) {
    const group = this.physics.add.staticGroup()
    const objectLayer = this.map.getObjectLayer(objectLayerName)
    if (!objectLayer) return group
    objectLayer.objects.forEach((object) => {
      const actualX = object.x! + object.width! * 0.5
      const actualY = object.y! - object.height! * 0.5
      group
        .get(actualX, actualY, key, object.gid! - this.map.getTileset(tilesetName).firstgid)
        .setDepth(actualY)
    })
    if (this.myPlayer && collidable) {
      this.physics.add.collider(this.myPlayer, group)
    }
    return group
  }

  /**
   * [OBJECTS LAYER]: Đặt vật thể snap-to-grid theo Colyseus State
   */
  private handleFurniturePlaced(item: {
    id: string
    itemType: string
    gridX: number
    gridY: number
    orientation?: number
    itemDirection?: string
    tint?: number
    floor?: number
  }) {
    this.handleFurnitureRemoved(item.id)

    const worldX = item.gridX * 32 + 16
    const worldY = item.gridY * 32 + 16
    const orientation = item.orientation || 0

    let obj: Phaser.GameObjects.GameObject | null = null

    if (item.itemType === 'table' || item.itemType.startsWith('table')) {
      const itemFloor = item.floor ?? 1
      const mask = this.getTableNeighborMask(item.gridX, item.gridY, itemFloor)
      const tableTexture = ensureModularTableTexture(this, orientation, mask)
      const table = this.obstaclesGroup.create(worldX, worldY, tableTexture)
      table.setDepth(worldY)
      table.setAngle(0)
      if (item.tint && item.tint !== 0xffffff) {
        table.setTint(item.tint)
      }
      obj = table

      // Tự động xoay máy tính trên bàn theo hướng xoay 2.5D của bàn
      const compOnTable = Array.from(this.computerMap.values()).find(
        (c) => Math.floor(c.x / 32) === item.gridX && Math.floor(c.y / 32) === item.gridY
      )
      if (compOnTable) {
        compOnTable.setTexture(`custom_computer_${orientation % 4}`)
        compOnTable.setAngle(0)
      }

      // Làm mới kết nối của các bàn kề bên để chúng nối liền ngay lập tức
      this.refreshNearbyTables(item.gridX, item.gridY, itemFloor)
    } else if (
      item.itemType === 'chair' ||
      item.itemType === 'chair_wood' ||
      item.itemType === 'chair_sofa' ||
      item.itemType === 'sofa_multi'
    ) {
      const chair = this.chairsGroup.get(worldX, worldY, 'chairs', 0) as Chair
      const chairFrames = [0, 3, 1, 2] // 0: down, 1: left, 2: up, 3: right
      const chairDirections: ('down' | 'left' | 'up' | 'right')[] = ['down', 'left', 'up', 'right']
      const dirIndex =
        ((item.orientation !== undefined
          ? item.orientation
          : item.itemDirection
          ? chairDirections.indexOf(item.itemDirection as any)
          : 0) % 4 + 4) % 4

      if (item.itemType === 'chair_wood') {
        const tex = ensureWoodenChairTexture(this, dirIndex)
        chair.setTexture(tex)
        chair.setSize(32, 32)
        chair.setDisplaySize(32, 32)
      } else if (item.itemType === 'chair_sofa') {
        const colorHex =
          item.tint && item.tint !== 0xffffff
            ? '#' + item.tint.toString(16).padStart(6, '0')
            : '#2563eb'
        const tex = ensureSingleSofaTexture(this, dirIndex, colorHex)
        chair.setTexture(tex)
        chair.setSize(32, 32)
        chair.setDisplaySize(32, 32)
      } else if (item.itemType === 'sofa_multi') {
        const itemFloor = item.floor ?? 1
        const mask = this.getSofaNeighborMask(item.gridX, item.gridY, itemFloor)
        const colorHex =
          item.tint && item.tint !== 0xffffff
            ? '#' + item.tint.toString(16).padStart(6, '0')
            : '#2563eb'
        const tex = ensureModularSofaTexture(this, dirIndex, mask, colorHex)
        chair.setTexture(tex)
        chair.setSize(32, 32)
        chair.setDisplaySize(32, 32)
        this.refreshNearbySofas(item.gridX, item.gridY, itemFloor)
      } else {
        chair.setTexture('chairs')
        chair.setFrame(chairFrames[dirIndex])
        chair.setSize(32, 64)
        chair.setDisplaySize(32, 64)
      }

      chair.itemDirection = chairDirections[dirIndex]
      chair.setDepth(worldY)
      chair.setAngle(0)
      if (item.tint && item.tint !== 0xffffff && item.itemType === 'chair') {
        chair.setCustomColor(item.tint)
      } else {
        chair.clearTint()
      }
      chair.refreshBody()
      obj = chair
    } else if (item.itemType === 'computer') {
      const compTexture = `custom_computer_${orientation % 4}`
      const comp = this.computersGroup.get(worldX, worldY, compTexture) as Computer
      comp.setTexture(compTexture)
      comp.setSize(32, 32)
      comp.setDisplaySize(32, 32)
      comp.id = item.id
      comp.setDepth(worldY + 5)
      comp.setAngle(0)
      comp.clearTint()
      comp.refreshBody()
      this.computerMap.set(item.id, comp)
      obj = comp
    } else if (item.itemType === 'whiteboard') {
      const wbTexture = `custom_whiteboard_${orientation % 4}`
      const wb = this.whiteboardsGroup.get(worldX, worldY, wbTexture) as Whiteboard
      wb.setTexture(wbTexture)
      wb.id = item.id
      wb.setDepth(worldY)
      wb.setAngle(0)
      wb.clearTint()
      wb.refreshBody()
      this.whiteboardMap.set(item.id, wb)
      obj = wb
    } else if (item.itemType === 'vase' || item.itemType.startsWith('vase')) {
      const flowerType = getFlowerTypeFromItem(item.itemType, item.id)
      const vaseHex =
        item.tint && item.tint !== 0xffffff
          ? '#' + item.tint.toString(16).padStart(6, '0')
          : '#2563eb'
      const vaseTexture = ensureVaseTexture(this, orientation, vaseHex, flowerType)
      const vase = this.obstaclesGroup.create(worldX, worldY, vaseTexture)
      vase.setDepth(worldY)
      vase.setAngle(0)
      // KHÔNG gọi setTint: thân bình gốm đã vẽ chuẩn sắc màu chọn, cành luôn xanh, hoa giữ sắc đào/mai/lan
      obj = vase
    } else if (item.itemType.startsWith('rug')) {
      const colorHex = item.itemType.includes(':') ? item.itemType.split(':')[1] : '#2563eb'
      const rugKey = ensureCustomRugTexture(this, colorHex)
      const rug = this.add.sprite(worldX, worldY, rugKey)
      rug.setDepth(-900) // Lớp thảm sàn: nằm trên sàn gạch (-1000) nhưng dưới nhân vật và bàn ghế
      rug.setAngle(0) // Thảm sàn luôn phẳng tự nhiên, không xoay góc
      if (item.tint && item.tint !== 0xffffff) {
        rug.setTint(item.tint)
      }
      obj = rug
    } else if (item.itemType === 'wall') {
      const dir = ((orientation % 4) + 4) % 4
      const wallTexture = `custom_wall_${dir}`
      const wall = this.obstaclesGroup.create(worldX, worldY, wallTexture) as Phaser.Physics.Arcade.Sprite
      if (wall.body) {
        if (dir === 0) {
          // Sát Cạnh Trên
          wall.body.setSize(32, 12)
          wall.body.setOffset(0, 0)
        } else if (dir === 1) {
          // Sát Cạnh Bên Phải
          wall.body.setSize(14, 32)
          wall.body.setOffset(18, 0)
        } else if (dir === 2) {
          // Sát Cạnh Dưới
          wall.body.setSize(32, 12)
          wall.body.setOffset(0, 20)
        } else {
          // Sát Cạnh Bên Trái
          wall.body.setSize(14, 32)
          wall.body.setOffset(0, 0)
        }
      }
      wall.setDepth(dir === 2 ? worldY + 12 : worldY - 8)
      wall.setAngle(0)
      if (item.tint && item.tint !== 0xffffff) {
        wall.setTint(item.tint)
      }
      obj = wall
    } else if (item.itemType === 'grass' || item.itemType.startsWith('grass')) {
      const autumn = isAutumnGrass(item.itemType, item.tint)
      const grassTexture = ensureGrassTexture(this, autumn)
      const grass = this.add.sprite(worldX, worldY, grassTexture)
      grass.setDepth(-900) // Lớp thảm cỏ: nằm trên sàn gạch (-1000) nhưng dưới nhân vật và vật thể
      grass.setAngle(0)
      obj = grass
    } else if (item.itemType === 'tree_large') {
      const treeTexture = `custom_tree_large_${orientation % 4}`
      const tree = this.obstaclesGroup.create(worldX, worldY, treeTexture)
      tree.setDepth(worldY)
      tree.setAngle(0)
      if (item.tint && item.tint !== 0xffffff) {
        tree.setTint(item.tint)
      }
      obj = tree
    } else if (item.itemType === 'tree_small') {
      const treeTexture = `custom_tree_small_${orientation % 4}`
      const tree = this.obstaclesGroup.create(worldX, worldY, treeTexture)
      tree.setDepth(worldY)
      tree.setAngle(0)
      if (item.tint && item.tint !== 0xffffff) {
        tree.setTint(item.tint)
      }
      obj = tree
    } else if (item.itemType === 'bush') {
      const bushTexture = `custom_bush_${orientation % 4}`
      const bush = this.obstaclesGroup.create(worldX, worldY, bushTexture)
      bush.setDepth(worldY)
      bush.setAngle(0)
      if (item.tint && item.tint !== 0xffffff) {
        bush.setTint(item.tint)
      }
      obj = bush
    }

    if (obj) {
      const itemFloor = item.floor ?? 1
      const isVisible = itemFloor === this.currentFloor
      obj.setVisible(isVisible)
      if ((obj as any).body) {
        (obj as any).body.enable = isVisible
      }
      this.furnitureMap.set(item.id, obj)
      this.rebuildPathfinder()
    }
  }

  private getTableNeighborMask(gridX: number, gridY: number, floor: number = 1): number {
    const furns = store?.getState()?.workspace?.furnitures || {}
    const isTableAt = (gx: number, gy: number) => {
      return Object.values(furns).some(
        (f) =>
          (f.itemType === 'table' || f.itemType.startsWith('table')) &&
          f.gridX === gx &&
          f.gridY === gy &&
          (f.floor || 1) === floor
      )
    }
    let mask = 0
    if (isTableAt(gridX - 1, gridY)) mask |= 1 // Left
    if (isTableAt(gridX + 1, gridY)) mask |= 2 // Right
    if (isTableAt(gridX, gridY - 1)) mask |= 4 // Up
    if (isTableAt(gridX, gridY + 1)) mask |= 8 // Down
    return mask
  }

  private refreshNearbyTables(gridX: number, gridY: number, floor: number = 1) {
    const deltas = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]
    const furns = store?.getState()?.workspace?.furnitures || {}
    for (const [dx, dy] of deltas) {
      const nx = gridX + dx
      const ny = gridY + dy
      const neighborItem = Object.values(furns).find(
        (f) =>
          (f.itemType === 'table' || f.itemType.startsWith('table')) &&
          f.gridX === nx &&
          f.gridY === ny &&
          (f.floor || 1) === floor
      )
      if (neighborItem) {
        const obj = this.furnitureMap.get(neighborItem.id) as Phaser.GameObjects.Sprite
        if (obj) {
          const nMask = this.getTableNeighborMask(nx, ny, floor)
          const nOrientation = neighborItem.orientation || 0
          const nTex = ensureModularTableTexture(this, nOrientation, nMask)
          obj.setTexture(nTex)
        }
      }
    }
  }

  private getSofaNeighborMask(gridX: number, gridY: number, floor: number = 1): number {
    const furns = store?.getState()?.workspace?.furnitures || {}
    const isSofaAt = (gx: number, gy: number) => {
      return Object.values(furns).some(
        (f) =>
          f.itemType === 'sofa_multi' &&
          f.gridX === gx &&
          f.gridY === gy &&
          (f.floor || 1) === floor
      )
    }
    let mask = 0
    if (isSofaAt(gridX - 1, gridY)) mask |= 1 // Left
    if (isSofaAt(gridX + 1, gridY)) mask |= 2 // Right
    return mask
  }

  private refreshNearbySofas(gridX: number, gridY: number, floor: number = 1) {
    const deltas = [
      [-1, 0],
      [1, 0],
    ]
    const furns = store?.getState()?.workspace?.furnitures || {}
    for (const [dx, dy] of deltas) {
      const nx = gridX + dx
      const ny = gridY + dy
      const neighborItem = Object.values(furns).find(
        (f) =>
          f.itemType === 'sofa_multi' &&
          f.gridX === nx &&
          f.gridY === ny &&
          (f.floor || 1) === floor
      )
      if (neighborItem) {
        const obj = this.furnitureMap.get(neighborItem.id) as Phaser.GameObjects.Sprite
        if (obj) {
          const nMask = this.getSofaNeighborMask(nx, ny, floor)
          const nOrientation = neighborItem.orientation || 0
          const colorHex =
            neighborItem.tint && neighborItem.tint !== 0xffffff
              ? '#' + neighborItem.tint.toString(16).padStart(6, '0')
              : '#2563eb'
          const nTex = ensureModularSofaTexture(this, nOrientation, nMask, colorHex)
          obj.setTexture(nTex)
        }
      }
    }
  }

  private handleFurnitureRemoved(id: string) {
    const existing = this.furnitureMap.get(id)
    if (existing) {
      const state = store.getState()
      const item = state.workspace.furnitures[id]

      if (this.computerMap.has(id)) {
        this.computerMap.delete(id)
      }
      if (this.whiteboardMap.has(id)) {
        this.whiteboardMap.delete(id)
      }
      existing.destroy()
      this.furnitureMap.delete(id)
      this.rebuildPathfinder()

      if (item) {
        if (item.itemType === 'table' || item.itemType.startsWith('table')) {
          this.refreshNearbyTables(item.gridX, item.gridY, item.floor ?? 1)
        } else if (item.itemType === 'sofa_multi') {
          this.refreshNearbySofas(item.gridX, item.gridY, item.floor ?? 1)
        }
      }

      if (state.workspace.selectedFurnitureIds?.includes(id)) {
        const remaining = state.workspace.selectedFurnitureIds.filter((selId) => selId !== id)
        this.drawSelectedHighlights(remaining)
      }
    }
  }

  /**
   * [TILE EFFECTS & WALLS LAYER]: Vẽ phân vùng phòng, dựng Tường (Vật cản) & Cửa ra vào
   */
  private handleRoomLayoutAdded(room: {
    id: string
    roomType: string
    name: string
    gridX: number
    gridY: number
    width: number
    height: number
    doorX?: number
    doorY?: number
    floor?: number
  }) {
    this.handleRoomLayoutRemoved(room.id)

    let color = 0x38bdf8
    if (room.roomType === 'office') color = 0x4ade80
    if (room.roomType === 'lounge') color = 0xfb923c
    if (room.roomType === 'pantry') color = 0xc084fc

    // 1. Nền phòng bán trong suốt và nhãn tên phân vùng (Bao bọc chính xác bên trong chu vi vách tường)
    const graphics = this.add.graphics().setDepth(-800)
    graphics.fillStyle(color, 0.08)

    // Chu vi vách tường thực tế:
    // - Tường trái: x = minX * 32 .. minX * 32 + 14 (sát cạnh trái ô)
    // - Tường phải: x = (maxX + 1) * 32 - 14 .. (maxX + 1) * 32 (sát cạnh phải ô)
    // - Tường trên: y = minY * 32 .. minY * 32 + 12 (sát cạnh trên ô)
    // - Tường dưới: y = (maxY + 1) * 32 - 12 .. (maxY + 1) * 32 (sát cạnh dưới ô)
    const innerLeft = room.gridX * 32 + 14
    const innerTop = room.gridY * 32 + 12
    const innerWidth = room.width * 32 - 28
    const innerHeight = room.height * 32 - 24
    if (innerWidth > 0 && innerHeight > 0) {
      graphics.fillRect(innerLeft, innerTop, innerWidth, innerHeight)
    } else {
      graphics.fillRect(room.gridX * 32, room.gridY * 32, room.width * 32, room.height * 32)
    }

    // Đặt tên phòng ở vị trí cân đối phía trên bên trong phòng, depth cao (1000) để không bị tường hay vật thể che
    const textCenterX = (room.gridX + room.width / 2) * 32
    const textY = room.gridY * 32 + 16
    const text = this.add
      .text(textCenterX, textY, room.name, {
        fontFamily: 'Arial',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#000000cc',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 0)
      .setDepth(1000)

    this.roomZonesMap.set(room.id, { graphics, text })

    // 2. Tính toán Cửa và dựng Tường bao quanh chu vi sát mép ô:
    // - Phía trên: sát cạnh trên ô (y = 0..12, frame 88)
    // - Phía bên trái: sát cạnh bên trái ô (x = 0..14, frame 153)
    // - Phía bên phải: sát cạnh bên phải ô (x = 18..31, frame 151)
    // - Phía dưới: sát cạnh dưới ô (y = 20..31, frame 216 offset +20)
    const doorX = room.doorX ?? Math.floor(room.gridX + room.width / 2)
    const doorY = room.doorY ?? (room.gridY + room.height - 1)

    const wallSprites: Phaser.GameObjects.GameObject[] = []
    const minX = room.gridX
    const maxX = room.gridX + room.width - 1
    const minY = room.gridY
    const maxY = room.gridY + room.height - 1

    const createWallTile = (
      x: number,
      y: number,
      textureKey: string,
      bodyW = 32,
      bodyH = 32,
      bodyOffX = 0,
      bodyOffY = 0
    ) => {
      const wall = this.obstaclesGroup.create(x * 32 + 16, y * 32 + 16, textureKey) as Phaser.Physics.Arcade.Sprite
      wall.setDepth(y * 32 + 16)
      if (wall.body) {
        wall.body.setSize(bodyW, bodyH)
        wall.body.setOffset(bodyOffX, bodyOffY)
      }
      wallSprites.push(wall)
      return wall
    }

    // A. Cạnh trên: Sát cạnh trên ô (y = 0..12, custom_wall_0)
    for (let x = minX; x <= maxX; x++) {
      if (!(doorY === minY && x === doorX)) {
        createWallTile(x, minY, 'custom_wall_0', 32, 12, 0, 0)
      }
    }

    // B. Cạnh dưới: Sát cạnh dưới ô (y = 20..31, custom_wall_2)
    for (let x = minX; x <= maxX; x++) {
      if (!(doorY === maxY && x === doorX)) {
        createWallTile(x, maxY, 'custom_wall_2', 32, 12, 0, 20)
      }
    }

    // C. Cạnh trái: Sát cạnh bên trái ô (x = 0..14, custom_wall_3)
    for (let y = minY; y <= maxY; y++) {
      if (!(doorX === minX && y === doorY)) {
        createWallTile(minX, y, 'custom_wall_3', 14, 32, 0, 0)
      }
    }

    // D. Cạnh phải: Sát cạnh bên phải ô (x = 18..31, custom_wall_1)
    for (let y = minY; y <= maxY; y++) {
      if (!(doorX === maxX && y === doorY)) {
        createWallTile(maxX, y, 'custom_wall_1', 14, 32, 18, 0)
      }
    }

    const roomFloor = room.floor ?? 1
    const isVisible = roomFloor === this.currentFloor
    graphics.setVisible(isVisible)
    text.setVisible(isVisible)
    wallSprites.forEach((w) => {
      w.setVisible(isVisible)
      if ((w as any).body) {
        (w as any).body.enable = isVisible
      }
    })

    this.roomWallsMap.set(room.id, wallSprites)
    this.rebuildPathfinder()
  }

  private handleRoomLayoutRemoved(id: string) {
    const existing = this.roomZonesMap.get(id)
    if (existing) {
      existing.graphics.destroy()
      existing.text.destroy()
      this.roomZonesMap.delete(id)
    }

    const walls = this.roomWallsMap.get(id)
    if (walls) {
      walls.forEach((w) => {
        this.obstaclesGroup.remove(w, true, true)
      })
      this.roomWallsMap.delete(id)
      this.rebuildPathfinder()
    }
  }

  private getPlayerFacingDirection(): string {
    if (this.myPlayer?.anims?.currentAnim?.key) {
      const parts = this.myPlayer.anims.currentAnim.key.split('_')
      return parts[parts.length - 1]
    }
    return 'down'
  }

  private isItemInFacingDirection(item: any, direction: string): boolean {
    const dx = item.x - this.myPlayer.x
    const dy = item.y - this.myPlayer.y
    switch (direction) {
      case 'left':
        return dx < -8
      case 'right':
        return dx > 8
      case 'up':
        return dy < -8
      case 'down':
        return dy > 8
      default:
        return false
    }
  }

  private handleItemSelectorOverlap(playerSelector: any, selectionItem: any) {
    let currentItem = playerSelector.selectedItem as Item

    // Ghế đã có người ngồi (bản thân hoặc người khác) tuyệt đối không thể được chọn
    if (selectionItem.itemType === ItemType.CHAIR) {
      const chair = selectionItem as Chair
      if (chair.occupiedBy) {
        if (currentItem === chair) {
          playerSelector.selectedItem = undefined
        }
        chair.clearDialogBox()
        return
      }
    }

    // Khi người chơi đang ngồi trên ghế (SITTING):
    // 1. Tuyệt đối không chọn lại ghế (bao gồm ghế đang ngồi hoặc các ghế xung quanh)
    // để nhường vùng tương tác 3x3 cho máy tính hoặc bảng trắng trên bàn
    if (this.myPlayer?.playerBehavior === PlayerBehavior.SITTING) {
      if (selectionItem.itemType === ItemType.CHAIR || selectionItem === (this.myPlayer as any).chairOnSit) {
        return
      }
      // 2. Nếu món đồ đang chọn trước đó là ghế (do vừa ngồi xuống), hãy xóa để nhường cho máy tính
      if (currentItem?.itemType === ItemType.CHAIR) {
        currentItem = undefined as any
        playerSelector.selectedItem = undefined
      }
    }

    if (currentItem) {
      if (currentItem === selectionItem) {
        return
      }

      // So sánh khoảng cách Euclid tới nhân vật: ưu tiên vật thể ở gần nhất
      const currentDist = Phaser.Math.Distance.Between(
        this.myPlayer.x,
        this.myPlayer.y,
        currentItem.x,
        currentItem.y
      )
      const newDist = Phaser.Math.Distance.Between(
        this.myPlayer.x,
        this.myPlayer.y,
        selectionItem.x,
        selectionItem.y
      )

      if (currentDist < newDist) {
        return
      }

      // Nếu 2 vật thể có cùng khoảng cách, ưu tiên vật thể nằm theo hướng nhìn của người chơi
      if (Math.abs(currentDist - newDist) < 1) {
        const playerDir = this.getPlayerFacingDirection()
        const isCurrentInFacing = this.isItemInFacingDirection(currentItem, playerDir)
        const isNewInFacing = this.isItemInFacingDirection(selectionItem, playerDir)
        if (isCurrentInFacing && !isNewInFacing) {
          return
        }
      }

      if (this.myPlayer.playerBehavior !== PlayerBehavior.SITTING) currentItem.clearDialogBox()
    }

    playerSelector.selectedItem = selectionItem
    selectionItem.onOverlapDialog()
  }

  private handlePlayerJoined(newPlayer: IPlayer, id: string) {
    // Tránh duplicate player: nếu player đã tồn tại trong group/map thì xóa triệt để thực thể cũ
    if (this.otherPlayerMap.has(id)) {
      const existingPlayer = this.otherPlayerMap.get(id)
      if (existingPlayer) {
        this.otherPlayers.remove(existingPlayer, true, true)
        existingPlayer.destroy()
      }
      this.otherPlayerMap.delete(id)
    }

    const baseCharacter = extractBaseCharacterName(newPlayer.anim)
    const otherPlayer = this.add.otherPlayer(
      newPlayer.x,
      newPlayer.y,
      baseCharacter,
      id,
      newPlayer.name
    )
    this.otherPlayers.add(otherPlayer)
    this.otherPlayerMap.set(id, otherPlayer)

    otherPlayer.characterName = baseCharacter
    otherPlayer.floor = newPlayer.floor ?? 1
    if (newPlayer.skinColor) otherPlayer.skinColor = newPlayer.skinColor
    if (newPlayer.hairColor) otherPlayer.hairColor = newPlayer.hairColor
    if (newPlayer.outfitType) otherPlayer.outfitType = newPlayer.outfitType as OutfitType
    if (newPlayer.outfitColor) otherPlayer.outfitColor = newPlayer.outfitColor

    otherPlayer.applyAppearance(baseCharacter, {
      skinColor: otherPlayer.skinColor,
      hairColor: otherPlayer.hairColor,
      outfitType: otherPlayer.outfitType,
      outfitColor: otherPlayer.outfitColor,
    })

    if (newPlayer.anim) {
      otherPlayer.updateOtherPlayer('anim', newPlayer.anim)
    }

    if (newPlayer.statusColor) {
      otherPlayer.updatePlayerNameAndStatus(newPlayer.name, newPlayer.statusColor)
    }

    if (newPlayer.pinnedChat) {
      otherPlayer.updatePinnedDialogBubble(newPlayer.pinnedChat)
    }

    const isVisible = otherPlayer.floor === this.currentFloor && !store.getState().workspace.designMode
    otherPlayer.setVisible(isVisible)
    if (otherPlayer.playerContainer) {
      otherPlayer.playerContainer.setVisible(isVisible)
    }
  }

  private handlePlayerLeft(id: string) {
    if (this.otherPlayerMap.has(id)) {
      const otherPlayer = this.otherPlayerMap.get(id)
      if (otherPlayer) {
        this.otherPlayers.remove(otherPlayer, true, true)
        otherPlayer.destroy()
      }
      this.otherPlayerMap.delete(id)
    }
  }

  private handleMyPlayerReady() {
    this.myPlayer.readyToConnect = true
  }

  private handleMyVideoConnected(connected = true) {
    this.myPlayer.videoConnected = connected
    if (!connected) {
      this.otherPlayerMap.forEach((otherPlayer) => {
        otherPlayer.connected = false
      })
    }
  }

  private handlePlayerUpdated(field: string, value: number | string, id: string) {
    let otherPlayer = this.otherPlayerMap.get(id)
    if (!otherPlayer) {
      const serverPlayer = (this.network as any).room?.state?.players?.get(id)
      if (serverPlayer && serverPlayer.name) {
        this.handlePlayerJoined(serverPlayer, id)
        otherPlayer = this.otherPlayerMap.get(id)
      }
    }
    otherPlayer?.updateOtherPlayer(field, value)
    if (field === 'floor') {
      this.refreshFloorVisibility()
    }
  }

  private handlePlayersOverlap(myPlayer: any, otherPlayer: any) {
    if (otherPlayer.floor !== this.currentFloor) return
    otherPlayer.makeCall(myPlayer, this.network?.webRTC)
  }

  private handleItemUserAdded(playerId: string, itemId: string, itemType: ItemType) {
    if (itemType === ItemType.COMPUTER) {
      const computer = this.computerMap.get(itemId)
      computer?.addCurrentUser(playerId)
    } else if (itemType === ItemType.WHITEBOARD) {
      const whiteboard = this.whiteboardMap.get(itemId)
      whiteboard?.addCurrentUser(playerId)
    }
  }

  private handleItemUserRemoved(playerId: string, itemId: string, itemType: ItemType) {
    if (itemType === ItemType.COMPUTER) {
      const computer = this.computerMap.get(itemId)
      computer?.removeCurrentUser(playerId)
    } else if (itemType === ItemType.WHITEBOARD) {
      const whiteboard = this.whiteboardMap.get(itemId)
      whiteboard?.removeCurrentUser(playerId)
    }
  }

  private handleChatMessageAdded(playerId: string, content: string) {
    const otherPlayer = this.otherPlayerMap.get(playerId)
    otherPlayer?.updateDialogBubble(content)
  }

  /**
   * Kiểm tra xem vị trí tile (x, y) trên tầng hiện tại có thuộc phòng họp đang bị khóa riêng tư hay không
   * Quy tắc: Chỉ có chủ phòng (host của lịch đặt) và người được mời tham gia (participants) mới được vào.
   * Người đặt phòng nếu không phải chủ phòng và không nằm trong danh sách người tham gia cũng bị chặn.
   */
  isTileRestrictedForMyPlayer(
    tileX: number,
    tileY: number
  ): { restricted: boolean; roomName?: string; host?: string; room?: any } {
    const state = store.getState()
    const currentRooms = Object.values(state.workspace.rooms || {})
    const bookings = state.meeting?.meetingBookings || []
    const now = Date.now()

    const normalize = (v?: string | null) => (v || '').trim().toLowerCase()
    const myName = normalize(state.user.playerName)
    const myUsername = normalize((state.user as any).username)
    const myId = normalize(state.user.userId)

    for (const room of currentRooms) {
      const roomFloor = room.floor || 1
      if (roomFloor !== this.currentFloor) continue

      if (
        tileX >= room.gridX &&
        tileX < room.gridX + room.width &&
        tileY >= room.gridY &&
        tileY < room.gridY + room.height
      ) {
        // Kiểm tra xem phòng này có cuộc họp nào đang diễn ra ngay lúc này không
        const activeBooking = bookings.find(
          (b) => b.roomId === room.id && now >= b.startTimestamp && now <= b.endTimestamp
        )

        if (activeBooking) {
          const bookingHost = normalize(activeBooking.host)
          const bookingHostId = normalize(activeBooking.hostId)
          const isHost =
            (bookingHost !== '' && (bookingHost === myName || bookingHost === myUsername)) ||
            (bookingHostId !== '' && bookingHostId === myId)

          const isParticipant =
            Array.isArray(activeBooking.participants) &&
            activeBooking.participants.some((p) => {
              const normP = normalize(p)
              return normP !== '' && (normP === myName || normP === myUsername || normP === myId)
            })

          if (!isHost && !isParticipant) {
            return {
              restricted: true,
              roomName: room.name,
              host: activeBooking.host,
              room,
            }
          }
        }
      }
    }

    return { restricted: false }
  }

  /**
   * Tính toán ô tile nằm ngay sát phía ngoài của cổng / cửa phòng họp
   */
  getOutsideDoorTile(room: any): { x: number; y: number } {
    const minX = room.gridX
    const maxX = room.gridX + room.width - 1
    const minY = room.gridY
    const maxY = room.gridY + room.height - 1

    const doorX = room.doorX ?? Math.floor(room.gridX + room.width / 2)
    const doorY = room.doorY ?? maxY

    let outX = doorX
    let outY = doorY

    if (doorY === maxY) {
      outY = doorY + 1
    } else if (doorY === minY) {
      outY = doorY - 1
    } else if (doorX === minX) {
      outX = doorX - 1
    } else if (doorX === maxX) {
      outX = doorX + 1
    } else {
      outY = doorY + 1
    }

    return { x: outX, y: outY }
  }

  /**
   * Cập nhật nhãn tên phòng để hiển thị trạng thái đang họp riêng tư
   * Đồng thời thiết lập vật cản vật lý tại cửa đối với người không có quyền truy cập
   */
  updateMeetingRoomBadges() {
    const state = store.getState()
    const currentRooms = Object.values(state.workspace.rooms || {})
    const bookings = state.meeting?.meetingBookings || []
    const now = Date.now()

    const normalize = (v?: string | null) => (v || '').trim().toLowerCase()
    const myName = normalize(state.user.playerName)
    const myUsername = normalize((state.user as any).username)
    const myId = normalize(state.user.userId)

    let barriersChanged = false

    for (const room of currentRooms) {
      const zone = this.roomZonesMap.get(room.id)
      const activeBooking = bookings.find(
        (b) => b.roomId === room.id && now >= b.startTimestamp && now <= b.endTimestamp
      )

      if (zone && zone.text) {
        if (activeBooking) {
          zone.text.setText(`🔒 [Đang họp] ${room.name}`)
          zone.text.setBackgroundColor('#dc2626e6')
        } else {
          zone.text.setText(room.name)
          zone.text.setBackgroundColor('#000000cc')
        }
      }

      // Kiểm tra rào cản vật lý tại cửa phòng họp
      const doorX = room.doorX ?? Math.floor(room.gridX + room.width / 2)
      const doorY = room.doorY ?? (room.gridY + room.height - 1)
      const roomFloor = room.floor || 1

      if (activeBooking && roomFloor === this.currentFloor) {
        const bookingHost = normalize(activeBooking.host)
        const bookingHostId = normalize(activeBooking.hostId)
        const isHost =
          (bookingHost !== '' && (bookingHost === myName || bookingHost === myUsername)) ||
          (bookingHostId !== '' && bookingHostId === myId)

        const isParticipant =
          Array.isArray(activeBooking.participants) &&
          activeBooking.participants.some((p) => {
            const normP = normalize(p)
            return normP !== '' && (normP === myName || normP === myUsername || normP === myId)
          })

        if (!isHost && !isParticipant) {
          // Người chơi KHÔNG được phép vào -> Đặt vật cản vật lý chặn cửa
          if (!this.privateRoomBarriers.has(room.id)) {
            const barrier = this.obstaclesGroup.create(
              doorX * 32 + 16,
              doorY * 32 + 16,
              'custom_wall_2'
            ) as Phaser.Physics.Arcade.Sprite
            barrier.setVisible(false)
            if (barrier.body) {
              barrier.body.setSize(32, 32)
            }
            this.privateRoomBarriers.set(room.id, barrier)
            barriersChanged = true
          }
        } else {
          // Người chơi được phép vào -> Gỡ bỏ vật cản cửa nếu có
          if (this.privateRoomBarriers.has(room.id)) {
            const barrier = this.privateRoomBarriers.get(room.id)
            if (barrier) {
              this.obstaclesGroup.remove(barrier, true, true)
            }
            this.privateRoomBarriers.delete(room.id)
            barriersChanged = true
          }
        }
      } else {
        // Không có cuộc họp nào đang diễn ra -> Gỡ bỏ vật cản cửa nếu có
        if (this.privateRoomBarriers.has(room.id)) {
          const barrier = this.privateRoomBarriers.get(room.id)
          if (barrier) {
            this.obstaclesGroup.remove(barrier, true, true)
          }
          this.privateRoomBarriers.delete(room.id)
          barriersChanged = true
        }
      }
    }

    if (barriersChanged) {
      this.rebuildPathfinder()
    }
  }

  update(t: number, dt: number) {
    const state = store.getState()
    if (state.workspace.designMode) {
      if (this.myPlayer) {
        if (this.myPlayer.visible) this.myPlayer.setVisible(false)
        if (this.myPlayer.playerContainer?.visible) this.myPlayer.playerContainer.setVisible(false)
      }
      return
    }

    if (this.myPlayer && this.network) {
      this.playerSelector.update(this.myPlayer, this.cursors)
      this.myPlayer.update(this.playerSelector, this.cursors, this.keyE, this.keyR, this.network)

      // Cập nhật nhãn tên phòng họp định kỳ mỗi 2 giây
      if (t - this.lastMeetingBadgeCheckTime > 2000) {
        this.lastMeetingBadgeCheckTime = t
        this.updateMeetingRoomBadges()
      }

      // Kiểm tra quyền vào phòng họp riêng tư trong khoảng thời gian diễn ra cuộc họp
      const playerTileX = Math.floor(this.myPlayer.x / 32)
      const playerTileY = Math.floor(this.myPlayer.y / 32)
      const restriction = this.isTileRestrictedForMyPlayer(playerTileX, playerTileY)

      if (restriction.restricted) {
        // Chặn người chơi: Đẩy ra ngoài và ngắt mọi đường đi
        this.myPlayer.clearMovePath()
        this.myPlayer.setVelocity(0, 0)

        let targetX = 0
        let targetY = 0
        if (
          this.lastSafeTilePos &&
          !this.isTileRestrictedForMyPlayer(this.lastSafeTilePos.x, this.lastSafeTilePos.y).restricted
        ) {
          targetX = this.lastSafeTilePos.x * 32 + 16
          targetY = this.lastSafeTilePos.y * 32 + 16
        } else if (restriction.room) {
          const outTile = this.getOutsideDoorTile(restriction.room)
          targetX = outTile.x * 32 + 16
          targetY = outTile.y * 32 + 16
        }

        if (targetX > 0 && targetY > 0) {
          this.myPlayer.setPosition(targetX, targetY)
          if (this.myPlayer.playerContainer) {
            this.myPlayer.playerContainer.setPosition(targetX, targetY - 30)
          }
          this.network.updatePlayer(
            targetX,
            targetY,
            this.myPlayer.anims.currentAnim?.key || 'adam_idle_down'
          )
        }

        if (t - this.lastRestrictedNoticeTime > 2500) {
          this.lastRestrictedNoticeTime = t
          store.dispatch(
            setErrorNotice(
              'Phòng này đang họp, bạn không được mời để tham gia cuộc họp này, vui lòng liên hệ chủ phòng'
            )
          )
        }
      } else {
        this.lastSafeTilePos = { x: playerTileX, y: playerTileY }

        // Kiểm tra khi người chơi đứng sát cổng phòng họp đang họp riêng tư
        if (this.privateRoomBarriers.size > 0) {
          for (const [roomId, barrier] of this.privateRoomBarriers.entries()) {
            const barrierSprite = barrier as Phaser.Physics.Arcade.Sprite
            if (barrierSprite && barrierSprite.body) {
              const distToDoor = Phaser.Math.Distance.Between(
                this.myPlayer.x,
                this.myPlayer.y,
                barrierSprite.x,
                barrierSprite.y
              )
              if (distToDoor < 45) {
                if (t - this.lastRestrictedNoticeTime > 2500) {
                  this.lastRestrictedNoticeTime = t
                  store.dispatch(
                    setErrorNotice(
                      'Phòng này đang họp, bạn không được mời để tham gia cuộc họp này, vui lòng liên hệ chủ phòng'
                    )
                  )
                }
              }
            }
          }
        }
      }

      // Kiểm tra bước lên cửa chuyển tầng
      if (this.doorCooldown > 0) {
        this.doorCooldown -= dt
      } else if (this.myPlayer.playerBehavior !== PlayerBehavior.SITTING) {
        const playerGridX = Math.floor(this.myPlayer.x / 32)
        const playerGridY = Math.floor(this.myPlayer.y / 32)
        const doors = state.workspace.floorsConfig?.doors || []

        for (const door of doors) {
          if (door.gridX === playerGridX && door.gridY === playerGridY) {
            if (door.fromFloor === this.currentFloor) {
              this.doorCooldown = 2000
              this.changeFloor(door.toFloor, door.gridX, door.gridY)
              break
            } else if (door.toFloor === this.currentFloor) {
              this.doorCooldown = 2000
              this.changeFloor(door.fromFloor, door.gridX, door.gridY)
              break
            }
          }
        }
      }
    }
  }

  getMinZoom(): number {
    if (!this.map || !this.cameras?.main) return 0.5
    const skyMargin = 10 * (this.map.tileWidth || 32)
    const mapW = (this.map.widthInPixels || 32 * 50) + skyMargin * 2
    const mapH = (this.map.heightInPixels || 32 * 50) + skyMargin * 2
    const camW = this.cameras.main.width || window.innerWidth
    const camH = this.cameras.main.height || window.innerHeight
    return Math.max(camW / mapW, camH / mapH)
  }

  getMinZoomNoSky(): number {
    return this.getMinZoom()
  }

  clampCameraBounds() {
    if (!this.map || !this.cameras?.main) return
    const skyMargin = 10 * (this.map.tileWidth || 32)
    const mapW = this.map.widthInPixels
    const mapH = this.map.heightInPixels
    const viewW = this.cameras.main.width / this.cameras.main.zoom
    const viewH = this.cameras.main.height / this.cameras.main.zoom

    const minScrollX = -skyMargin
    const minScrollY = -skyMargin
    const maxScrollX = Math.max(minScrollX, mapW + skyMargin - viewW)
    const maxScrollY = Math.max(minScrollY, mapH + skyMargin - viewH)

    this.cameras.main.scrollX = Phaser.Math.Clamp(this.cameras.main.scrollX, minScrollX, maxScrollX)
    this.cameras.main.scrollY = Phaser.Math.Clamp(this.cameras.main.scrollY, minScrollY, maxScrollY)
  }

  clampCameraZoom() {
    if (!this.cameras?.main) return
    const isDesign = store.getState().workspace.designMode
    if (isDesign) return // Không ép clamp zoom trong Design mode để user tự do nhìn toàn cảnh sky

    const minZoom = this.getMinZoom()
    const maxZoom = Math.max(3.5, minZoom + 1.5)
    if (this.cameras.main.zoom < minZoom) {
      this.cameras.main.setZoom(minZoom)
    } else if (this.cameras.main.zoom > maxZoom) {
      this.cameras.main.setZoom(maxZoom)
    }
    this.clampCameraBounds()
  }
}
