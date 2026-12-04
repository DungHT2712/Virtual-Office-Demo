import { Schema, ArraySchema, SetSchema, MapSchema, type } from '@colyseus/schema'
import {
  IPlayer,
  IOfficeState,
  IComputer,
  IWhiteboard,
  IChatMessage,
} from '../../../types/IOfficeState'
import { WorkspaceState } from './WorkspaceState'
import { RoomState } from './RoomState'
import { FurnitureState } from './FurnitureState'

export { WorkspaceState } from './WorkspaceState'
export { RoomState } from './RoomState'
export { FurnitureState } from './FurnitureState'

export class Player extends Schema implements IPlayer {
  @type('string') name = ''
  @type('number') x = 705
  @type('number') y = 500
  @type('string') anim = 'adam_idle_down'
  @type('boolean') readyToConnect = false
  @type('boolean') videoConnected = false
  @type('string') skinColor = '#f5cfa0'
  @type('string') hairColor = '#4a3728'
  @type('string') outfitType = 'casual'
  @type('string') outfitColor = '#3b82f6'
  @type('number') floor = 1
  @type('string') statusColor = '#107c41'
  @type('string') statusName = 'Sẵn sàng'
  @type('string') pinnedChat = ''
}

export class Computer extends Schema implements IComputer {
  @type({ set: 'string' }) connectedUser = new SetSchema<string>()
}

export class Whiteboard extends Schema implements IWhiteboard {
  @type('string') roomId = getRoomId()
  @type({ set: 'string' }) connectedUser = new SetSchema<string>()
}

export class ChatMessage extends Schema implements IChatMessage {
  @type('string') author = ''
  @type('number') createdAt = new Date().getTime()
  @type('string') content = ''
}

export class OfficeState extends Schema implements IOfficeState {
  @type({ map: Player })
  players = new MapSchema<Player>()

  @type({ map: Computer })
  computers = new MapSchema<Computer>()

  @type({ map: Whiteboard })
  whiteboards = new MapSchema<Whiteboard>()

  @type([ChatMessage])
  chatMessages = new ArraySchema<ChatMessage>()

  @type(WorkspaceState)
  workspace = new WorkspaceState()

  @type({ map: RoomState })
  mapRooms = new MapSchema<RoomState>()

  @type({ map: FurnitureState })
  furniture = new MapSchema<FurnitureState>()
}

export const whiteboardRoomIds = new Set<string>()
const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const charactersLength = characters.length

function getRoomId(): string {
  let result = ''
  for (let i = 0; i < 12; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength))
  }
  if (!whiteboardRoomIds.has(result)) {
    whiteboardRoomIds.add(result)
    return result
  } else {
    console.log('roomId exists, remaking another one.')
    return getRoomId()
  }
}
