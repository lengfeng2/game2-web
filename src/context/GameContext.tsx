import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { GameState, CameraView, Vehicle, Level, GameStats, RankingEntry, PlayerData, GameConfig } from '../types';
import { DEFAULT_PLAYER_DATA, DEFAULT_CONFIG, VEHICLES, LEVELS } from '../config/gameData';

interface GameContextState {
  gameState: GameState;
  currentVehicle: Vehicle | null;
  currentLevel: Level | null;
  playerData: PlayerData;
  config: GameConfig;
  stats: GameStats;
  rankings: RankingEntry[];
  selectedCameraView: CameraView;
}

type GameAction =
  | { type: 'SET_GAME_STATE'; payload: GameState }
  | { type: 'SET_VEHICLE'; payload: Vehicle | null }
  | { type: 'SET_LEVEL'; payload: Level | null }
  | { type: 'UPDATE_STATS'; payload: Partial<GameStats> }
  | { type: 'SET_CAMERA_VIEW'; payload: CameraView }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'UPDATE_CONFIG'; payload: Partial<GameConfig> }
  | { type: 'UPDATE_PLAYER_DATA'; payload: Partial<PlayerData> }
  | { type: 'ADD_RANKING'; payload: RankingEntry }
  | { type: 'RESET_STATS' }
  | { type: 'UNLOCK_VEHICLE'; payload: string }
  | { type: 'UNLOCK_LEVEL'; payload: string }
  | { type: 'UPDATE_BEST_TIME'; payload: { levelId: string; time: number } };

const initialStats: GameStats = {
  currentSpeed: 0,
  lapTime: 0,
  totalTime: 0,
  currentLap: 1,
  totalLaps: 3,
  position: 1,
  boostPercentage: 100,
  isDrifting: false,
  isBoosting: false,
};

const initialState: GameContextState = {
  gameState: 'menu',
  currentVehicle: null,
  currentLevel: null,
  playerData: DEFAULT_PLAYER_DATA,
  config: DEFAULT_CONFIG,
  stats: initialStats,
  rankings: [],
  selectedCameraView: 'chase',
};

function gameReducer(state: GameContextState, action: GameAction): GameContextState {
  switch (action.type) {
    case 'SET_GAME_STATE':
      return { ...state, gameState: action.payload };
    case 'SET_VEHICLE':
      return { ...state, currentVehicle: action.payload };
    case 'SET_LEVEL':
      return { ...state, currentLevel: action.payload };
    case 'UPDATE_STATS':
      return { ...state, stats: { ...state.stats, ...action.payload } };
    case 'SET_CAMERA_VIEW':
      return {
        ...state,
        selectedCameraView: action.payload,
        config: { ...state.config, cameraView: action.payload },
      };
    case 'TOGGLE_SOUND':
      return { ...state, config: { ...state.config, soundEnabled: !state.config.soundEnabled } };
    case 'UPDATE_CONFIG':
      return { ...state, config: { ...state.config, ...action.payload } };
    case 'UPDATE_PLAYER_DATA':
      return { ...state, playerData: { ...state.playerData, ...action.payload } };
    case 'ADD_RANKING':
      return {
        ...state,
        rankings: [...state.rankings, action.payload].sort((a, b) => a.time - b.time).slice(0, 10),
      };
    case 'RESET_STATS':
      return { ...state, stats: { ...initialStats, totalLaps: state.stats.totalLaps } };
    case 'UNLOCK_VEHICLE':
      if (!state.playerData.unlockedVehicles.includes(action.payload)) {
        return {
          ...state,
          playerData: {
            ...state.playerData,
            unlockedVehicles: [...state.playerData.unlockedVehicles, action.payload],
          },
        };
      }
      return state;
    case 'UNLOCK_LEVEL':
      if (!state.playerData.unlockedLevels.includes(action.payload)) {
        return {
          ...state,
          playerData: {
            ...state.playerData,
            unlockedLevels: [...state.playerData.unlockedLevels, action.payload],
          },
        };
      }
      return state;
    case 'UPDATE_BEST_TIME':
      const currentBest = state.playerData.levelBestTimes[action.payload.levelId];
      if (!currentBest || action.payload.time < currentBest) {
        return {
          ...state,
          playerData: {
            ...state.playerData,
            levelBestTimes: {
              ...state.playerData.levelBestTimes,
              [action.payload.levelId]: action.payload.time,
            },
          },
        };
      }
      return state;
    default:
      return state;
  }
}

const GameContext = createContext<
  | {
      state: GameContextState;
      dispatch: React.Dispatch<GameAction>;
      startGame: () => void;
      pauseGame: () => void;
      resumeGame: () => void;
      restartGame: () => void;
      exitToMenu: () => void;
    }
  | undefined
>(undefined);

interface GameProviderProps {
  children: React.ReactNode;
}

export function GameProvider({ children }: GameProviderProps) {
  const [state, dispatch] = useReducer(gameReducer, initialState);

  useEffect(() => {
    const savedData = localStorage.getItem('game2-web-player-data');
    const savedConfig = localStorage.getItem('game2-web-config');
    const savedRankings = localStorage.getItem('game2-web-rankings');

    if (savedData) {
      dispatch({ type: 'UPDATE_PLAYER_DATA', payload: JSON.parse(savedData) });
    }
    if (savedConfig) {
      dispatch({ type: 'UPDATE_CONFIG', payload: JSON.parse(savedConfig) });
    }
    if (savedRankings) {
      const rankings = JSON.parse(savedRankings);
      rankings.forEach((r: RankingEntry) => dispatch({ type: 'ADD_RANKING', payload: r }));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('game2-web-player-data', JSON.stringify(state.playerData));
    localStorage.setItem('game2-web-config', JSON.stringify(state.config));
    localStorage.setItem('game2-web-rankings', JSON.stringify(state.rankings));
  }, [state.playerData, state.config, state.rankings]);

  const startGame = () => {
    dispatch({ type: 'RESET_STATS' });
    dispatch({ type: 'SET_GAME_STATE', payload: 'playing' });
  };

  const pauseGame = () => {
    if (state.gameState === 'playing') {
      dispatch({ type: 'SET_GAME_STATE', payload: 'paused' });
    }
  };

  const resumeGame = () => {
    dispatch({ type: 'SET_GAME_STATE', payload: 'playing' });
  };

  const restartGame = () => {
    dispatch({ type: 'RESET_STATS' });
    dispatch({ type: 'SET_GAME_STATE', payload: 'playing' });
  };

  const exitToMenu = () => {
    dispatch({ type: 'SET_GAME_STATE', payload: 'menu' });
    dispatch({ type: 'RESET_STATS' });
  };

  return (
    <GameContext.Provider
      value={{
        state,
        dispatch,
        startGame,
        pauseGame,
        resumeGame,
        restartGame,
        exitToMenu,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
