import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import './MainMenu.css';

const MainMenu: React.FC = () => {
  const { dispatch } = useGame();
  const [showOptions, setShowOptions] = useState(false);
  const [titleVisible, setTitleVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTitleVisible(true), 200);
    return () => clearTimeout(timer);
  }, []);

  const handleStartGame = () => {
    dispatch({ type: 'SET_GAME_STATE', payload: 'vehicleSelect' });
  };

  const handleOptions = () => {
    setShowOptions(!showOptions);
  };

  const handleExit = () => {
    if (confirm('Are you sure you want to exit?')) {
      window.close();
    }
  };

  return (
    <div className="main-menu">
      <div className="background-overlay"></div>
      
      <div className={`title-container ${titleVisible ? 'visible' : ''}`}>
        <h1 className="game-title">CYBER <span>RACER</span></h1>
        <p className="game-subtitle">3D CITY RACING</p>
      </div>

      <div className="menu-buttons">
        {!showOptions ? (
          <>
            <button className="menu-button primary" onClick={handleStartGame}>
              <span className="button-icon">▶</span>
              START RACE
            </button>
            <button className="menu-button secondary" onClick={handleOptions}>
              <span className="button-icon">⚙</span>
              OPTIONS
            </button>
            <button className="menu-button secondary" onClick={handleExit}>
              <span className="button-icon">✕</span>
              EXIT
            </button>
          </>
        ) : (
          <div className="options-panel">
            <h2>OPTIONS</h2>
            <div className="option-item">
              <span>Sound Effects</span>
              <div className="toggle-switch">ON</div>
            </div>
            <div className="option-item">
              <span>Music Volume</span>
              <div className="slider">70%</div>
            </div>
            <div className="option-item">
              <span>SFX Volume</span>
              <div className="slider">80%</div>
            </div>
            <button className="menu-button secondary" onClick={handleOptions}>
              BACK
            </button>
          </div>
        )}
      </div>

      <div className="controls-hint">
        <div className="control-item">
          <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>
          <span>Move</span>
        </div>
        <div className="control-item">
          <kbd>SPACE</kbd>
          <span>Drift</span>
        </div>
        <div className="control-item">
          <kbd>SHIFT</kbd>
          <span>Boost</span>
        </div>
        <div className="control-item">
          <kbd>C</kbd>
          <span>Camera</span>
        </div>
        <div className="control-item">
          <kbd>ESC</kbd>
          <span>Pause</span>
        </div>
      </div>

      <div className="version-info">
        v1.0.0 | React + Three.js + TypeScript
      </div>
    </div>
  );
};

export default MainMenu;
