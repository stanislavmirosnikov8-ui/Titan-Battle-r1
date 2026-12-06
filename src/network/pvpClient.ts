import { Peer, type DataConnection } from 'peerjs';
import { CharacterId, PvpRoomSummary } from '../types/game';

export type PvpEventHandler = {
  onRoomCreated?: (room: PvpRoomSummary) => void;
  onRoomJoined?: (room: PvpRoomSummary, isHost: boolean) => void;
  onRoomUpdated?: (room: PvpRoomSummary) => void;
  onKicked?: (message: string) => void;
  onMatchStarted?: (room: PvpRoomSummary) => void;
  onOpponentSync?: (state: any) => void;
  onOpponentEvent?: (event: any) => void;
  onOpponentLeft?: (message: string) => void;
  onError?: (message: string) => void;
  onConnectionChange?: (connected: boolean) => void;
};

type TransportMode = 'none' | 'ws' | 'p2p';

type P2pJoinResult =
  | { ok: true }
  | { ok: false; reason: 'not_found' | 'signaling_failed' | 'webrtc_timeout' | 'aborted' }
  | { ok: false; reason: 'rejected'; message: string };

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_RE = /^[A-Z0-9]{5}$/;
const PEER_ID_PREFIX = 'titan-battle-r1-pvp-';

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

const HEARTBEAT_INTERVAL_MS = 3000;
const HEARTBEAT_TIMEOUT_MS = 14000;
const MAX_SYNC_BUFFERED_BYTES = 32768;

function sanitizeCharacterId(raw: unknown): CharacterId {
  if (typeof raw === 'string' && VALID_CHARACTER_IDS.has(raw as CharacterId)) {
    return raw as CharacterId;
  }
  return 'videotaper';
}

function sanitizeDisplayName(raw: unknown, fallback: string): string {
  const cleaned = typeof raw === 'string' ? raw.trim().slice(0, 20) : '';
  return cleaned || fallback;
}

function sanitizeUserId(raw: unknown): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim().slice(0, 64);
    if (trimmed) return trimmed;
  }
  return 'usr_' + Math.random().toString(36).substring(2, 10);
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

function cloneRoom(room: PvpRoomSummary): PvpRoomSummary {
  return {
    code: room.code,
    hasPassword: room.hasPassword,
    matchActive: room.matchActive,
    host: { ...room.host },
    guest: room.guest ? { ...room.guest } : undefined,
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

export class PvpNetworkClient {
  private transport: TransportMode = 'none';
  private ws: WebSocket | null = null;
  private peer: Peer | null = null;
  private p2pConn: DataConnection | null = null;
  private p2pPassword: string | undefined = undefined;
  private kickedConns = new WeakSet<DataConnection>();
  private peerReconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastPongAt = 0;

  private handlers: PvpEventHandler = {};
  private currentRoom: PvpRoomSummary | null = null;
  private isHost = false;
  private opSeq = 0;
  private unloadBound = false;

  constructor(handlers: PvpEventHandler = {}) {
    this.handlers = handlers;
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

  public setHandlers(handlers: PvpEventHandler) {
    this.handlers = { ...this.handlers, ...handlers };
  }

  public getRoom(): PvpRoomSummary | null {
    return this.currentRoom;
  }

  public isRoomHost(): boolean {
    return this.isHost;
  }

  public isConnected(): boolean {
    if (this.transport === 'ws') {
      return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
    }
    if (this.transport === 'p2p') {
      if (this.isHost) {
        return this.peer !== null && !this.peer.destroyed;
      }
      return this.p2pConn !== null && this.p2pConn.open;
    }
    return false;
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private startP2pHeartbeat(conn: DataConnection) {
    this.stopHeartbeat();
    this.lastPongAt = Date.now();
    this.heartbeatTimer = setInterval(() => {
      if (this.p2pConn !== conn || !conn.open) {
        this.stopHeartbeat();
        return;
      }
      if (Date.now() - this.lastPongAt > HEARTBEAT_TIMEOUT_MS) {
        this.stopHeartbeat();
        try {
          conn.close();
        } catch {}
        this.handleP2pConnectionDropped(conn);
        return;
      }
      this.sendP2pRaw(conn, { type: 'ping' });
    }, HEARTBEAT_INTERVAL_MS);
  }

  private clearPeerReconnectTimer() {
    if (this.peerReconnectTimer !== null) {
      clearTimeout(this.peerReconnectTimer);
      this.peerReconnectTimer = null;
    }
  }

  private teardownTransport(notifyPeer: boolean) {
    this.stopHeartbeat();
    this.clearPeerReconnectTimer();

    const prevWs = this.ws;
    this.ws = null;
    if (prevWs) {
      if (notifyPeer && prevWs.readyState === WebSocket.OPEN) {
        try {
          prevWs.send(JSON.stringify({ type: 'leave_room' }));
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

    const prevConn = this.p2pConn;
    const prevPeer = this.peer;
    const wasHost = this.isHost;
    this.p2pConn = null;
    this.peer = null;
    this.p2pPassword = undefined;

    if (prevConn) {
      this.kickedConns.add(prevConn);
      if (notifyPeer && prevConn.open) {
        this.sendP2pRaw(
          prevConn,
          wasHost
            ? { type: 'room_closed', message: 'Хост покинул комнату' }
            : { type: 'leave_room' }
        );
      }
    }

    if (prevConn || prevPeer) {
      const cleanup = () => {
        if (prevConn) {
          try {
            prevConn.close();
          } catch {}
        }
        if (prevPeer && !prevPeer.destroyed) {
          try {
            prevPeer.destroy();
          } catch {}
        }
      };
      if (notifyPeer && prevConn?.open) {
        setTimeout(cleanup, 120);
      } else {
        cleanup();
      }
    }

    this.transport = 'none';
    this.currentRoom = null;
    this.isHost = false;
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
          if (this.ws === ws) {
            this.ws = null;
          }
        }
        resolve(ok);
      };

      try {
        ws = new WebSocket(wsUrl);
        this.ws = ws;

        timer = setTimeout(() => {
          finish(false);
        }, timeoutMs);

        ws.onopen = () => {
          if (seq !== this.opSeq) {
            finish(false);
            return;
          }
          this.transport = 'ws';
          this.handlers.onConnectionChange?.(true);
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
            this.isHost = false;
            this.handlers.onConnectionChange?.(false);
            if (hadRoom) {
              this.handlers.onOpponentLeft?.('Соединение с сервером потеряно');
            }
          }
        };

        ws.onerror = () => {
          if (!settled) {
            finish(false);
          }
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

  public async connect(): Promise<boolean> {
    if (this.isConnected()) return true;
    const seq = ++this.opSeq;
    const explicitUrl = resolveExplicitWsUrl();
    if (explicitUrl) {
      return this.connectWs(explicitUrl, 4000, seq);
    }
    if (canTrySameOriginWs()) {
      return this.connectWs(getSameOriginWsUrl(), 3500, seq);
    }
    return false;
  }

  private handleWsMessage(data: string) {
    const msg = parseIncomingPayload(data);
    if (!msg) return;
    switch (msg.type) {
      case 'room_created':
        this.currentRoom = msg.room;
        this.isHost = true;
        this.handlers.onRoomCreated?.(msg.room);
        break;

      case 'room_joined':
        this.currentRoom = msg.room;
        this.isHost = false;
        this.handlers.onRoomJoined?.(msg.room, false);
        break;

      case 'room_updated':
        this.currentRoom = msg.room;
        this.handlers.onRoomUpdated?.(msg.room);
        break;

      case 'kicked':
        this.currentRoom = null;
        this.isHost = false;
        this.handlers.onKicked?.(msg.message || 'Вас исключили из комнаты');
        break;

      case 'match_started':
        this.currentRoom = msg.room;
        this.handlers.onMatchStarted?.(msg.room);
        break;

      case 'opponent_sync':
        this.handlers.onOpponentSync?.(msg.state);
        break;

      case 'opponent_event':
        if (this.currentRoom && (msg.event?.kind === 'defeated' || msg.event?.kind === 'forfeit')) {
          this.currentRoom.matchActive = false;
        }
        this.handlers.onOpponentEvent?.(msg.event);
        break;

      case 'opponent_left':
        if (msg.room) {
          this.currentRoom = msg.room;
        }
        this.handlers.onOpponentLeft?.(msg.message || 'Соперник вышел');
        break;

      case 'room_closed':
        this.currentRoom = null;
        this.isHost = false;
        this.handlers.onOpponentLeft?.(msg.message || 'Комната закрыта');
        break;

      case 'error':
        this.handlers.onError?.(msg.message || 'Ошибка сети');
        break;
    }
  }

  private sendWs(payload: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
      } catch {}
    }
  }

  private sendP2pRaw(conn: DataConnection | null, payload: any, dropIfCongested = false) {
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

  private openHostPeer(code: string, seq: number): Promise<{ peer: Peer } | { error: 'taken' | 'failed' | 'aborted' }> {
    return new Promise((resolve) => {
      if (seq !== this.opSeq) {
        resolve({ error: 'aborted' });
        return;
      }
      let settled = false;
      let peer: Peer | null = null;

      const timer = setTimeout(() => {
        finish({ error: 'failed' });
      }, 7000);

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

  private async createRoomP2p(
    opts: { name: string; character: CharacterId; password?: string; userId?: string },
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
      this.peer = peer;
      this.transport = 'p2p';
      this.isHost = true;
      const trimmedPassword = opts.password ? opts.password.trim() : '';
      this.p2pPassword = trimmedPassword || undefined;

      const room: PvpRoomSummary = {
        code,
        hasPassword: Boolean(this.p2pPassword),
        matchActive: false,
        host: {
          id: sanitizeUserId(opts.userId),
          name: sanitizeDisplayName(opts.name, 'Боец'),
          character: sanitizeCharacterId(opts.character),
          isHost: true,
        },
      };
      this.currentRoom = room;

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
        this.handleIncomingGuestConnection(conn);
      });

      peer.on('error', (err) => {
        if (this.peer !== peer) return;
        const errType = (err as { type?: string })?.type;
        if (errType === 'network' || errType === 'server-error' || errType === 'socket-error' || errType === 'socket-closed') {
          // Keep any active P2P DataChannel running and quietly retry broker reconnect while waiting in lobby
          if (!this.p2pConn && !peer.destroyed && peer.disconnected) {
            this.clearPeerReconnectTimer();
            this.peerReconnectTimer = setTimeout(() => {
              if (this.peer === peer && !peer.destroyed && peer.disconnected) {
                try {
                  peer.reconnect();
                } catch {}
              }
            }, 2500);
          }
        }
      });

      this.handlers.onConnectionChange?.(true);
      this.handlers.onRoomCreated?.(cloneRoom(room));
      return 'ok';
    }

    return 'failed';
  }

  private rejectGuestConnection(conn: DataConnection, message: string) {
    this.kickedConns.add(conn);
    this.sendP2pRaw(conn, { type: 'error', message });
    setTimeout(() => {
      try {
        conn.close();
      } catch {}
    }, 180);
  }

  private handleIncomingGuestConnection(conn: DataConnection) {
    let accepted = false;
    const handshakeTimer = setTimeout(() => {
      if (!accepted) {
        this.kickedConns.add(conn);
        try {
          conn.close();
        } catch {}
      }
    }, 10000);

    conn.on('data', (raw) => {
      const msg = parseIncomingPayload(raw);
      if (!msg || typeof msg.type !== 'string') return;

      if (!accepted) {
        if (msg.type !== 'join_request') return;
        clearTimeout(handshakeTimer);

        if (!this.currentRoom || !this.isHost) {
          this.rejectGuestConnection(conn, 'Комната закрыта');
          return;
        }
        if (this.currentRoom.guest && this.p2pConn) {
          this.rejectGuestConnection(conn, 'В комнате уже 2 игрока');
          return;
        }
        if (this.currentRoom.matchActive) {
          this.rejectGuestConnection(conn, 'Матч в этой комнате уже начался');
          return;
        }
        if (this.p2pPassword && this.p2pPassword !== String(msg.password || '').trim()) {
          this.rejectGuestConnection(conn, 'Неверный пароль от комнаты');
          return;
        }

        accepted = true;
        this.p2pConn = conn;
        this.currentRoom.guest = {
          id: sanitizeUserId(msg.userId),
          name: sanitizeDisplayName(msg.name, 'Боец 2'),
          character: sanitizeCharacterId(msg.character),
          isHost: false,
        };

        const snapshot = cloneRoom(this.currentRoom);
        this.startP2pHeartbeat(conn);
        this.sendP2pRaw(conn, { type: 'room_joined', room: snapshot });
        this.handlers.onRoomUpdated?.(snapshot);
        return;
      }

      if (this.p2pConn !== conn || !this.currentRoom) return;

      switch (msg.type) {
        case 'ping':
          this.lastPongAt = Date.now();
          this.sendP2pRaw(conn, { type: 'pong' });
          break;

        case 'pong':
          this.lastPongAt = Date.now();
          break;

        case 'change_character':
          if (this.currentRoom.guest) {
            this.currentRoom.guest.character = sanitizeCharacterId(msg.character);
            const snapshot = cloneRoom(this.currentRoom);
            this.sendP2pRaw(conn, { type: 'room_updated', room: snapshot });
            this.handlers.onRoomUpdated?.(snapshot);
          }
          break;

        case 'game_sync':
          this.lastPongAt = Date.now();
          this.handlers.onOpponentSync?.(msg.state);
          break;

        case 'game_event':
          this.lastPongAt = Date.now();
          if (msg.event?.kind === 'defeated' || msg.event?.kind === 'forfeit') {
            this.currentRoom.matchActive = false;
          }
          this.handlers.onOpponentEvent?.(msg.event);
          break;

        case 'leave_room':
          this.handleP2pConnectionDropped(conn, 'Соперник покинул комнату');
          try {
            conn.close();
          } catch {}
          break;
      }
    });

    conn.on('close', () => {
      clearTimeout(handshakeTimer);
      if (accepted) {
        this.handleP2pConnectionDropped(conn, 'Соперник покинул комнату');
      }
    });

    conn.on('error', () => {
      clearTimeout(handshakeTimer);
      if (accepted) {
        this.handleP2pConnectionDropped(conn, 'Соединение с соперником потеряно');
      }
    });
  }

  private handleP2pConnectionDropped(conn: DataConnection, message?: string) {
    if (this.kickedConns.has(conn)) return;
    if (this.p2pConn !== conn) return;

    this.kickedConns.add(conn);
    this.p2pConn = null;
    this.stopHeartbeat();

    if (this.isHost && this.currentRoom) {
      this.currentRoom.guest = undefined;
      this.currentRoom.matchActive = false;
      this.handlers.onOpponentLeft?.(message || 'Соперник покинул комнату');
    } else if (!this.isHost) {
      const peer = this.peer;
      this.peer = null;
      this.transport = 'none';
      this.currentRoom = null;
      this.isHost = false;
      this.handlers.onConnectionChange?.(false);
      if (peer && !peer.destroyed) {
        try {
          peer.destroy();
        } catch {}
      }
      this.handlers.onOpponentLeft?.(message || 'Хост покинул комнату');
    }
  }

  private joinRoomP2p(
    opts: { code: string; name: string; character: CharacterId; password?: string; userId?: string },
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
      let iceFailTimer: ReturnType<typeof setTimeout> | null = null;

      const openTimer = setTimeout(() => {
        finish({ ok: false, reason: signalingOpen ? 'webrtc_timeout' : 'signaling_failed' });
      }, 11000);

      const signalingTimer = setTimeout(() => {
        if (!signalingOpen) {
          finish({ ok: false, reason: 'signaling_failed' });
        }
      }, 6500);

      const finish = (result: P2pJoinResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(openTimer);
        clearTimeout(signalingTimer);
        if (iceFailTimer !== null) {
          clearTimeout(iceFailTimer);
          iceFailTimer = null;
        }
        if (!result.ok) {
          if (conn) {
            this.kickedConns.add(conn);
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
            if (errType === 'peer-unavailable') {
              finish({ ok: false, reason: 'not_found' });
            } else if (!signalingOpen) {
              finish({ ok: false, reason: 'signaling_failed' });
            } else if (errType === 'webrtc') {
              finish({ ok: false, reason: 'webrtc_timeout' });
            } else {
              finish({ ok: false, reason: 'signaling_failed' });
            }
          }
        });

        peer.on('open', () => {
          if (seq !== this.opSeq || !peer) {
            finish({ ok: false, reason: 'aborted' });
            return;
          }
          signalingOpen = true;
          clearTimeout(signalingTimer);

          conn = peer.connect(peerIdForCode(opts.code), {
            reliable: true,
            serialization: 'json',
          });

          const pc = (conn as { peerConnection?: RTCPeerConnection }).peerConnection;
          if (pc) {
            pc.addEventListener('iceconnectionstatechange', () => {
              if (settled) return;
              if (pc.iceConnectionState === 'failed') {
                if (iceFailTimer === null) {
                  iceFailTimer = setTimeout(() => {
                    if (!settled && pc.iceConnectionState === 'failed') {
                      finish({ ok: false, reason: 'webrtc_timeout' });
                    }
                  }, 1500);
                }
              } else if (
                pc.iceConnectionState === 'connected' ||
                pc.iceConnectionState === 'completed'
              ) {
                if (iceFailTimer !== null) {
                  clearTimeout(iceFailTimer);
                  iceFailTimer = null;
                }
              }
            });
          }

          conn.on('open', () => {
            if (settled || !conn) return;
            this.sendP2pRaw(conn, {
              type: 'join_request',
              name: sanitizeDisplayName(opts.name, 'Боец 2'),
              character: sanitizeCharacterId(opts.character),
              password: opts.password ? opts.password.trim() : undefined,
              userId: sanitizeUserId(opts.userId),
            });
          });

          conn.on('data', (raw) => {
            const msg = parseIncomingPayload(raw);
            if (!msg || typeof msg.type !== 'string') return;

            if (!settled) {
              if (msg.type === 'room_joined' && msg.room && peer && conn) {
                if (seq !== this.opSeq) {
                  finish({ ok: false, reason: 'aborted' });
                  return;
                }
                this.peer = peer;
                this.p2pConn = conn;
                this.transport = 'p2p';
                this.isHost = false;
                this.currentRoom = msg.room;
                this.startP2pHeartbeat(conn);
                finish({ ok: true });
                this.handlers.onConnectionChange?.(true);
                this.handlers.onRoomJoined?.(cloneRoom(msg.room), false);
                return;
              }
              if (msg.type === 'error') {
                finish({
                  ok: false,
                  reason: 'rejected',
                  message: String(msg.message || 'Не удалось войти в комнату'),
                });
                return;
              }
              return;
            }

            if (this.p2pConn !== conn) return;

            switch (msg.type) {
              case 'ping':
                this.lastPongAt = Date.now();
                this.sendP2pRaw(conn, { type: 'pong' });
                break;

              case 'pong':
                this.lastPongAt = Date.now();
                break;

              case 'room_updated':
                if (msg.room) {
                  this.currentRoom = msg.room;
                  this.handlers.onRoomUpdated?.(cloneRoom(msg.room));
                }
                break;

              case 'kicked':
                if (conn) this.kickedConns.add(conn);
                this.teardownTransport(false);
                this.handlers.onConnectionChange?.(false);
                this.handlers.onKicked?.(msg.message || 'Вас исключили из комнаты');
                break;

              case 'match_started':
                if (msg.room) {
                  this.currentRoom = msg.room;
                  this.handlers.onMatchStarted?.(cloneRoom(msg.room));
                }
                break;

              case 'opponent_sync':
                this.lastPongAt = Date.now();
                this.handlers.onOpponentSync?.(msg.state);
                break;

              case 'opponent_event':
                this.lastPongAt = Date.now();
                if (this.currentRoom && (msg.event?.kind === 'defeated' || msg.event?.kind === 'forfeit')) {
                  this.currentRoom.matchActive = false;
                }
                this.handlers.onOpponentEvent?.(msg.event);
                break;

              case 'room_closed':
                if (conn) this.kickedConns.add(conn);
                this.teardownTransport(false);
                this.handlers.onConnectionChange?.(false);
                this.handlers.onOpponentLeft?.(msg.message || 'Хост покинул комнату');
                break;

              case 'error':
                this.handlers.onError?.(msg.message || 'Ошибка сети');
                break;
            }
          });

          conn.on('close', () => {
            if (!settled) {
              finish({ ok: false, reason: 'webrtc_timeout' });
              return;
            }
            if (conn) {
              this.handleP2pConnectionDropped(conn, 'Хост покинул комнату');
            }
          });

          conn.on('error', () => {
            if (!settled) {
              finish({ ok: false, reason: 'webrtc_timeout' });
              return;
            }
            if (conn) {
              this.handleP2pConnectionDropped(conn, 'Соединение с хостом потеряно');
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
    password?: string;
    userId?: string;
  }) {
    const seq = ++this.opSeq;
    this.teardownTransport(true);

    const payload = {
      name: sanitizeDisplayName(opts.name, 'Боец'),
      character: sanitizeCharacterId(opts.character),
      password: opts.password ? opts.password.trim() : undefined,
      userId: sanitizeUserId(opts.userId),
    };

    // 1. Explicit shared backend WebSocket if configured via VITE_WS_URL / VITE_API_BASE
    const explicitWs = resolveExplicitWsUrl();
    if (explicitWs) {
      const ok = await this.connectWs(explicitWs, 4000, seq);
      if (seq !== this.opSeq) return;
      if (ok) {
        this.sendWs({ type: 'create_room', ...payload });
        return;
      }
    }

    // 2. Universal WebRTC P2P room (works 24/7 across Telegram Mini App, GitHub Pages, browsers, and Preview)
    const p2pStatus = await this.createRoomP2p(payload, seq);
    if (p2pStatus === 'ok' || p2pStatus === 'aborted' || seq !== this.opSeq) return;

    // 3. Fallback to same-origin Node WebSocket when running on a backend host
    if (canTrySameOriginWs()) {
      const ok = await this.connectWs(getSameOriginWsUrl(), 3500, seq);
      if (seq !== this.opSeq) return;
      if (ok) {
        this.sendWs({ type: 'create_room', ...payload });
        return;
      }
    }

    this.handlers.onError?.('Не удалось подключиться к игровому серверу. Проверьте интернет или отключите VPN.');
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
      this.handlers.onError?.('Введите код комнаты');
      return;
    }
    if (!ROOM_CODE_RE.test(cleanCode)) {
      this.handlers.onError?.('Код комнаты должен содержать 5 символов (буквы и цифры)');
      return;
    }

    const seq = ++this.opSeq;
    this.teardownTransport(true);

    const payload = {
      code: cleanCode,
      name: sanitizeDisplayName(opts.name, 'Боец 2'),
      character: sanitizeCharacterId(opts.character),
      password: opts.password ? opts.password.trim() : undefined,
      userId: sanitizeUserId(opts.userId),
    };

    // 1. Explicit shared backend WebSocket if configured
    const explicitWs = resolveExplicitWsUrl();
    if (explicitWs) {
      const ok = await this.connectWs(explicitWs, 4000, seq);
      if (seq !== this.opSeq) return;
      if (ok) {
        this.sendWs({ type: 'join_room', ...payload });
        return;
      }
    }

    // 2. Universal WebRTC P2P join
    const p2pRes = await this.joinRoomP2p(payload, seq);
    if (p2pRes.ok || seq !== this.opSeq || p2pRes.reason === 'aborted') return;

    if (p2pRes.reason === 'rejected') {
      this.handlers.onError?.(p2pRes.message);
      return;
    }

    if (p2pRes.reason === 'webrtc_timeout') {
      this.handlers.onError?.(
        'Не удалось подключиться к хосту (ограничение сети/NAT). Попробуйте сменить Wi-Fi/мобильный интернет или отключить VPN.'
      );
      return;
    }

    // 3. Fallback to same-origin /ws (covers rooms hosted on local backend when PeerJS was blocked)
    if (canTrySameOriginWs()) {
      const ok = await this.connectWs(getSameOriginWsUrl(), 3500, seq);
      if (seq !== this.opSeq) return;
      if (ok) {
        this.sendWs({ type: 'join_room', ...payload });
        return;
      }
    }

    if (p2pRes.reason === 'not_found') {
      this.handlers.onError?.('Комната с таким кодом не найдена');
    } else {
      this.handlers.onError?.('Не удалось подключиться к игровому серверу. Проверьте интернет или отключите VPN.');
    }
  }

  public changeCharacter(character: CharacterId) {
    const safeChar = sanitizeCharacterId(character);
    if (this.transport === 'ws') {
      this.sendWs({ type: 'change_character', character: safeChar });
      return;
    }
    if (this.transport === 'p2p' && this.currentRoom) {
      if (this.isHost) {
        this.currentRoom.host.character = safeChar;
        const snapshot = cloneRoom(this.currentRoom);
        this.sendP2pRaw(this.p2pConn, { type: 'room_updated', room: snapshot });
        this.handlers.onRoomUpdated?.(snapshot);
      } else {
        this.sendP2pRaw(this.p2pConn, { type: 'change_character', character: safeChar });
      }
    }
  }

  public kickPlayer() {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'kick_player' });
      return;
    }
    if (this.transport === 'p2p' && this.isHost && this.currentRoom && this.currentRoom.guest) {
      const guestConn = this.p2pConn;
      this.p2pConn = null;
      this.stopHeartbeat();
      this.currentRoom.guest = undefined;
      this.currentRoom.matchActive = false;

      if (guestConn) {
        this.kickedConns.add(guestConn);
        this.sendP2pRaw(guestConn, {
          type: 'kicked',
          message: 'Хост исключил вас из комнаты',
        });
        setTimeout(() => {
          try {
            guestConn.close();
          } catch {}
        }, 180);
      }

      this.handlers.onRoomUpdated?.(cloneRoom(this.currentRoom));
    }
  }

  public startMatch() {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'start_match' });
      return;
    }
    if (this.transport === 'p2p' && this.isHost && this.currentRoom) {
      if (!this.currentRoom.guest || !this.p2pConn || !this.p2pConn.open) {
        this.handlers.onError?.('Для начала боя нужен 2-й игрок');
        return;
      }
      this.currentRoom.matchActive = true;
      const snapshot = cloneRoom(this.currentRoom);
      this.sendP2pRaw(this.p2pConn, { type: 'match_started', room: snapshot });
      this.handlers.onMatchStarted?.(snapshot);
    }
  }

  public sendGameSync(state: any) {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'game_sync', state });
      return;
    }
    if (this.transport === 'p2p') {
      this.sendP2pRaw(
        this.p2pConn,
        { type: this.isHost ? 'opponent_sync' : 'game_sync', state },
        true
      );
    }
  }

  public sendGameEvent(event: any) {
    if (this.currentRoom && (event?.kind === 'defeated' || event?.kind === 'forfeit')) {
      this.currentRoom.matchActive = false;
    }
    if (this.transport === 'ws') {
      this.sendWs({ type: 'game_event', event });
      return;
    }
    if (this.transport === 'p2p') {
      this.sendP2pRaw(this.p2pConn, {
        type: this.isHost ? 'opponent_event' : 'game_event',
        event,
      });
    }
  }

  public leaveRoom() {
    this.opSeq++;
    this.teardownTransport(true);
    this.handlers.onConnectionChange?.(false);
  }

  public disconnect() {
    this.leaveRoom();
  }
}

export const pvpClient = new PvpNetworkClient();
