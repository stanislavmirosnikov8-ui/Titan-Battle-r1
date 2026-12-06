import { Peer, type DataConnection } from 'peerjs';
import {
  COOP_MAX_PLAYERS,
  CharacterId,
  CoopPostChoice,
  CoopRoomSummary,
  EnemyId,
} from '../types/game';

export type CoopEventHandler = {
  onRoomCreated?: (room: CoopRoomSummary, myId: string) => void;
  onRoomJoined?: (room: CoopRoomSummary, myId: string) => void;
  onRoomUpdated?: (room: CoopRoomSummary) => void;
  onMatchStarted?: (room: CoopRoomSummary) => void;
  onLobbyReturned?: (room: CoopRoomSummary) => void;
  onPlayerLeft?: (info: {
    playerId: string;
    playerName: string;
    newHostId?: string;
    room: CoopRoomSummary;
  }) => void;
  onRoomClosed?: (message: string) => void;
  onKicked?: (message: string) => void;
  onPlayerSync?: (fromId: string, state: any) => void;
  onBossSync?: (state: any) => void;
  onGameEvent?: (fromId: string, event: any) => void;
  onError?: (message: string) => void;
};

type TransportMode = 'none' | 'ws' | 'p2p';

type P2pJoinResult =
  | { ok: true }
  | { ok: false; reason: 'not_found' | 'signaling_failed' | 'webrtc_timeout' | 'aborted' }
  | { ok: false; reason: 'rejected'; message: string };

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_RE = /^[A-Z0-9]{5}$/;
const PEER_ID_PREFIX = 'titan-battle-r1-coop-';

const VALID_CHARACTER_IDS = new Set<CharacterId>([
  'videotaper',
  'brute',
  'titan',
  'pcman',
  'executioner',
  'tvman',
  'speakerman',
  'injured_tvman',
  'clockman',
  'injured_titan',
  'injured_speakerman',
  'mafia',
]);

const VALID_BOSS_IDS = new Set<EnemyId>([
  'gman4',
  'scientist',
  'skull',
  'detainer',
  'astroufo',
  'astrojuggernaut',
  'watchman',
]);

const P2P_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

const STATIC_ONLY_HOST_SUFFIXES = [
  '.github.io',
  '.pages.dev',
  '.netlify.app',
  '.vercel.app',
];

const HEARTBEAT_INTERVAL_MS = 3500;
const HEARTBEAT_TIMEOUT_MS = 15000;
const MAX_SYNC_BUFFERED_BYTES = 49152;

function sanitizeCharacterId(raw: unknown): CharacterId {
  if (typeof raw === 'string' && VALID_CHARACTER_IDS.has(raw as CharacterId)) {
    return raw as CharacterId;
  }
  return 'videotaper';
}

function sanitizeBossId(raw: unknown): EnemyId {
  if (typeof raw === 'string' && VALID_BOSS_IDS.has(raw as EnemyId)) {
    return raw as EnemyId;
  }
  return 'gman4';
}

function sanitizeDisplayName(raw: unknown, fallback: string): string {
  const cleaned = typeof raw === 'string' ? raw.trim().slice(0, 20) : '';
  return cleaned || fallback;
}

function makeClientId(): string {
  return 'p_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36).slice(-3);
}

function generateRoomCode(): string {
  let code = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(5);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 5; i++) {
      code += ROOM_CODE_ALPHABET.charAt(bytes[i] % ROOM_CODE_ALPHABET.length);
    }
    return code;
  }
  for (let i = 0; i < 5; i++) {
    code += ROOM_CODE_ALPHABET.charAt(Math.floor(Math.random() * ROOM_CODE_ALPHABET.length));
  }
  return code;
}

function peerIdForCode(code: string): string {
  return `${PEER_ID_PREFIX}${code.toUpperCase()}`;
}

function cloneRoom(room: CoopRoomSummary): CoopRoomSummary {
  return {
    code: room.code,
    hasPassword: room.hasPassword,
    bossId: room.bossId,
    phase: room.phase,
    maxPlayers: room.maxPlayers,
    matchSeq: room.matchSeq,
    players: room.players.map((p) => ({ ...p })),
  };
}

function normalizeWsUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:') parsed.protocol = 'ws:';
    else if (parsed.protocol === 'https:') parsed.protocol = 'wss:';
    else if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') return null;
    if (!parsed.pathname || parsed.pathname === '/') {
      parsed.pathname = '/ws';
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function resolveExplicitWsUrl(): string | null {
  const env = (typeof import.meta !== 'undefined' && (import.meta as any).env) || {};
  const explicitWs = typeof env.VITE_WS_URL === 'string' ? normalizeWsUrl(env.VITE_WS_URL) : null;
  if (explicitWs) return explicitWs;
  const apiBase = typeof env.VITE_API_BASE === 'string' ? normalizeWsUrl(env.VITE_API_BASE) : null;
  if (apiBase) return apiBase;
  return null;
}

function canTrySameOriginWs(): boolean {
  if (typeof window === 'undefined') return false;
  const { protocol, hostname, host } = window.location;
  if (!host || (protocol !== 'http:' && protocol !== 'https:')) return false;
  const lower = hostname.toLowerCase();
  for (const suffix of STATIC_ONLY_HOST_SUFFIXES) {
    if (lower.endsWith(suffix)) return false;
  }
  return true;
}

function getSameOriginWsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

function parseIncomingPayload(raw: unknown): any | null {
  if (raw && typeof raw === 'object') return raw;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return null;
}

function createPeerInstance(id?: string): Peer {
  const options = {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
    pingInterval: 10000,
    config: {
      iceServers: P2P_ICE_SERVERS,
      iceCandidatePoolSize: 4,
    },
  };
  return id ? new Peer(id, options) : new Peer(options);
}

interface HostGuestEntry {
  playerId: string;
  conn: DataConnection;
  lastSeen: number;
}

export class CoopNetworkClient {
  private transport: TransportMode = 'none';
  private ws: WebSocket | null = null;
  private peer: Peer | null = null;
  private p2pHostConn: DataConnection | null = null; // used when guest
  private p2pGuests = new Map<string, HostGuestEntry>(); // used when host (up to 4 guests)
  private p2pPassword: string | undefined = undefined;
  private closedConns = new WeakSet<DataConnection>();
  private peerReconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private guestLastPongAt = 0;

  private handlers: CoopEventHandler = {};
  private currentRoom: CoopRoomSummary | null = null;
  private myId: string = '';
  private opSeq = 0;
  private unloadBound = false;
  private pendingWsJoinResolver: ((res: 'joined' | 'not_found' | 'rejected') => void) | null = null;

  constructor() {
    this.bindUnloadCleanup();
  }

  private bindUnloadCleanup() {
    if (this.unloadBound || typeof window === 'undefined') return;
    this.unloadBound = true;
    const handleUnload = () => {
      if (this.currentRoom || this.peer || this.ws) {
        this.leaveRoom();
      }
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
  }

  public setHandlers(handlers: CoopEventHandler) {
    this.handlers = { ...this.handlers, ...handlers };
  }

  public getRoom(): CoopRoomSummary | null {
    return this.currentRoom;
  }

  public getMyId(): string {
    return this.myId;
  }

  public isRoomHost(): boolean {
    if (!this.currentRoom || !this.myId) return false;
    const first = this.currentRoom.players[0];
    return Boolean(first && first.id === this.myId);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private clearPeerReconnectTimer() {
    if (this.peerReconnectTimer !== null) {
      clearTimeout(this.peerReconnectTimer);
      this.peerReconnectTimer = null;
    }
  }

  private teardownTransport(notifyPeers: boolean) {
    this.stopHeartbeat();
    this.clearPeerReconnectTimer();
    if (this.pendingWsJoinResolver) {
      const r = this.pendingWsJoinResolver;
      this.pendingWsJoinResolver = null;
      r('rejected');
    }

    const prevWs = this.ws;
    this.ws = null;
    if (prevWs) {
      if (notifyPeers && prevWs.readyState === WebSocket.OPEN) {
        try {
          prevWs.send(JSON.stringify({ type: 'coop_leave' }));
        } catch {}
      }
      prevWs.onopen = null;
      prevWs.onclose = null;
      prevWs.onerror = null;
      prevWs.onmessage = null;
      try {
        prevWs.close();
      } catch {}
    }

    const prevHostConn = this.p2pHostConn;
    const prevGuests = Array.from(this.p2pGuests.values());
    const prevPeer = this.peer;
    this.p2pHostConn = null;
    this.p2pGuests.clear();
    this.peer = null;
    this.p2pPassword = undefined;

    if (prevHostConn) {
      this.closedConns.add(prevHostConn);
      if (notifyPeers && prevHostConn.open) {
        this.sendP2pRaw(prevHostConn, { type: 'coop_leave' });
      }
    }

    for (const g of prevGuests) {
      this.closedConns.add(g.conn);
      if (notifyPeers && g.conn.open) {
        this.sendP2pRaw(g.conn, {
          type: 'coop_room_closed',
          message: 'Хост покинул лобби',
        });
      }
    }

    if (prevHostConn || prevGuests.length > 0 || prevPeer) {
      const cleanup = () => {
        if (prevHostConn) {
          try {
            prevHostConn.close();
          } catch {}
        }
        for (const g of prevGuests) {
          try {
            g.conn.close();
          } catch {}
        }
        if (prevPeer && !prevPeer.destroyed) {
          try {
            prevPeer.destroy();
          } catch {}
        }
      };
      if (notifyPeers && (prevHostConn?.open || prevGuests.some((g) => g.conn.open))) {
        setTimeout(cleanup, 120);
      } else {
        cleanup();
      }
    }

    this.transport = 'none';
    this.currentRoom = null;
    this.myId = '';
  }

  private sendWs(payload: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
      } catch {}
    }
  }

  private sendP2pRaw(conn: DataConnection | null | undefined, payload: any, dropIfCongested = false) {
    if (!conn || !conn.open) return;
    if (dropIfCongested) {
      const dc = (conn as { dataChannel?: RTCDataChannel }).dataChannel;
      if (dc && dc.bufferedAmount > MAX_SYNC_BUFFERED_BYTES) {
        return;
      }
    }
    try {
      conn.send(payload);
    } catch {}
  }

  private broadcastP2pFromHost(payload: any, excludeId?: string, dropIfCongested = false) {
    for (const [id, entry] of this.p2pGuests.entries()) {
      if (excludeId && id === excludeId) continue;
      this.sendP2pRaw(entry.conn, payload, dropIfCongested);
    }
  }

  private connectWs(wsUrl: string, timeoutMs: number, seq: number): Promise<boolean> {
    return new Promise((resolve) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      let ws: WebSocket | null = null;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        if (!ok && ws) {
          ws.onopen = null;
          ws.onclose = null;
          ws.onerror = null;
          ws.onmessage = null;
          try {
            ws.close();
          } catch {}
          if (this.ws === ws) this.ws = null;
        }
        resolve(ok);
      };

      try {
        ws = new WebSocket(wsUrl);
        this.ws = ws;
        timer = setTimeout(() => finish(false), timeoutMs);

        ws.onopen = () => {
          if (seq !== this.opSeq) {
            finish(false);
            return;
          }
          this.transport = 'ws';
          finish(true);
        };

        ws.onclose = () => {
          if (!settled) {
            finish(false);
            return;
          }
          if (this.ws === ws) {
            const hadRoom = this.currentRoom !== null;
            this.ws = null;
            this.transport = 'none';
            this.currentRoom = null;
            this.myId = '';
            if (this.pendingWsJoinResolver) {
              const r = this.pendingWsJoinResolver;
              this.pendingWsJoinResolver = null;
              r('not_found');
            }
            if (hadRoom) {
              this.handlers.onRoomClosed?.('Соединение с сервером потеряно');
            }
          }
        };

        ws.onerror = () => {
          if (!settled) finish(false);
        };

        ws.onmessage = (event) => {
          if (this.ws !== ws) return;
          this.handleWsMessage(event.data);
        };
      } catch {
        finish(false);
      }
    });
  }

  private handleWsMessage(data: unknown) {
    const msg = parseIncomingPayload(data);
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'coop_created':
        this.myId = String(msg.myId || '');
        this.currentRoom = msg.room ? cloneRoom(msg.room) : null;
        if (this.currentRoom) {
          this.handlers.onRoomCreated?.(cloneRoom(this.currentRoom), this.myId);
        }
        break;

      case 'coop_joined':
        this.myId = String(msg.myId || '');
        this.currentRoom = msg.room ? cloneRoom(msg.room) : null;
        if (this.pendingWsJoinResolver) {
          const r = this.pendingWsJoinResolver;
          this.pendingWsJoinResolver = null;
          r('joined');
        }
        if (this.currentRoom) {
          this.handlers.onRoomJoined?.(cloneRoom(this.currentRoom), this.myId);
        }
        break;

      case 'coop_room_updated':
        if (msg.room) {
          this.currentRoom = cloneRoom(msg.room);
          this.handlers.onRoomUpdated?.(cloneRoom(this.currentRoom));
        }
        break;

      case 'coop_match_started':
        if (msg.room) {
          this.currentRoom = cloneRoom(msg.room);
          this.handlers.onMatchStarted?.(cloneRoom(this.currentRoom));
        }
        break;

      case 'coop_lobby_returned':
        if (msg.room) {
          this.currentRoom = cloneRoom(msg.room);
          this.handlers.onLobbyReturned?.(cloneRoom(this.currentRoom));
        }
        break;

      case 'coop_player_left':
        if (msg.room) {
          this.currentRoom = cloneRoom(msg.room);
          this.handlers.onPlayerLeft?.({
            playerId: String(msg.playerId || ''),
            playerName: String(msg.playerName || 'Игрок'),
            newHostId: typeof msg.newHostId === 'string' ? msg.newHostId : undefined,
            room: cloneRoom(this.currentRoom),
          });
        }
        break;

      case 'coop_room_closed':
        this.currentRoom = null;
        this.myId = '';
        this.handlers.onRoomClosed?.(String(msg.message || 'Лобби закрыто'));
        break;

      case 'coop_kicked':
        this.currentRoom = null;
        this.myId = '';
        this.handlers.onKicked?.(String(msg.message || 'Хост исключил вас из лобби'));
        break;

      case 'coop_player_sync':
        if (typeof msg.fromId === 'string' && msg.state) {
          this.handlers.onPlayerSync?.(msg.fromId, msg.state);
        }
        break;

      case 'coop_boss_sync':
        if (msg.state) {
          this.handlers.onBossSync?.(msg.state);
        }
        break;

      case 'coop_event':
        if (msg.room) {
          this.currentRoom = cloneRoom(msg.room);
          this.handlers.onRoomUpdated?.(cloneRoom(this.currentRoom));
        }
        if (msg.event) {
          this.handlers.onGameEvent?.(String(msg.fromId || ''), msg.event);
        }
        break;

      case 'coop_error':
        if (this.pendingWsJoinResolver) {
          const r = this.pendingWsJoinResolver;
          this.pendingWsJoinResolver = null;
          if (msg.reason === 'not_found') {
            r('not_found');
            break;
          }
          r('rejected');
        }
        this.handlers.onError?.(String(msg.message || 'Ошибка подключения'));
        break;
    }
  }

  // --- PeerJS Multi-Peer Star Topology (Fallback for static hosts like GitHub Pages) ---
  private openHostPeer(code: string, seq: number): Promise<{ peer: Peer } | { error: 'taken' | 'failed' | 'aborted' }> {
    return new Promise((resolve) => {
      if (seq !== this.opSeq) {
        resolve({ error: 'aborted' });
        return;
      }
      let settled = false;
      let peer: Peer | null = null;
      const timer = setTimeout(() => finish({ error: 'failed' }), 7000);

      const finish = (result: { peer: Peer } | { error: 'taken' | 'failed' | 'aborted' }) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if ('error' in result && peer && !peer.destroyed) {
          try {
            peer.destroy();
          } catch {}
        }
        resolve(result);
      };

      try {
        peer = createPeerInstance(peerIdForCode(code));
        peer.on('open', () => {
          if (seq !== this.opSeq || !peer) {
            finish({ error: 'aborted' });
            return;
          }
          finish({ peer });
        });
        peer.on('error', (err) => {
          const errType = (err as { type?: string })?.type;
          if (!settled) {
            finish({ error: errType === 'unavailable-id' ? 'taken' : 'failed' });
          }
        });
      } catch {
        finish({ error: 'failed' });
      }
    });
  }

  private startHostP2pHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      const now = Date.now();
      for (const [playerId, entry] of Array.from(this.p2pGuests.entries())) {
        if (!entry.conn.open || now - entry.lastSeen > HEARTBEAT_TIMEOUT_MS) {
          this.dropP2pGuest(playerId, entry.conn);
          continue;
        }
        this.sendP2pRaw(entry.conn, { type: 'ping' });
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  private dropP2pGuest(playerId: string, conn: DataConnection) {
    if (this.closedConns.has(conn)) return;
    this.closedConns.add(conn);
    this.p2pGuests.delete(playerId);
    try {
      conn.close();
    } catch {}

    if (!this.currentRoom) return;
    const idx = this.currentRoom.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
    const [removed] = this.currentRoom.players.splice(idx, 1);
    const snapshot = cloneRoom(this.currentRoom);
    this.broadcastP2pFromHost({
      type: 'coop_player_left',
      playerId,
      playerName: removed.name,
      room: snapshot,
    });
    this.handlers.onPlayerLeft?.({
      playerId,
      playerName: removed.name,
      room: snapshot,
    });

    if (
      this.currentRoom.phase === 'postmatch' &&
      this.currentRoom.players.length > 0 &&
      this.currentRoom.players.every((p) => p.postChoice === 'rematch')
    ) {
      this.launchP2pMatchAsHost();
    }
  }

  private launchP2pMatchAsHost() {
    if (!this.currentRoom || !this.isRoomHost()) return;
    this.currentRoom.phase = 'playing';
    this.currentRoom.matchSeq += 1;
    for (const p of this.currentRoom.players) p.postChoice = null;
    const snapshot = cloneRoom(this.currentRoom);
    this.broadcastP2pFromHost({ type: 'coop_match_started', room: snapshot });
    this.handlers.onMatchStarted?.(snapshot);
  }

  private rejectP2pConn(conn: DataConnection, message: string) {
    this.closedConns.add(conn);
    this.sendP2pRaw(conn, { type: 'coop_error', message });
    setTimeout(() => {
      try {
        conn.close();
      } catch {}
    }, 180);
  }

  private handleIncomingP2pGuest(conn: DataConnection) {
    let acceptedId: string | null = null;
    const handshakeTimer = setTimeout(() => {
      if (!acceptedId) {
        this.closedConns.add(conn);
        try {
          conn.close();
        } catch {}
      }
    }, 10000);

    conn.on('data', (raw) => {
      const msg = parseIncomingPayload(raw);
      if (!msg || typeof msg.type !== 'string') return;

      if (!acceptedId) {
        if (msg.type !== 'coop_join_req') return;
        clearTimeout(handshakeTimer);
        if (!this.currentRoom || !this.isRoomHost()) {
          this.rejectP2pConn(conn, 'Лобби закрыто');
          return;
        }
        if (this.currentRoom.players.length >= COOP_MAX_PLAYERS) {
          this.rejectP2pConn(conn, `В команде уже максимум (${COOP_MAX_PLAYERS}) игроков`);
          return;
        }
        if (this.currentRoom.phase === 'playing') {
          this.rejectP2pConn(conn, 'Бой в этом лобби уже идёт');
          return;
        }
        if (this.p2pPassword && this.p2pPassword !== String(msg.password || '').trim()) {
          this.rejectP2pConn(conn, 'Неверный пароль от лобби');
          return;
        }

        const newId = makeClientId();
        acceptedId = newId;
        this.p2pGuests.set(newId, { playerId: newId, conn, lastSeen: Date.now() });
        this.currentRoom.players.push({
          id: newId,
          name: sanitizeDisplayName(msg.name, `Боец ${this.currentRoom.players.length + 1}`),
          character: sanitizeCharacterId(msg.character),
          isHost: false,
          postChoice: null,
        });

        const snapshot = cloneRoom(this.currentRoom);
        this.sendP2pRaw(conn, { type: 'coop_joined', myId: newId, room: snapshot });
        this.broadcastP2pFromHost({ type: 'coop_room_updated', room: snapshot }, newId);
        this.handlers.onRoomUpdated?.(snapshot);
        return;
      }

      const entry = this.p2pGuests.get(acceptedId);
      if (!entry || entry.conn !== conn || !this.currentRoom) return;
      entry.lastSeen = Date.now();

      switch (msg.type) {
        case 'ping':
          this.sendP2pRaw(conn, { type: 'pong' });
          break;
        case 'pong':
          break;
        case 'coop_change_char': {
          const pl = this.currentRoom.players.find((p) => p.id === acceptedId);
          if (pl) {
            pl.character = sanitizeCharacterId(msg.character);
            const snap = cloneRoom(this.currentRoom);
            this.broadcastP2pFromHost({ type: 'coop_room_updated', room: snap });
            this.handlers.onRoomUpdated?.(snap);
          }
          break;
        }
        case 'coop_post_choice': {
          if (this.currentRoom.phase !== 'postmatch') break;
          const pl = this.currentRoom.players.find((p) => p.id === acceptedId);
          if (!pl) break;
          pl.postChoice = msg.choice === 'rematch' ? 'rematch' : msg.choice === 'change' ? 'change' : null;
          if (this.currentRoom.players.every((p) => p.postChoice === 'rematch')) {
            this.launchP2pMatchAsHost();
          } else {
            const snap = cloneRoom(this.currentRoom);
            this.broadcastP2pFromHost({ type: 'coop_room_updated', room: snap });
            this.handlers.onRoomUpdated?.(snap);
          }
          break;
        }
        case 'coop_player_sync':
          if (this.currentRoom.phase === 'playing' && msg.state) {
            this.handlers.onPlayerSync?.(acceptedId, msg.state);
            this.broadcastP2pFromHost(
              { type: 'coop_player_sync', fromId: acceptedId, state: msg.state },
              acceptedId,
              true
            );
          }
          break;
        case 'coop_event':
          if (msg.event) {
            const ev = msg.event;
            if (ev.kind === 'coop_dmg') {
              this.handlers.onGameEvent?.(acceptedId, ev);
            } else {
              this.handlers.onGameEvent?.(acceptedId, ev);
              this.broadcastP2pFromHost(
                { type: 'coop_event', fromId: acceptedId, event: ev },
                acceptedId
              );
            }
          }
          break;
        case 'coop_leave':
          this.dropP2pGuest(acceptedId, conn);
          break;
      }
    });

    conn.on('close', () => {
      clearTimeout(handshakeTimer);
      if (acceptedId) this.dropP2pGuest(acceptedId, conn);
    });
    conn.on('error', () => {
      clearTimeout(handshakeTimer);
      if (acceptedId) this.dropP2pGuest(acceptedId, conn);
    });
  }

  private async createRoomP2p(
    opts: { name: string; character: CharacterId; bossId: EnemyId; password?: string },
    seq: number
  ): Promise<'ok' | 'failed' | 'aborted'> {
    if (typeof RTCPeerConnection === 'undefined') return 'failed';
    for (let attempt = 0; attempt < 4; attempt++) {
      if (seq !== this.opSeq) return 'aborted';
      const code = generateRoomCode();
      const res = await this.openHostPeer(code, seq);
      if ('error' in res) {
        if (res.error === 'taken') continue;
        return res.error;
      }
      if (seq !== this.opSeq) {
        try {
          res.peer.destroy();
        } catch {}
        return 'aborted';
      }

      const peer = res.peer;
      const myId = makeClientId();
      this.peer = peer;
      this.transport = 'p2p';
      this.myId = myId;
      this.p2pPassword = opts.password?.trim() || undefined;
      this.currentRoom = {
        code,
        hasPassword: Boolean(this.p2pPassword),
        bossId: sanitizeBossId(opts.bossId),
        phase: 'lobby',
        maxPlayers: COOP_MAX_PLAYERS,
        matchSeq: 0,
        players: [
          {
            id: myId,
            name: sanitizeDisplayName(opts.name, 'Боец'),
            character: sanitizeCharacterId(opts.character),
            isHost: true,
            postChoice: null,
          },
        ],
      };

      peer.on('disconnected', () => {
        if (this.peer !== peer || peer.destroyed) return;
        this.clearPeerReconnectTimer();
        this.peerReconnectTimer = setTimeout(() => {
          if (this.peer === peer && !peer.destroyed && peer.disconnected) {
            try {
              peer.reconnect();
            } catch {}
          }
        }, 1500);
      });

      peer.on('connection', (conn) => {
        if (this.peer !== peer) {
          try {
            conn.close();
          } catch {}
          return;
        }
        this.handleIncomingP2pGuest(conn);
      });

      this.startHostP2pHeartbeat();
      this.handlers.onRoomCreated?.(cloneRoom(this.currentRoom), myId);
      return 'ok';
    }
    return 'failed';
  }

  private joinRoomP2p(
    opts: { code: string; name: string; character: CharacterId; password?: string },
    seq: number
  ): Promise<P2pJoinResult> {
    if (typeof RTCPeerConnection === 'undefined') {
      return Promise.resolve({ ok: false, reason: 'signaling_failed' });
    }
    return new Promise((resolve) => {
      let settled = false;
      let signalingOpen = false;
      let peer: Peer | null = null;
      let conn: DataConnection | null = null;
      const openTimer = setTimeout(
        () => finish({ ok: false, reason: signalingOpen ? 'webrtc_timeout' : 'signaling_failed' }),
        10000
      );

      const finish = (result: P2pJoinResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(openTimer);
        if (!result.ok) {
          if (conn) {
            this.closedConns.add(conn);
            try {
              conn.close();
            } catch {}
          }
          if (peer && !peer.destroyed) {
            try {
              peer.destroy();
            } catch {}
          }
        }
        resolve(result);
      };

      try {
        peer = createPeerInstance();
        peer.on('error', (err) => {
          const errType = (err as { type?: string })?.type;
          if (!settled) {
            finish({ ok: false, reason: errType === 'peer-unavailable' ? 'not_found' : 'signaling_failed' });
          }
        });
        peer.on('open', () => {
          if (seq !== this.opSeq || !peer) {
            finish({ ok: false, reason: 'aborted' });
            return;
          }
          signalingOpen = true;
          conn = peer.connect(peerIdForCode(opts.code), { reliable: true, serialization: 'json' });
          conn.on('open', () => {
            if (settled || !conn) return;
            this.sendP2pRaw(conn, {
              type: 'coop_join_req',
              name: sanitizeDisplayName(opts.name, 'Боец'),
              character: sanitizeCharacterId(opts.character),
              password: opts.password?.trim() || undefined,
            });
          });
          conn.on('data', (raw) => {
            const msg = parseIncomingPayload(raw);
            if (!msg || typeof msg.type !== 'string') return;
            if (!settled) {
              if (msg.type === 'coop_joined' && msg.room && peer && conn) {
                if (seq !== this.opSeq) {
                  finish({ ok: false, reason: 'aborted' });
                  return;
                }
                this.peer = peer;
                this.p2pHostConn = conn;
                this.transport = 'p2p';
                this.myId = String(msg.myId || '');
                this.currentRoom = cloneRoom(msg.room);
                this.guestLastPongAt = Date.now();
                this.stopHeartbeat();
                this.heartbeatTimer = setInterval(() => {
                  if (this.p2pHostConn !== conn || !conn?.open) {
                    this.stopHeartbeat();
                    return;
                  }
                  if (Date.now() - this.guestLastPongAt > HEARTBEAT_TIMEOUT_MS) {
                    this.teardownTransport(false);
                    this.handlers.onRoomClosed?.('Соединение с хостом потеряно');
                    return;
                  }
                  this.sendP2pRaw(conn, { type: 'ping' });
                }, HEARTBEAT_INTERVAL_MS);
                finish({ ok: true });
                this.handlers.onRoomJoined?.(cloneRoom(this.currentRoom), this.myId);
                return;
              }
              if (msg.type === 'coop_error') {
                finish({
                  ok: false,
                  reason: 'rejected',
                  message: String(msg.message || 'Не удалось войти в лобби'),
                });
              }
              return;
            }

            if (this.p2pHostConn !== conn) return;
            this.guestLastPongAt = Date.now();

            switch (msg.type) {
              case 'ping':
                this.sendP2pRaw(conn, { type: 'pong' });
                break;
              case 'pong':
                break;
              case 'coop_room_updated':
                if (msg.room) {
                  this.currentRoom = cloneRoom(msg.room);
                  this.handlers.onRoomUpdated?.(cloneRoom(this.currentRoom));
                }
                break;
              case 'coop_match_started':
                if (msg.room) {
                  this.currentRoom = cloneRoom(msg.room);
                  this.handlers.onMatchStarted?.(cloneRoom(this.currentRoom));
                }
                break;
              case 'coop_lobby_returned':
                if (msg.room) {
                  this.currentRoom = cloneRoom(msg.room);
                  this.handlers.onLobbyReturned?.(cloneRoom(this.currentRoom));
                }
                break;
              case 'coop_player_left':
                if (msg.room) {
                  this.currentRoom = cloneRoom(msg.room);
                  this.handlers.onPlayerLeft?.({
                    playerId: String(msg.playerId || ''),
                    playerName: String(msg.playerName || 'Игрок'),
                    room: cloneRoom(this.currentRoom),
                  });
                }
                break;
              case 'coop_kicked':
                this.teardownTransport(false);
                this.handlers.onKicked?.(String(msg.message || 'Хост исключил вас из лобби'));
                break;
              case 'coop_room_closed':
                this.teardownTransport(false);
                this.handlers.onRoomClosed?.(String(msg.message || 'Хост покинул лобби'));
                break;
              case 'coop_player_sync':
                if (typeof msg.fromId === 'string' && msg.state) {
                  this.handlers.onPlayerSync?.(msg.fromId, msg.state);
                }
                break;
              case 'coop_boss_sync':
                if (msg.state) this.handlers.onBossSync?.(msg.state);
                break;
              case 'coop_event':
                if (msg.room) {
                  this.currentRoom = cloneRoom(msg.room);
                  this.handlers.onRoomUpdated?.(cloneRoom(this.currentRoom));
                }
                if (msg.event) {
                  this.handlers.onGameEvent?.(String(msg.fromId || ''), msg.event);
                }
                break;
            }
          });
          conn.on('close', () => {
            if (!settled) {
              finish({ ok: false, reason: 'webrtc_timeout' });
              return;
            }
            if (conn && !this.closedConns.has(conn) && this.p2pHostConn === conn) {
              this.teardownTransport(false);
              this.handlers.onRoomClosed?.('Хост покинул лобби');
            }
          });
          conn.on('error', () => {
            if (!settled) {
              finish({ ok: false, reason: 'webrtc_timeout' });
              return;
            }
            if (conn && !this.closedConns.has(conn) && this.p2pHostConn === conn) {
              this.teardownTransport(false);
              this.handlers.onRoomClosed?.('Соединение с хостом потеряно');
            }
          });
        });
      } catch {
        finish({ ok: false, reason: 'signaling_failed' });
      }
    });
  }

  public async createRoom(opts: {
    name: string;
    character: CharacterId;
    bossId: EnemyId;
    password?: string;
    userId?: string;
  }) {
    const seq = ++this.opSeq;
    this.teardownTransport(true);

    const payload = {
      name: sanitizeDisplayName(opts.name, 'Боец'),
      character: sanitizeCharacterId(opts.character),
      bossId: sanitizeBossId(opts.bossId),
      password: opts.password ? opts.password.trim() : undefined,
      userId: opts.userId ? String(opts.userId).slice(0, 64) : undefined,
    };

    // 1. Explicit WebSocket server URL if configured
    const explicitWs = resolveExplicitWsUrl();
    if (explicitWs) {
      const ok = await this.connectWs(explicitWs, 4000, seq);
      if (seq !== this.opSeq) return;
      if (ok) {
        this.sendWs({ type: 'coop_create', ...payload });
        return;
      }
    }

    // 2. Same-origin Express WebSocket (fast, reliable, supports host migration)
    if (canTrySameOriginWs()) {
      const ok = await this.connectWs(getSameOriginWsUrl(), 3500, seq);
      if (seq !== this.opSeq) return;
      if (ok) {
        this.sendWs({ type: 'coop_create', ...payload });
        return;
      }
    }

    // 3. PeerJS WebRTC P2P star topology fallback (GitHub Pages / Telegram Mini App)
    const p2pStatus = await this.createRoomP2p(payload, seq);
    if (p2pStatus === 'ok' || p2pStatus === 'aborted' || seq !== this.opSeq) return;

    this.handlers.onError?.('Не удалось создать онлайн-лобби. Проверьте интернет.');
  }

  private tryJoinOverWs(wsUrl: string, payload: any, seq: number): Promise<'joined' | 'not_found' | 'rejected' | 'unreachable'> {
    return new Promise((resolve) => {
      void this.connectWs(wsUrl, 3500, seq).then((ok) => {
        if (!ok || seq !== this.opSeq) {
          resolve('unreachable');
          return;
        }
        const timer = setTimeout(() => {
          if (this.pendingWsJoinResolver) {
            this.pendingWsJoinResolver = null;
            resolve('unreachable');
          }
        }, 4000);
        this.pendingWsJoinResolver = (res) => {
          clearTimeout(timer);
          resolve(res);
        };
        this.sendWs({ type: 'coop_join', ...payload });
      });
    });
  }

  public async joinRoom(opts: {
    code: string;
    name: string;
    character: CharacterId;
    password?: string;
    userId?: string;
  }) {
    const cleanCode = String(opts.code || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (!cleanCode) {
      this.handlers.onError?.('Введите код лобби');
      return;
    }
    if (!ROOM_CODE_RE.test(cleanCode)) {
      this.handlers.onError?.('Код лобби должен содержать 5 символов');
      return;
    }

    const seq = ++this.opSeq;
    this.teardownTransport(true);

    const payload = {
      code: cleanCode,
      name: sanitizeDisplayName(opts.name, 'Боец'),
      character: sanitizeCharacterId(opts.character),
      password: opts.password ? opts.password.trim() : undefined,
      userId: opts.userId ? String(opts.userId).slice(0, 64) : undefined,
    };

    const wsCandidate = resolveExplicitWsUrl() || (canTrySameOriginWs() ? getSameOriginWsUrl() : null);
    let sawNotFoundOnWs = false;
    if (wsCandidate) {
      const res = await this.tryJoinOverWs(wsCandidate, payload, seq);
      if (seq !== this.opSeq || res === 'joined' || res === 'rejected') return;
      if (res === 'not_found') sawNotFoundOnWs = true;
      this.teardownTransport(false);
    }

    // Fallback to PeerJS P2P join (covers static hosts / cross-host lobbies)
    const p2pRes = await this.joinRoomP2p(payload, seq);
    if (p2pRes.ok || seq !== this.opSeq || p2pRes.reason === 'aborted') return;
    if (p2pRes.reason === 'rejected') {
      this.handlers.onError?.(p2pRes.message);
      return;
    }
    if (p2pRes.reason === 'not_found' || sawNotFoundOnWs) {
      this.handlers.onError?.('Лобби с таким кодом не найдено');
    } else if (p2pRes.reason === 'webrtc_timeout') {
      this.handlers.onError?.('Не удалось подключиться к хосту (NAT/VPN).');
    } else {
      this.handlers.onError?.('Не удалось подключиться к серверу. Проверьте интернет.');
    }
  }

  public changeCharacter(character: CharacterId) {
    const safeChar = sanitizeCharacterId(character);
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_change_char', character: safeChar });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom) {
      if (this.isRoomHost()) {
        const me = this.currentRoom.players[0];
        if (me) {
          me.character = safeChar;
          const snap = cloneRoom(this.currentRoom);
          this.broadcastP2pFromHost({ type: 'coop_room_updated', room: snap });
          this.handlers.onRoomUpdated?.(snap);
        }
      } else {
        this.sendP2pRaw(this.p2pHostConn, { type: 'coop_change_char', character: safeChar });
      }
    }
  }

  public changeBoss(bossId: EnemyId) {
    const safeBoss = sanitizeBossId(bossId);
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_change_boss', bossId: safeBoss });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom && this.isRoomHost()) {
      this.currentRoom.bossId = safeBoss;
      const snap = cloneRoom(this.currentRoom);
      this.broadcastP2pFromHost({ type: 'coop_room_updated', room: snap });
      this.handlers.onRoomUpdated?.(snap);
    }
  }

  public kickPlayer(targetId: string) {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_kick', targetId });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom && this.isRoomHost()) {
      const entry = this.p2pGuests.get(targetId);
      if (entry) {
        this.closedConns.add(entry.conn);
        this.p2pGuests.delete(targetId);
        this.sendP2pRaw(entry.conn, { type: 'coop_kicked', message: 'Хост исключил вас из лобби' });
        setTimeout(() => {
          try {
            entry.conn.close();
          } catch {}
        }, 180);
      }
      this.currentRoom.players = this.currentRoom.players.filter((p) => p.id !== targetId);
      const snap = cloneRoom(this.currentRoom);
      this.broadcastP2pFromHost({ type: 'coop_room_updated', room: snap });
      this.handlers.onRoomUpdated?.(snap);
    }
  }

  public startMatch() {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_start' });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom && this.isRoomHost()) {
      this.launchP2pMatchAsHost();
    }
  }

  public returnToLobby() {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_return_lobby' });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom) {
      if (this.isRoomHost()) {
        this.currentRoom.phase = 'lobby';
        for (const p of this.currentRoom.players) p.postChoice = null;
        const snap = cloneRoom(this.currentRoom);
        this.broadcastP2pFromHost({ type: 'coop_lobby_returned', room: snap });
        this.handlers.onLobbyReturned?.(snap);
      } else {
        this.sendP2pRaw(this.p2pHostConn, { type: 'coop_post_choice', choice: 'change' });
      }
    }
  }

  public sendPostChoice(choice: CoopPostChoice) {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_post_choice', choice });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom) {
      if (this.isRoomHost()) {
        if (choice === 'rematch') {
          this.launchP2pMatchAsHost();
        } else if (choice === 'change') {
          this.returnToLobby();
        }
      } else {
        this.sendP2pRaw(this.p2pHostConn, { type: 'coop_post_choice', choice });
      }
    }
  }

  public sendPlayerSync(state: any) {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_player_sync', state });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom) {
      if (this.isRoomHost()) {
        this.broadcastP2pFromHost({ type: 'coop_player_sync', fromId: this.myId, state }, undefined, true);
      } else {
        this.sendP2pRaw(this.p2pHostConn, { type: 'coop_player_sync', state }, true);
      }
    }
  }

  public sendBossSync(state: any) {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_boss_sync', state });
      return;
    }
    if (this.transport === 'p2p' && this.isRoomHost()) {
      this.broadcastP2pFromHost({ type: 'coop_boss_sync', state }, undefined, true);
    }
  }

  public sendEvent(event: any) {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'coop_event', event });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom) {
      if (this.isRoomHost()) {
        if (event?.kind === 'coop_match_end') {
          this.currentRoom.phase = 'postmatch';
          for (const p of this.currentRoom.players) p.postChoice = null;
          const snap = cloneRoom(this.currentRoom);
          this.broadcastP2pFromHost({ type: 'coop_event', fromId: this.myId, event, room: snap });
          this.handlers.onRoomUpdated?.(snap);
          return;
        }
        if (event?.targetId && typeof event.targetId === 'string') {
          const entry = this.p2pGuests.get(event.targetId);
          if (entry) {
            this.sendP2pRaw(entry.conn, { type: 'coop_event', fromId: this.myId, event });
          }
          return;
        }
        this.broadcastP2pFromHost({ type: 'coop_event', fromId: this.myId, event });
      } else {
        this.sendP2pRaw(this.p2pHostConn, { type: 'coop_event', event });
      }
    }
  }

  public leaveRoom() {
    this.opSeq++;
    this.teardownTransport(true);
  }
}

export const coopClient = new CoopNetworkClient();
