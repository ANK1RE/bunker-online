import type { GameAction, RoomState } from "../types";

export const PEER_PREFIX = "bunker_v2";

const NTFY_BASE =
  (import.meta.env.VITE_NTFY_URL as string | undefined)?.replace(/\/+$/, "") ||
  "https://ntfy.sh";
const NTFY_WS_BASE = NTFY_BASE.replace(/^http/, "ws");

export function hostTopic(code: string): string {
  return `${PEER_PREFIX}_${code.toLowerCase()}_host`;
}

export function clientTopic(code: string, playerId: string): string {
  return `${PEER_PREFIX}_${code.toLowerCase()}_c_${playerId.toLowerCase()}`;
}

export type WireMessage =
  | {
      type: "hello";
      playerId: string;
      name: string;
      avatar: string;
      rejoin?: boolean;
    }
  | { type: "state"; state: RoomState }
  | { type: "action"; action: GameAction }
  | { type: "error"; message: string }
  | { type: "host-left" };

type SignalPayload =
  | {
      type: "hello";
      playerId: string;
      name: string;
      avatar: string;
      rejoin?: boolean;
      session: string;
    }
  | {
      type: "offer";
      from: string;
      session: string;
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: "answer";
      from: "host";
      to: string;
      session: string;
      sdp: RTCSessionDescriptionInit;
    }
  | { type: "bye"; from: string }
  | { type: "host-left" };

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
    { urls: "stun:global.stun.twilio.com:3478" },
    {
      urls: ["turn:openrelay.metered.ca:80", "turn:openrelay.metered.ca:443"],
      username: "openrelayproject",
      credential: "openrelayproject",
    },
    {
      urls: "turn:openrelay.metered.ca:443?transport=tcp",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
  ],
  iceCandidatePoolSize: 2,
};

function randomId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

async function publish(topic: string, payload: SignalPayload): Promise<void> {
  try {
    await fetch(`${NTFY_BASE}/${encodeURIComponent(topic)}`, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain",
        Cache: "no",
        Firebase: "no",
      },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Signaling is best-effort; the WebRTC retry loop handles failures.
  }
}

function waitForIce(pc: RTCPeerConnection, timeout = 9000): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      pc.removeEventListener("icegatheringstatechange", check);
      window.clearTimeout(timer);
      resolve();
    };
    const check = () => {
      if (pc.iceGatheringState === "complete") finish();
    };
    const timer = window.setTimeout(finish, timeout);
    pc.addEventListener("icegatheringstatechange", check);
  });
}

class NtfyBus {
  private ws: WebSocket | null = null;
  private destroyed = false;
  private retry = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private opened = false;

  constructor(
    private topic: string,
    private onPayload: (payload: SignalPayload) => void,
    private onOpen: () => void,
    private onFail: () => void,
  ) {
    this.connect();
    window.setTimeout(() => {
      if (!this.opened && !this.destroyed) this.onFail();
    }, 12000);
  }

  private connect() {
    if (this.destroyed) return;
    let ws: WebSocket;
    try {
      ws = new WebSocket(`${NTFY_WS_BASE}/${encodeURIComponent(this.topic)}/ws`);
    } catch {
      this.schedule();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      this.retry = 0;
      if (!this.opened) {
        this.opened = true;
        this.onOpen();
      }
    };

    ws.onmessage = (event) => {
      try {
        const outer = JSON.parse(String(event.data)) as { event?: string; message?: string };
        if (outer.event !== "message" || typeof outer.message !== "string") return;
        const payload = JSON.parse(outer.message) as SignalPayload;
        if (payload && typeof payload === "object" && "type" in payload) {
          this.onPayload(payload);
        }
      } catch {
        // ignore malformed relay messages
      }
    };

    ws.onclose = () => {
      if (!this.destroyed) this.schedule();
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch {
        // ignore
      }
    };
  }

  private schedule() {
    if (this.destroyed || this.timer) return;
    const delay = Math.min(1000 * 2 ** this.retry, 10000);
    this.retry += 1;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.connect();
    }, delay);
  }

  destroy() {
    this.destroyed = true;
    if (this.timer) clearTimeout(this.timer);
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
  }
}

export interface PeerConn {
  id: string;
  playerId?: string;
  pc: RTCPeerConnection | null;
  channel: RTCDataChannel | null;
  queue: WireMessage[];
  closed: boolean;
  createdAt: number;
  session?: string;
}

type HostCallbacks = {
  onReady: () => void;
  onError: (message: string) => void;
  onMessage: (message: WireMessage, conn: PeerConn) => void;
  onConnectionOpen?: (conn: PeerConn) => void;
  onConnectionClose: (conn: PeerConn) => void;
  onConnectionCount?: (count: number) => void;
};

export class HostPeer {
  private bus: NtfyBus;
  private connections = new Map<string, PeerConn>();
  private callbacks: HostCallbacks;
  private code: string;
  private destroyed = false;
  private ready = false;

  constructor(code: string, callbacks: HostCallbacks) {
    this.code = code.toUpperCase();
    this.callbacks = callbacks;
    this.bus = new NtfyBus(
      hostTopic(code),
      (payload) => this.handlePayload(payload),
      () => {
        if (this.destroyed) return;
        this.ready = true;
        this.callbacks.onReady();
      },
      () => {
        if (this.destroyed) return;
        this.callbacks.onError(
          "Не удалось подключиться к signaling-серверу ntfy.sh. Проверьте интернет и попробуйте снова.",
        );
      },
    );
  }

  private handlePayload(payload: SignalPayload) {
    if (this.destroyed) return;

    if (payload.type === "hello") {
      let conn = this.connections.get(payload.playerId);
      if (!conn || conn.closed) {
        conn = this.createConnection(payload.playerId);
      }
      conn.session = payload.session;
      this.callbacks.onMessage(
        {
          type: "hello",
          playerId: payload.playerId,
          name: payload.name,
          avatar: payload.avatar,
          rejoin: payload.rejoin,
        },
        conn,
      );
      return;
    }

    if (payload.type === "offer") {
      let conn = this.connections.get(payload.from);
      if (!conn || conn.closed) {
        conn = this.createConnection(payload.from);
      }
      void this.acceptOffer(conn, payload);
      return;
    }

    if (payload.type === "bye") {
      const conn = this.connections.get(payload.from);
      if (conn) this.closeConnection(conn);
    }
  }

  private createConnection(clientId: string): PeerConn {
    const conn: PeerConn = {
      id: clientId,
      pc: null,
      channel: null,
      queue: [],
      closed: false,
      createdAt: Date.now(),
    };
    this.connections.set(clientId, conn);
    this.callbacks.onConnectionCount?.(this.connections.size);
    return conn;
  }

  private async acceptOffer(
    conn: PeerConn,
    payload: Extract<SignalPayload, { type: "offer" }>,
  ) {
    if (conn.closed) return;
    this.teardownPc(conn);
    conn.session = payload.session;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    conn.pc = pc;

    pc.ondatachannel = (event) => this.attachChannel(conn, event.channel);

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        this.closeConnection(conn);
      }
    };

    try {
      await pc.setRemoteDescription(payload.sdp);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await waitForIce(pc);
      if (conn.closed || conn.pc !== pc) return;
      await publish(clientTopic(this.code, conn.id), {
        type: "answer",
        from: "host",
        to: conn.id,
        session: payload.session,
        sdp: {
          type: pc.localDescription?.type ?? "answer",
          sdp: pc.localDescription?.sdp ?? "",
        },
      });
    } catch {
      this.closeConnection(conn);
    }
  }

  private attachChannel(conn: PeerConn, channel: RTCDataChannel) {
    if (conn.closed) return;
    conn.channel = channel;

    channel.onopen = () => {
      if (conn.closed) return;
      this.callbacks.onConnectionOpen?.(conn);
      const queue = conn.queue.splice(0);
      for (const message of queue) this.send(conn, message);
      this.callbacks.onConnectionCount?.(this.connections.size);
    };

    channel.onmessage = (event) => {
      try {
        const message = JSON.parse(String(event.data)) as WireMessage;
        if (message && typeof message === "object" && "type" in message) {
          this.callbacks.onMessage(message, conn);
        }
      } catch {
        // ignore malformed channel messages
      }
    };

    channel.onclose = () => this.closeConnection(conn);
    channel.onerror = () => this.closeConnection(conn);
  }

  private teardownPc(conn: PeerConn) {
    if (conn.channel) {
      conn.channel.onopen = null;
      conn.channel.onmessage = null;
      conn.channel.onclose = null;
      conn.channel.onerror = null;
      try {
        conn.channel.close();
      } catch {
        // ignore
      }
      conn.channel = null;
    }
    if (conn.pc) {
      conn.pc.ondatachannel = null;
      conn.pc.onconnectionstatechange = null;
      try {
        conn.pc.close();
      } catch {
        // ignore
      }
      conn.pc = null;
    }
  }

  private closeConnection(conn: PeerConn) {
    if (conn.closed) return;
    conn.closed = true;
    this.teardownPc(conn);
    this.connections.delete(conn.id);
    if (!this.destroyed) this.callbacks.onConnectionClose(conn);
    this.callbacks.onConnectionCount?.(this.connections.size);
  }

  send(conn: PeerConn, message: WireMessage) {
    if (conn.closed) return;
    if (conn.channel?.readyState === "open") {
      try {
        conn.channel.send(JSON.stringify(message));
      } catch {
        // ignore transient channel errors
      }
    } else {
      conn.queue.push(message);
    }
  }

  broadcastStates(makeState: (playerId: string) => RoomState) {
    for (const conn of this.connections.values()) {
      if (conn.playerId && !conn.closed) {
        this.send(conn, { type: "state", state: makeState(conn.playerId) });
      }
    }
  }

  bind(conn: PeerConn, playerId: string) {
    conn.playerId = playerId;
  }

  connectionCount() {
    return this.connections.size;
  }

  isReady() {
    return this.ready;
  }

  destroy() {
    this.destroyed = true;
    for (const conn of this.connections.values()) {
      void publish(clientTopic(this.code, conn.id), { type: "host-left" });
      conn.closed = true;
      this.teardownPc(conn);
    }
    this.connections.clear();
    this.bus.destroy();
  }
}

type ClientCallbacks = {
  onOpen: () => void;
  onState: (state: RoomState) => void;
  onError: (message: string) => void;
  onHostLeft: () => void;
  onReconnecting: () => void;
};

export class ClientPeer {
  private bus: NtfyBus;
  private pc: RTCPeerConnection | null = null;
  private channel: RTCDataChannel | null = null;
  private callbacks: ClientCallbacks;
  private code: string;
  private hello: Extract<WireMessage, { type: "hello" }>;
  private destroyed = false;
  private connected = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;
  private busReady = false;
  private session = "";

  constructor(
    code: string,
    hello: Extract<WireMessage, { type: "hello" }>,
    callbacks: ClientCallbacks,
  ) {
    this.code = code.toUpperCase();
    this.hello = hello;
    this.callbacks = callbacks;
    this.bus = new NtfyBus(
      clientTopic(code, hello.playerId),
      (payload) => this.handleSignal(payload),
      () => {
        this.busReady = true;
        void this.startPeer();
      },
      () => {
        if (!this.destroyed) {
          this.callbacks.onError(
            "Не удалось подключиться к signaling-серверу ntfy.sh. Проверьте интернет и попробуйте снова.",
          );
        }
      },
    );
  }

  private handleSignal(payload: SignalPayload) {
    if (this.destroyed) return;

    if (payload.type === "host-left") {
      this.callbacks.onHostLeft();
      return;
    }

    if (payload.type !== "answer" || payload.from !== "host") return;
    if (payload.to !== this.hello.playerId || payload.session !== this.session) return;
    if (!this.pc || this.pc.signalingState === "stable") return;

    void this.pc
      .setRemoteDescription(payload.sdp)
      .catch(() => this.scheduleReconnect());
  }

  private async startPeer() {
    if (this.destroyed || !this.busReady) return;
    this.destroyPeer();

    this.session = randomId("s");
    const pc = new RTCPeerConnection(RTC_CONFIG);
    this.pc = pc;

    const channel = pc.createDataChannel("game", { ordered: true });
    this.attachChannel(channel);

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed") this.scheduleReconnect();
      if (pc.connectionState === "disconnected" && !this.connected) this.scheduleReconnect();
    };

    try {
      await publish(hostTopic(this.code), {
        type: "hello",
        playerId: this.hello.playerId,
        name: this.hello.name,
        avatar: this.hello.avatar,
        rejoin: this.hello.rejoin,
        session: this.session,
      });

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIce(pc);
      if (this.destroyed || this.pc !== pc) return;

      await publish(hostTopic(this.code), {
        type: "offer",
        from: this.hello.playerId,
        session: this.session,
        sdp: {
          type: pc.localDescription?.type ?? "offer",
          sdp: pc.localDescription?.sdp ?? "",
        },
      });
    } catch {
      this.scheduleReconnect();
      return;
    }

    if (this.connectTimer) clearTimeout(this.connectTimer);
    this.connectTimer = setTimeout(() => {
      if (!this.connected && !this.destroyed) {
        this.callbacks.onError(
          "Комната не найдена или соединение не установилось. Проверьте код и попробуйте снова.",
        );
        this.scheduleReconnect();
      }
    }, 18000);
  }

  private attachChannel(channel: RTCDataChannel) {
    this.channel = channel;

    channel.onopen = () => {
      if (this.destroyed) return;
      this.connected = true;
      this.attempts = 0;
      if (this.connectTimer) clearTimeout(this.connectTimer);
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
      this.callbacks.onOpen();
    };

    channel.onmessage = (event) => {
      try {
        const message = JSON.parse(String(event.data)) as WireMessage;
        if (!message || typeof message !== "object") return;
        if (message.type === "state") {
          this.callbacks.onState(message.state);
        } else if (message.type === "error") {
          this.callbacks.onError(message.message);
        } else if (message.type === "host-left") {
          this.callbacks.onHostLeft();
        }
      } catch {
        // ignore malformed channel messages
      }
    };

    channel.onclose = () => {
      if (!this.destroyed) this.scheduleReconnect();
    };
    channel.onerror = () => {
      if (!this.destroyed) this.scheduleReconnect();
    };
  }

  private destroyPeer() {
    if (this.connectTimer) clearTimeout(this.connectTimer);
    this.connectTimer = null;
    if (this.channel) {
      this.channel.onopen = null;
      this.channel.onmessage = null;
      this.channel.onclose = null;
      this.channel.onerror = null;
      try {
        this.channel.close();
      } catch {
        // ignore
      }
      this.channel = null;
    }
    if (this.pc) {
      this.pc.onconnectionstatechange = null;
      try {
        this.pc.close();
      } catch {
        // ignore
      }
      this.pc = null;
    }
    this.connected = false;
  }

  private scheduleReconnect() {
    if (this.destroyed || this.reconnectTimer) return;
    this.attempts += 1;
    if (this.attempts > 7) {
      this.callbacks.onHostLeft();
      return;
    }
    this.callbacks.onReconnecting();
    const delay = Math.min(1200 * this.attempts, 6000);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.startPeer();
    }, delay);
  }

  send(action: GameAction) {
    if (this.channel?.readyState === "open") {
      try {
        this.channel.send(JSON.stringify({ type: "action", action } satisfies WireMessage));
      } catch {
        // ignore
      }
    }
  }

  destroy() {
    this.destroyed = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.connectTimer) clearTimeout(this.connectTimer);
    void publish(hostTopic(this.code), { type: "bye", from: this.hello.playerId });
    this.destroyPeer();
    this.bus.destroy();
  }
}
