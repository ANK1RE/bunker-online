import {
  BUNKER_ATTRIBUTES,
  BUNKER_SPECIALS,
  HEALTH_SPECIALS,
  PERSONAL_CATEGORIES,
  PERSONAL_POOLS,
  PLAYER_COLORS,
  RARITY_META,
} from "../data/cards";
import type {
  BunkerCard,
  Category,
  ChatMessage,
  GameAction,
  GameSettings,
  Player,
  PlayerCard,
  Rarity,
  RoomState,
  VoteResult,
} from "../types";

export const MAX_PLAYERS = 16;
export const MIN_PLAYERS = 4;

export const DEFAULT_SETTINGS: GameSettings = {
  maxPlayers: 12,
  bunkerSlots: 0,
  revealTimer: 0,
  discussionTimer: 300,
  votingTimer: 90,
  categories: [...PERSONAL_CATEGORIES],
};

export const BOT_NAMES = [
  "Сталкер",
  "Вектор",
  "Пепел",
  "Сойка",
  "Компас",
  "Тень",
  "Ржавый",
  "Купол",
  "Штиль",
  "Искра",
  "Барс",
  "Ноль",
];

export function uid(prefix = "id"): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function roomCode(): string {
  let code = "";
  for (let index = 0; index < 6; index += 1) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return code;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function suggestedSlots(playerCount: number): number {
  return Math.max(1, Math.ceil(playerCount / 2) - 1);
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function weightedRarity(): Rarity {
  const roll = Math.random() * 100;
  if (roll < 60) return "common";
  if (roll < 85) return "uncommon";
  if (roll < 97) return "rare";
  return "legendary";
}

function makePersonalCard(category: Category, used: Set<string>): PlayerCard {
  let rarity = weightedRarity();
  let value = "";
  let attempts = 0;

  while (!value) {
    const pool = PERSONAL_POOLS[category][rarity];
    const candidates = pool.filter((item) => !used.has(`${category}:${item}`));
    if (candidates.length > 0) {
      value = pick(candidates);
    } else {
      attempts += 1;
      rarity = attempts > 8 ? "common" : weightedRarity();
    }
    if (attempts > 40) {
      value = pick(PERSONAL_POOLS[category].common);
    }
  }

  used.add(`${category}:${value}`);
  return {
    id: uid("card"),
    category,
    value,
    rarity,
    revealed: false,
    order: 0,
  };
}

function makeBunkerCards(): BunkerCard[] {
  const cards: BunkerCard[] = BUNKER_ATTRIBUTES.map((attr) => {
    const entry = pick(attr.values);
    return {
      id: uid("bunker"),
      category: attr.key,
      label: attr.label,
      value: entry.value,
      icon: attr.icon,
      tone: entry.tone,
    };
  });

  if (Math.random() < 0.32) {
    const special = pick(BUNKER_SPECIALS);
    cards.push({
      id: uid("bunker"),
      category: "special",
      label: "Особенность",
      value: special.value,
      icon: "sparkles",
      tone: special.tone,
    });
  }

  return cards;
}

export function createRoomState(params: {
  code: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  hostColor?: string;
  settings?: Partial<GameSettings>;
}): RoomState {
  const now = Date.now();
  const settings: GameSettings = {
    ...DEFAULT_SETTINGS,
    ...params.settings,
    categories: params.settings?.categories ?? DEFAULT_SETTINGS.categories,
  };

  const host: Player = {
    id: params.hostId,
    name: params.hostName,
    avatar: params.hostAvatar,
    color: params.hostColor ?? PLAYER_COLORS[0],
    seat: 0,
    isAlive: true,
    isHost: true,
    isBot: false,
    connected: true,
    cards: [],
    joinedAt: now,
  };

  return {
    version: 1,
    code: params.code,
    hostId: params.hostId,
    phase: "lobby",
    round: 1,
    revealRound: 1,
    turnOrder: [],
    turnIndex: 0,
    settings,
    players: [host],
    bunkerCards: makeBunkerCards(),
    chat: [
      {
        id: uid("msg"),
        playerId: "system",
        name: "Система",
        avatar: "radiation",
        text: "Бункер законсервирован. Добро пожаловать, выжившие.",
        at: now,
        system: true,
      },
    ],
    votes: {},
    votesCast: [],
    phaseEndsAt: null,
    tieCandidates: null,
    runoff: false,
    lastVoteResult: null,
    winnerIds: [],
    log: [{ at: now, text: "Комната создана" }],
    createdAt: now,
    updatedAt: now,
  };
}

export function addPlayer(
  state: RoomState,
  params: { id: string; name: string; avatar: string; color?: string; isBot?: boolean },
): RoomState {
  if (state.phase !== "lobby") {
    throw new Error("Игра уже началась. Попросите хоста создать новую комнату.");
  }
  if (state.players.length >= state.settings.maxPlayers) {
    throw new Error("В комнате нет свободных мест.");
  }
  if (state.players.some((player) => player.id === params.id)) {
    return state;
  }
  const usedColors = new Set(state.players.map((player) => player.color));
  const color =
    params.color ??
    PLAYER_COLORS.find((candidate) => !usedColors.has(candidate)) ??
    PLAYER_COLORS[state.players.length % PLAYER_COLORS.length];

  const player: Player = {
    id: params.id,
    name: params.name.slice(0, 16),
    avatar: params.avatar,
    color,
    seat: state.players.length,
    isAlive: true,
    isHost: false,
    isBot: Boolean(params.isBot),
    connected: true,
    cards: [],
    joinedAt: Date.now(),
  };

  return {
    ...state,
    players: [...state.players, player],
    chat: [
      ...state.chat,
      {
        id: uid("msg"),
        playerId: "system",
        name: "Система",
        avatar: "radiation",
        text: `${player.name} присоединился к комнате.`,
        at: Date.now(),
        system: true,
      },
    ],
    log: [...state.log, { at: Date.now(), text: `${player.name} в комнате` }],
    updatedAt: Date.now(),
  };
}

export function setConnected(state: RoomState, playerId: string, connected: boolean): RoomState {
  return {
    ...state,
    players: state.players.map((player) =>
      player.id === playerId ? { ...player, connected } : player,
    ),
    updatedAt: Date.now(),
  };
}

function dealCards(state: RoomState): Player[] {
  const used = new Set<string>();
  const categories = state.settings.categories.length
    ? state.settings.categories
    : PERSONAL_CATEGORIES;

  return state.players.map((player) => {
    const cards = categories.map((category, index) => {
      if (category === "health" && Math.random() < 0.08) {
        return {
          id: uid("card"),
          category,
          value: pick(HEALTH_SPECIALS),
          rarity: "legendary" as Rarity,
          revealed: false,
          order: index,
        } satisfies PlayerCard;
      }
      const card = makePersonalCard(category, used);
      return { ...card, order: index };
    });

    return {
      ...player,
      cards: shuffle(cards).map((card, index) => ({ ...card, order: index })),
      isAlive: true,
      eliminatedRound: undefined,
    };
  });
}

function systemMessage(state: RoomState, text: string): ChatMessage[] {
  return [
    ...state.chat,
    {
      id: uid("msg"),
      playerId: "system",
      name: "Система",
      avatar: "radiation",
      text,
      at: Date.now(),
      system: true,
    },
  ];
}

function withLog(state: RoomState, text: string): RoomState["log"] {
  return [...state.log.slice(-80), { at: Date.now(), text }];
}

function alivePlayers(state: RoomState): Player[] {
  return state.players.filter((player) => player.isAlive);
}

function beginReveal(state: RoomState): RoomState {
  const order = alivePlayers(state)
    .sort((a, b) => a.seat - b.seat)
    .map((player) => player.id);
  return {
    ...state,
    phase: "reveal",
    revealRound: 1,
    turnOrder: order,
    turnIndex: 0,
    phaseEndsAt: null,
    log: withLog(state, "Раздача завершена. Раунд раскрытия 1/5."),
    chat: systemMessage(state, "Карты раздан. По кругу раскрывайте по одной карте."),
    updatedAt: Date.now(),
  };
}

function startDiscussion(state: RoomState): RoomState {
  const seconds = state.settings.discussionTimer;
  return {
    ...state,
    phase: "discussion",
    phaseEndsAt: seconds > 0 ? Date.now() + seconds * 1000 : null,
    votes: {},
    votesCast: [],
    tieCandidates: null,
    runoff: false,
    log: withLog(state, `Раунд ${state.round}: обсуждение.`),
    chat: systemMessage(state, "Обсуждение началось. Убедите тех, что вы нужны бункеру."),
    updatedAt: Date.now(),
  };
}

function startVoting(state: RoomState, runoff = false, candidates: string[] | null = null): RoomState {
  const seconds = state.settings.votingTimer;
  return {
    ...state,
    phase: "voting",
    phaseEndsAt: seconds > 0 ? Date.now() + seconds * 1000 : null,
    votes: {},
    votesCast: [],
    tieCandidates: candidates,
    runoff,
    log: withLog(state, runoff ? "Повторное голосование." : "Тайное голосование."),
    chat: systemMessage(
      state,
      runoff
        ? "Ничья. Голосуйте только за одного из кандидатов."
        : "Голосование: выберите, кто покинет бункер.",
    ),
    updatedAt: Date.now(),
  };
}

function finishGame(state: RoomState): RoomState {
  const winners = alivePlayers(state).map((player) => player.id);
  return {
    ...state,
    phase: "end",
    phaseEndsAt: null,
    winnerIds: winners,
    players: state.players.map((player) => ({
      ...player,
      cards: player.cards.map((card) => ({ ...card, revealed: true })),
    })),
    log: withLog(state, "Игра завершена."),
    chat: systemMessage(state, "Двери бункера закрыты. Игра окончена."),
    updatedAt: Date.now(),
  };
}

function eliminate(state: RoomState, targetId: string, result: VoteResult): RoomState {
  const target = state.players.find((player) => player.id === targetId);
  if (!target) return state;

  const next: RoomState = {
    ...state,
    phase: "elimination",
    phaseEndsAt: Date.now() + 9000,
    lastVoteResult: result,
    players: state.players.map((player) =>
      player.id === targetId
        ? {
            ...player,
            isAlive: false,
            eliminatedRound: state.round,
            cards: player.cards.map((card) => ({ ...card, revealed: true })),
          }
        : player,
    ),
    log: withLog(state, `${target.name} изгнан из бункера.`),
    chat: systemMessage(state, `${target.name} покидает бункер. Все его карты раскрыты.`),
    updatedAt: Date.now(),
  };

  if (alivePlayers(next).length <= next.settings.bunkerSlots) {
    return finishGame(next);
  }
  return next;
}

function resolveVote(state: RoomState): RoomState {
  const tallyMap = new Map<string, number>();
  for (const targetId of Object.values(state.votes)) {
    tallyMap.set(targetId, (tallyMap.get(targetId) ?? 0) + 1);
  }

  const tally = [...tallyMap.entries()]
    .map(([playerId, votes]) => ({ playerId, votes }))
    .sort((a, b) => b.votes - a.votes);

  if (tally.length === 0) {
    return startDiscussion(state);
  }

  const max = tally[0].votes;
  const leaders = tally.filter((entry) => entry.votes === max).map((entry) => entry.playerId);

  if (leaders.length > 1 && !state.runoff) {
    return startVoting(state, true, leaders);
  }

  let eliminatedId = leaders[0];
  let randomTiebreak = false;
  if (leaders.length > 1) {
    eliminatedId = pick(leaders);
    randomTiebreak = true;
  }

  const result: VoteResult = {
    round: state.round,
    tally,
    eliminatedId,
    tie: leaders.length > 1,
    runoff: state.runoff,
    randomTiebreak,
  };

  return eliminate(state, eliminatedId, result);
}

function advanceTurn(state: RoomState): RoomState {
  const nextIndex = state.turnIndex + 1;
  if (nextIndex < state.turnOrder.length) {
    return { ...state, turnIndex: nextIndex, updatedAt: Date.now() };
  }

  const nextRound = state.revealRound + 1;
  if (nextRound > state.settings.categories.length) {
    return startDiscussion({ ...state, revealRound: state.settings.categories.length });
  }

  return {
    ...state,
    turnIndex: 0,
    revealRound: nextRound,
    log: withLog(state, `Раунд раскрытия ${nextRound}/${state.settings.categories.length}.`),
    updatedAt: Date.now(),
  };
}

export function currentPlayer(state: RoomState): Player | null {
  if (state.phase !== "reveal") return null;
  const id = state.turnOrder[state.turnIndex];
  return state.players.find((player) => player.id === id) ?? null;
}

export function applyAction(
  state: RoomState,
  action: GameAction,
  actorId: string,
): RoomState {
  const actor = state.players.find((player) => player.id === actorId);
  const isHost = actorId === state.hostId;

  switch (action.type) {
    case "updateSettings": {
      if (!isHost || state.phase !== "lobby") return state;
      const settings: GameSettings = {
        ...state.settings,
        ...action.settings,
      };
      settings.maxPlayers = clamp(settings.maxPlayers, MIN_PLAYERS, MAX_PLAYERS);
      settings.bunkerSlots = clamp(
        settings.bunkerSlots || suggestedSlots(state.players.length),
        1,
        Math.max(1, state.players.length - 1),
      );
      settings.discussionTimer = clamp(settings.discussionTimer, 0, 1800);
      settings.votingTimer = clamp(settings.votingTimer, 0, 600);
      return { ...state, settings, updatedAt: Date.now() };
    }

    case "addBot": {
      if (!isHost || state.phase !== "lobby") return state;
      if (state.players.length >= state.settings.maxPlayers) return state;
      const botNames = BOT_NAMES.filter(
        (name) => !state.players.some((player) => player.name === name),
      );
      const name = botNames.length ? pick(botNames) : `Бот-${state.players.length + 1}`;
      const botId = uid("bot");
      return addPlayer(state, {
        id: botId,
        name,
        avatar: pick(["bot", "satellite", "glasses", "hardhat", "bird", "rat", "squirrel", "dog"]),
        isBot: true,
      });
    }

    case "startGame": {
      if (!isHost || state.phase !== "lobby") return state;
      if (state.players.length < MIN_PLAYERS) {
        throw new Error(`Для старта нужно минимум ${MIN_PLAYERS} игрока.`);
      }
      const slots = state.settings.bunkerSlots || suggestedSlots(state.players.length);
      const players = dealCards(state);
      return {
        ...state,
        players,
        bunkerCards: makeBunkerCards(),
        phase: "dealing",
        round: 1,
        revealRound: 1,
        turnOrder: [],
        turnIndex: 0,
        settings: {
          ...state.settings,
          bunkerSlots: clamp(slots, 1, players.length - 1),
        },
        winnerIds: [],
        lastVoteResult: null,
        phaseEndsAt: Date.now() + 2200,
        log: withLog(state, "Карты раздан. Бункер закрывается."),
        chat: systemMessage(state, "Раздача. Каждому — 5 личных карт и общий бункер."),
        updatedAt: Date.now(),
      };
    }

    case "beginReveal": {
      if (!isHost || state.phase !== "dealing") return state;
      return beginReveal(state);
    }

    case "reveal": {
      if (state.phase !== "reveal") return state;
      const current = currentPlayer(state);
      if (!current || current.id !== actorId) return state;
      const card = current.cards.find((item) => item.id === action.cardId);
      if (!card || card.revealed) return state;
      const next: RoomState = {
        ...state,
        players: state.players.map((player) =>
          player.id === actorId
            ? {
                ...player,
                cards: player.cards.map((item) =>
                  item.id === action.cardId ? { ...item, revealed: true } : item,
                ),
              }
            : player,
        ),
        log: withLog(state, `${current.name} раскрывает: ${card.value}.`),
        updatedAt: Date.now(),
      };
      return advanceTurn(next);
    }

    case "skipReveal": {
      if (state.phase !== "reveal") return state;
      const current = currentPlayer(state);
      if (!current || current.id !== actorId) return state;
      return advanceTurn({
        ...state,
        log: withLog(state, `${current.name} пропускает раскрытие.`),
      });
    }

    case "startDiscussion": {
      if (!isHost || !["reveal", "elimination"].includes(state.phase)) return state;
      if (state.phase === "elimination" && alivePlayers(state).length <= state.settings.bunkerSlots) {
        return finishGame(state);
      }
      return startDiscussion({ ...state, round: state.round + (state.phase === "elimination" ? 1 : 0) });
    }

    case "startVoting": {
      if (!isHost || !["discussion", "elimination"].includes(state.phase)) return state;
      if (state.phase === "elimination" && alivePlayers(state).length <= state.settings.bunkerSlots) {
        return finishGame(state);
      }
      return startVoting({
        ...state,
        round: state.round + (state.phase === "elimination" ? 1 : 0),
      });
    }

    case "castVote": {
      if (state.phase !== "voting" || !actor?.isAlive) return state;
      const target = state.players.find((player) => player.id === action.targetId);
      if (!target || !target.isAlive) return state;
      if (state.tieCandidates && !state.tieCandidates.includes(target.id)) return state;
      if (target.id === actorId) return state;

      const votes = { ...state.votes, [actorId]: target.id };
      const votesCast = [...new Set([...state.votesCast, actorId])];
      const next: RoomState = {
        ...state,
        votes,
        votesCast,
        updatedAt: Date.now(),
      };

      const aliveIds = alivePlayers(state).map((player) => player.id);
      if (aliveIds.every((id) => votesCast.includes(id))) {
        return resolveVote(next);
      }
      return next;
    }

    case "finishVoting": {
      if (!isHost || state.phase !== "voting") return state;
      return resolveVote(state);
    }

    case "finishElimination": {
      if (!isHost || state.phase !== "elimination") return state;
      if (alivePlayers(state).length <= state.settings.bunkerSlots) {
        return finishGame(state);
      }
      return startDiscussion({ ...state, round: state.round + 1 });
    }

    case "chat": {
      if (!actor) return state;
      const text = action.text.trim().slice(0, 400);
      if (!text) return state;
      return {
        ...state,
        chat: [
          ...state.chat.slice(-199),
          {
            id: uid("msg"),
            playerId: actor.id,
            name: actor.name,
            avatar: actor.avatar,
            text,
            at: Date.now(),
          },
        ],
        updatedAt: Date.now(),
      };
    }

    case "kick": {
      if (!isHost || action.playerId === state.hostId) return state;
      const target = state.players.find((player) => player.id === action.playerId);
      if (!target) return state;
      return {
        ...state,
        players: state.players.filter((player) => player.id !== action.playerId),
        log: withLog(state, `${target.name} исключён хостом.`),
        chat: systemMessage(state, `${target.name} исключён из комнаты.`),
        updatedAt: Date.now(),
      };
    }

    case "restart": {
      if (!isHost || state.phase !== "end") return state;
      return {
        ...state,
        phase: "lobby",
        round: 1,
        revealRound: 1,
        turnOrder: [],
        turnIndex: 0,
        votes: {},
        votesCast: [],
        phaseEndsAt: null,
        tieCandidates: null,
        runoff: false,
        lastVoteResult: null,
        winnerIds: [],
        players: state.players
          .filter((player) => player.isBot || player.connected)
          .map((player) => ({
            ...player,
            isAlive: true,
            eliminatedRound: undefined,
            cards: [],
          })),
        bunkerCards: makeBunkerCards(),
        log: withLog(state, "Новая партия."),
        chat: systemMessage(state, "Комната возвращена в лобби."),
        updatedAt: Date.now(),
      };
    }

    case "tick": {
      if (!isHost) return state;
      const now = Date.now();
      if (state.phase === "dealing" && state.phaseEndsAt && now >= state.phaseEndsAt) {
        return beginReveal(state);
      }
      if (state.phase === "elimination" && state.phaseEndsAt && now >= state.phaseEndsAt) {
        if (alivePlayers(state).length <= state.settings.bunkerSlots) {
          return finishGame(state);
        }
        return startDiscussion({ ...state, round: state.round + 1 });
      }
      if (state.phase === "discussion" && state.phaseEndsAt && now >= state.phaseEndsAt) {
        return startVoting(state);
      }
      if (state.phase === "voting" && state.phaseEndsAt && now >= state.phaseEndsAt) {
        return resolveVote(state);
      }
      return state;
    }

    default:
      return state;
  }
}

export function stateForPlayer(state: RoomState, viewerId: string): RoomState {
  return {
    ...state,
    votes: {},
    players: state.players.map((player) => ({
      ...player,
      cards: player.cards.map((card) => {
        if (player.id === viewerId || card.revealed) return card;
        return {
          ...card,
          value: "Скрыто",
          description: undefined,
          hidden: true,
        };
      }),
    })),
  };
}

export function voteCount(state: RoomState): number {
  return state.votesCast.length;
}

export function aliveCount(state: RoomState): number {
  return alivePlayers(state).length;
}

export function canStart(state: RoomState): boolean {
  return state.phase === "lobby" && state.players.length >= MIN_PLAYERS;
}
