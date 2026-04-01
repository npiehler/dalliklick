export interface User {
  id: number;
  username: string;
  email: string;
  role: 'player' | 'admin';
}

export interface ImageRecord {
  id: number;
  filename: string;
  original_name: string;
  width: number;
  height: number;
  size_bytes: number;
  created_at: string;
}

export type GridSize = 'coarse' | 'medium' | 'fine';
export type RevealMode = 'auto' | 'manual';
export type GameMode = 'unlimited' | 'per_image' | 'total';

export interface SequenceImage {
  sequence_image_id: number;
  position: number;
  image_id: number;
  filename: string;
  original_name: string;
  width: number;
  height: number;
}

export interface Sequence {
  id: number;
  user_id: number;
  title: string;
  is_public: boolean;
  grid_size: GridSize;
  reveal_mode: RevealMode;
  auto_speed_ms: number;
  game_mode: GameMode;
  countdown_s: number;
  owner_username: string;
  images: SequenceImage[];
  created_at: string;
  updated_at: string;
}

export interface SequenceSummary {
  id: number;
  title: string;
  is_public: boolean;
  grid_size: GridSize;
  reveal_mode: RevealMode;
  game_mode: GameMode;
  image_count: number;
  owner_username: string;
  created_at: string;
}

export interface UserSummary {
  id: number;
  username: string;
  email: string;
  role: 'player' | 'admin';
  created_at: string;
  image_count: number;
  sequence_count: number;
}
