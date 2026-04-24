import React from 'react';
import { useGame } from '../context/GameContext';
import './PauseMenu.css';

const PauseMenu: React.FC = () => {
  const { state, resumeGame, restartGame, exitToMenu } = useGame();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className="pause-menu-overlay">
      <div className="pause-menu-container">
        <div className="pause-header">
          <h1 className="pause-title">PAUSED</h1>
          <p className="pause-subtitle">Race Interrupted</p>
        </div>

        <div className="pause-stats">
          <div className="stat-item">
            <span className="stat-label">Current Lap</span>
            <span className="stat-value">
              {state.stats.currentLap} / {state.stats.totalLaps}
            </span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Lap Time</span>
            <span className="stat-value">{formatTime(state.stats.lapTime)}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total Time</span>
            <span className="stat-value">{formatTime(state.stats.totalTime)}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Current Speed</span>
            <span className="stat-value">{Math.round(state.stats.currentSpeed)} km/h</span>
          </div>
        </div>

        <div className="pause-buttons">
          <button className="pause-button resume" onClick={resumeGame}>
            <span className="button-icon">▶</span>
            RESUME
          </button>
          <button className="pause-button restart" onClick={restartGame}>
            <span className="button-icon">↺</span>
            RESTART
          </button>
          <button className="pause-button options" onClick={() => {}}>
            <span className="button-icon">⚙</span>
            OPTIONS
          </button>
          <button className="pause-button exit" onClick={exitToMenu}>
            <span className="button-icon">✕</span>
            EXIT TO MENU
          </button>
        </div>

        <div className="controls-hint-pause">
          <p>Press <kbd>ESC</kbd> to resume</p>
        </div>
      </div>
    </div>
  );
};

export default PauseMenu;
