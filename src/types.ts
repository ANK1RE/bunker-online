export type Rarity = "common" | "uncommon" | "rare" | "legendary";

export type Category = "profession" | "health" | "hobby" | "baggage" | "fact";

export type Phase =
  | "lobby"
  | "dealing"
  | "reveal"
  | "discussion"
  | "voting"
  | "elimination"
  | "end";

export interface CardDef {
  id: string;
  category: Category;
  value: string;
  rarity: Rarity;
  description?: string;
}

export interface PlayerCard extends CardDef {
  revealed: boolean;
  order: number;
  hidden?: boolean;
}

export interface BunkerCard {
  id: string;
  category: string;
  label: string;
  value: string;
  icon: string;
  tone?: "good" | "bad" | "neutral";
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: string;
  seat: number;
  isAlive: boolean;
  isHost: boolean;
  isBot: boolean;
  connected: boolean;
  cards: PlayerCard[];
  joinedAt: number;
  eliminatedRound?: number;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  name: string;
  avatar: string;
  text: string;
  at: number;
  system?: boolean;
}

export interface VoteResult {
  round: number;
  tally: Array<{ playerId: string; votes: number }>;
  eliminatedId?: string;
  tie: boolean;
  runoff: boolean;
  randomTiebreak?: boolean;
}

export interface GameSettings {
  maxPlayers: number;
  bunkerSlots: number;
  revealTimer: number;
  discussionTimer: number;
  votingTimer: number;
  categories: Category[];
}

export interface RoomState {
  version: number;
  code: string;
  hostId: string;
  phase: Phase;
  round: number;
  revealRound: number;
  turnOrder: string[];
  turnIndex: number;
  settings: GameSettings;
  players: Player[];
  bunkerCards: BunkerCard[];
  chat: ChatMessage[];
  votes: Record<string, string>;
  votesCast: string[];
  phaseEndsAt: number | null;
  tieCandidates: string[] | null;
  runoff: boolean;
  lastVoteResult: VoteResult | null;
  winnerIds: string[];
  log: Array<{ at: number; text: string }>;
  createdAt: number;
  updatedAt: number;
}

export type GameAction =
  | { type: "updateSettings"; settings: Partial<GameSettings> }
  | { type: "startGame" }
  | { type: "beginReveal" }
  | { type: "reveal"; cardId: string }
  | { type: "skipReveal" }
  | { type: "startDiscussion" }
  | { type: "startVoting" }
  | { type: "castVote"; targetId: string }
  | { type: "finishVoting" }
  | { type: "finishElimination" }
  | { type: "chat"; text: string }
  | { type: "kick"; playerId: string }
  | { type: "restart" }
  | { type: "addBot" }
  | { type: "tick" };
