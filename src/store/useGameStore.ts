import { create } from "zustand";
import type { GameAction, RoomState } from "../types";
import {
  addPlayer,
  applyAction,
  currentPlayer,
  createRoomState,
  MIN_PLAYERS,
  roomCode,
  setConnected,
  stateForPlayer,
  uid,
} from "../lib/game";
import { ClientPeer, HostPeer, type WireMessage } from "../lib/net";

export type NetStatus =
  | "idle"
  | "creating"
  | "joining"
  | "connected"
  | "reconnecting"
  | "offline"
  | "error";

interface GameStore {
  room: RoomState | null;
  myId: string | null;
  isHost: boolean;
  status: NetStatus;
  error: string | null;
  solo: boolean;
  createRoom: (name: string, avatar: string, solo?: boolean) => void;
  joinRoom: (code: string, name: string, avatar: string) => void;
  leave: () => void;
  dispatch: (action: GameAction) => void;
  sendChat: (text: string) => void;
  addBots: (count: number) => void;
  clearError: () => void;
}

let hostPeer: HostPeer | null = null;
let clientPeer: ClientPeer | null = null;
let hostState: RoomState | null = null;
let myPlayerId: string | null = null;
let amHost = false;
let session = 0;
let tickTimer: ReturnType<typeof setInterval> | null = null;
let botTimer: ReturnType<typeof setInterval> | null = null;

const PLAYER_KEY = (code: string) => `bunker:player:${code.toUpperCase()}`;

function stopTimers() {
  if (tickTimer) clearInterval(tickTimer);
  if (botTimer) clearInterval(botTimer);
  tickTimer = null;
  botTimer = null;
}

function resetNet() {
  stopTimers();
  hostPeer?.destroy();
  clientPeer?.destroy();
  hostPeer = null;
  clientPeer = null;
  hostState = null;
  myPlayerId = null;
  amHost = false;
}

function broadcastHost() {
  if (!hostPeer || !hostState) return;
  const snapshot = hostState;
  hostPeer.broadcastStates((playerId) => stateForPlayer(snapshot, playerId));
}

function applyHostAs(action: GameAction, actorId: string) {
  if (!hostState) return;
  let next: RoomState;
  try {
    next = applyAction(hostState, action, actorId);
  } catch (error) {
    return;
  }
  if (next === hostState) return;
  hostState = next;
  const viewerId = myPlayerId ?? next.hostId;
  useGameStore.setState({ room: stateForPlayer(next, viewerId) });
  broadcastHost();
}

function handleHostMessage(message: WireMessage, conn: Parameters<HostPeer["bind"]>[0]) {
  if (!hostState) return;

  if (message.type === "hello") {
    const existing = hostState.players.find((player) => player.id === message.playerId);
    if (existing) {
      hostPeer?.bind(conn, existing.id);
      if (!existing.connected) {
        hostState = setConnected(hostState, existing.id, true);
        broadcastHost();
        useGameStore.setState({ room: stateForPlayer(hostState, myPlayerId ?? hostState.hostId) });
      }
      hostPeer?.send(conn, {
        type: "state",
        state: stateForPlayer(hostState, existing.id),
      });
      return;
    }

    if (hostState.phase !== "lobby") {
      hostPeer?.send(conn, {
        type: "error",
        message: "Игра уже началась. Дождитесь новой партии или попросите хоста создать комнату.",
      });
      return;
    }

    try {
      const next = addPlayer(hostState, {
        id: message.playerId,
        name: message.name,
        avatar: message.avatar,
      });
      hostState = next;
      hostPeer?.bind(conn, message.playerId);
      broadcastHost();
      useGameStore.setState({ room: stateForPlayer(next, myPlayerId ?? next.hostId) });
      hostPeer?.send(conn, {
        type: "state",
        state: stateForPlayer(next, message.playerId),
      });
    } catch (error) {
      hostPeer?.send(conn, {
        type: "error",
        message: error instanceof Error ? error.message : "Не удалось войти в комнату",
      });
    }
    return;
  }

  if (message.type === "action") {
    const playerId = (conn as typeof conn & { playerId?: string }).playerId;
    if (!playerId) return;
    applyHostAs(message.action, playerId);
  }
}

function handleHostClose(conn: Parameters<HostPeer["bind"]>[0]) {
  if (!hostState) return;
  const playerId = (conn as typeof conn & { playerId?: string }).playerId;
  if (!playerId) return;

  if (hostState.phase === "lobby") {
    const leaving = hostState.players.find((player) => player.id === playerId);
    if (!leaving) return;
    hostState = {
      ...hostState,
      players: hostState.players.filter((player) => player.id !== playerId),
      log: [...hostState.log, { at: Date.now(), text: `${leaving.name} отключился` }],
      updatedAt: Date.now(),
    };
  } else {
    hostState = setConnected(hostState, playerId, false);
  }
  broadcastHost();
  useGameStore.setState({ room: stateForPlayer(hostState, myPlayerId ?? hostState.hostId) });
}

function startHostTimers() {
  stopTimers();
  tickTimer = setInterval(() => {
    if (!amHost || !hostState || !myPlayerId) return;
    applyHostAs({ type: "tick" }, myPlayerId);
  }, 700);

  botTimer = setInterval(() => {
    if (!amHost || !hostState) return;
    botStep();
  }, 1400);
}

function botStep() {
  if (!hostState) return;
  const state = hostState;

  if (state.phase === "reveal") {
    const current = currentPlayer(state);
    if (current?.isBot) {
      const card = current.cards.find((item) => !item.revealed);
      if (card) applyHostAs({ type: "reveal", cardId: card.id }, current.id);
      else applyHostAs({ type: "skipReveal" }, current.id);
    }
    return;
  }

  if (state.phase === "voting") {
    const alive = state.players.filter((player) => player.isAlive);
    const bot = alive.find(
      (player) => player.isBot && !state.votesCast.includes(player.id),
    );
    if (!bot) return;
    const candidates = alive.filter(
      (player) =>
        player.id !== bot.id &&
        (!state.tieCandidates || state.tieCandidates.includes(player.id)),
    );
    if (candidates.length === 0) return;
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    applyHostAs({ type: "castVote", targetId: target.id }, bot.id);
  }
}

export const useGameStore = create<GameStore>()((set, get) => ({
  room: null,
  myId: null,
  isHost: false,
  status: "idle",
  error: null,
  solo: false,

  createRoom: (name, avatar, solo = false) => {
    resetNet();
    session += 1;
    const currentSession = session;
    myPlayerId = uid("player");
    amHost = true;
    set({
      room: null,
      myId: myPlayerId,
      isHost: true,
      status: "creating",
      error: null,
      solo,
    });

    const setupSolo = (code: string) => {
      if (currentSession !== session) return;
      let state = createRoomState({
        code,
        hostId: myPlayerId!,
        hostName: name,
        hostAvatar: avatar,
      });
      const botCount = 5;
      for (let index = 0; index < botCount; index += 1) {
        const botNames = ["Сталкер", "Вектор", "Пепел", "Сойка", "Компас"];
        const botAvatars = ["bot", "satellite", "glasses", "hardhat", "bird"];
        state = addPlayer(state, {
          id: uid("bot"),
          name: botNames[index % botNames.length],
          avatar: botAvatars[index % botAvatars.length],
          isBot: true,
        });
      }
      hostState = state;
      set({
        room: stateForPlayer(state, myPlayerId!),
        status: "connected",
        error: null,
      });
      startHostTimers();
    };

    if (solo) {
      setupSolo(roomCode());
      return;
    }

    let attempts = 0;
    const attempt = () => {
      if (currentSession !== session) return;
      const code = roomCode();
      hostPeer = new HostPeer(code, {
        onReady: () => {
          if (currentSession !== session) return;
          const state = createRoomState({
            code,
            hostId: myPlayerId!,
            hostName: name,
            hostAvatar: avatar,
          });
          hostState = state;
          set({
            room: stateForPlayer(state, myPlayerId!),
            status: "connected",
            error: null,
          });
          startHostTimers();
        },
        onError: (message) => {
          if (currentSession !== session) return;
          if (message.includes("занят") && attempts < 3) {
            attempts += 1;
            hostPeer?.destroy();
            hostPeer = null;
            attempt();
            return;
          }
          set({ status: "error", error: message });
        },
        onMessage: handleHostMessage,
        onConnectionOpen: (conn) => {
          if (!hostState || !conn.playerId) return;
          hostPeer?.send(conn, {
            type: "state",
            state: stateForPlayer(hostState, conn.playerId),
          });
        },
        onConnectionClose: handleHostClose,
      });
    };
    attempt();
  },

  joinRoom: (code, name, avatar) => {
    resetNet();
    session += 1;
    const currentSession = session;
    const normalized = code.trim().toUpperCase();
    const saved = localStorage.getItem(PLAYER_KEY(normalized));
    myPlayerId = saved ?? uid("player");
    amHost = false;
    set({
      room: null,
      myId: myPlayerId,
      isHost: false,
      status: "joining",
      error: null,
      solo: false,
    });

    clientPeer = new ClientPeer(
      normalized,
      {
        type: "hello",
        playerId: myPlayerId,
        name,
        avatar,
        rejoin: Boolean(saved),
      },
      {
        onOpen: () => {
          if (currentSession !== session) return;
          set({ status: "connected" });
        },
        onState: (state) => {
          if (currentSession !== session) return;
          if (!state.players.some((player) => player.id === myPlayerId)) {
            set({
              status: "error",
              error: "Вас нет в этой комнате. Возможно, вас исключили или партия уже началась.",
            });
            return;
          }
          localStorage.setItem(PLAYER_KEY(normalized), myPlayerId!);
          set({ room: state, status: "connected", error: null });
        },
        onError: (message) => {
          if (currentSession !== session) return;
          set({ status: "error", error: message });
        },
        onHostLeft: () => {
          if (currentSession !== session) return;
          set({
            status: "offline",
            error: "Хост покинул комнату. Партия остановлена.",
          });
        },
        onReconnecting: () => {
          if (currentSession !== session) return;
          set({ status: "reconnecting" });
        },
      },
    );
  },

  leave: () => {
    const room = get().room;
    if (room && !amHost) {
      localStorage.removeItem(PLAYER_KEY(room.code));
    }
    session += 1;
    resetNet();
    set({
      room: null,
      myId: null,
      isHost: false,
      status: "idle",
      error: null,
      solo: false,
    });
  },

  dispatch: (action) => {
    if (amHost) {
      if (myPlayerId) applyHostAs(action, myPlayerId);
      return;
    }
    clientPeer?.send(action);
  },

  sendChat: (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    get().dispatch({ type: "chat", text: trimmed });
  },

  addBots: (count) => {
    if (!amHost) return;
    for (let index = 0; index < count; index += 1) {
      if (myPlayerId) applyHostAs({ type: "addBot" }, myPlayerId);
    }
  },

  clearError: () => set({ error: null }),
}));

export { MIN_PLAYERS };
