export type GameState = 'menu' | 'vehicleSelect' | 'levelSelect' | 'playing' | 'paused' | 'gameOver' | 'victory';

export type CameraView = 'chase' | 'hood' | 'top' | 'side';

export interface Vehicle {
  id: string;
  name: string;
  description: string;
  maxSpeed: number;
  acceleration: number;
  handling: number;
  driftFactor: number;
  color: string;
  secondaryColor: string;
  unlocked: boolean;
  unlockCondition?: string;
}

export interface Level {
  id: string;
  name: string;
  description: string;
  trackLength: number;
  difficulty: 'easy' | 'medium' | 'hard';
  unlocked: boolean;
  bestTime?: number;
  targetTime: number;
  unlockCondition?: string;
}

export interface PlayerData {
  unlockedVehicles: string[];
  unlockedLevels: string[];
  levelBestTimes: Record<string, number>;
  totalCoins: number;
}

export interface GameConfig {
  soundEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  cameraView: CameraView;
  controls: {
    accelerate: string;
    brake: string;
    left: string;
    right: string;
    drift: string;
    boost: string;
    pause: string;
    changeView: string;
  };
}

export interface GameStats {
  currentSpeed: number;
  lapTime: number;
  totalTime: number;
  currentLap: number;
  totalLaps: number;
  position: number;
  boostPercentage: number;
  isDrifting: boolean;
  isBoosting: boolean;
}

export interface RankingEntry {
  rank: number;
  name: string;
  time: number;
  levelId: string;
  vehicleId: string;
}
