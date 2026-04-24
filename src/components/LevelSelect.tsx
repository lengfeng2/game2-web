import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { LEVELS } from '../config/gameData';
import { Level } from '../types';
import './LevelSelect.css';

const LevelSelect: React.FC = () => {
  const { state, dispatch, startGame } = useGame();
  const [selectedLevel, setSelectedLevel] = useState<Level>(
    state.currentLevel || LEVELS.find(l => l.unlocked) || LEVELS[0]
  );

  const isLevelUnlocked = (level: Level) => {
    return state.playerData.unlockedLevels.includes(level.id) || level.unlocked;
  };

  const getBestTime = (levelId: string) => {
    return state.playerData.levelBestTimes[levelId];
  };

  const handleSelectLevel = (level: Level) => {
    if (isLevelUnlocked(level)) {
      setSelectedLevel(level);
    }
  };

  const handleStart = () => {
    if (isLevelUnlocked(selectedLevel)) {
      dispatch({ type: 'SET_LEVEL', payload: selectedLevel });
      startGame();
    }
  };

  const handleBack = () => {
    dispatch({ type: 'SET_GAME_STATE', payload: 'vehicleSelect' });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#44ff44';
      case 'medium': return '#ffaa00';
      case 'hard': return '#ff4444';
      default: return '#ffffff';
    }
  };

  return (
    <div className="level-select">
      <div className="background-overlay"></div>
      
      <div className="header">
        <h1 className="page-title">SELECT YOUR <span>TRACK</span></h1>
      </div>

      <div className="level-grid">
        {LEVELS.map((level, index) => {
          const unlocked = isLevelUnlocked(level);
          const isSelected = selectedLevel.id === level.id;
          const bestTime = getBestTime(level.id);

          return (
            <div
              key={level.id}
              className={`level-card ${isSelected ? 'selected' : ''} ${!unlocked ? 'locked' : ''}`}
              onClick={() => handleSelectLevel(level)}
            >
              {!unlocked && (
                <div className="lock-overlay">
                  <span className="lock-icon">🔒</span>
                  <span className="unlock-condition">{level.unlockCondition}</span>
                </div>
              )}
              
              <div className="level-header">
                <span className="level-number">#{index + 1}</span>
                <span 
                  className="level-difficulty"
                  style={{ color: getDifficultyColor(level.difficulty) }}
                >
                  {level.difficulty.toUpperCase()}
                </span>
              </div>

              <div className="level-preview">
                <div className="track-visual">
                  {[...Array(5)].map((_, i) => (
                    <div 
                      key={i} 
                      className="track-line"
                      style={{ 
                        transform: `rotate(${i * 15 - 30}deg)`,
                        opacity: 0.3 + i * 0.15
                      }}
                    ></div>
                  ))}
                </div>
              </div>

              <div className="level-info">
                <h3 className="level-name">{level.name}</h3>
                <p className="level-description">{level.description}</p>
              </div>

              <div className="level-stats">
                <div className="stat">
                  <span className="stat-label">Length</span>
                  <span className="stat-value">{level.trackLength}m</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Target</span>
                  <span className="stat-value target">{formatTime(level.targetTime)}</span>
                </div>
                {bestTime && (
                  <div className="stat">
                    <span className="stat-label">Best</span>
                    <span className="stat-value best">{formatTime(bestTime)}</span>
                  </div>
                )}
              </div>

              {isSelected && unlocked && (
                <div className="selection-indicator">
                  <span>✓ SELECTED</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedLevel && (
        <div className="selected-level-info">
          <div className="info-row">
            <span className="info-label">Selected:</span>
            <span className="info-value">{selectedLevel.name}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Vehicle:</span>
            <span className="info-value">{state.currentVehicle?.name}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Difficulty:</span>
            <span 
              className="info-value"
              style={{ color: getDifficultyColor(selectedLevel.difficulty) }}
            >
              {selectedLevel.difficulty.toUpperCase()}
            </span>
          </div>
        </div>
      )}

      <div className="navigation-buttons">
        <button className="nav-button back" onClick={handleBack}>
          <span className="button-icon">←</span>
          BACK
        </button>
        <button 
          className="nav-button start" 
          onClick={handleStart}
          disabled={!isLevelUnlocked(selectedLevel)}
        >
          <span className="button-icon">▶</span>
          START RACE
        </button>
      </div>
    </div>
  );
};

export default LevelSelect;
