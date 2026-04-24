import React, { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import { RankingEntry } from '../types';
import './GameOver.css';

const GameOver: React.FC = () => {
  const { state, dispatch, restartGame, exitToMenu } = useGame();
  const [showRankings, setShowRankings] = useState(false);
  const [isVictory, setIsVictory] = useState(false);

  useEffect(() => {
    if (state.currentLevel && state.stats.totalTime > 0) {
      const won = state.stats.totalTime < state.currentLevel.targetTime;
      setIsVictory(won);
      
      if (won) {
        dispatch({ 
          type: 'UPDATE_BEST_TIME', 
          payload: { levelId: state.currentLevel.id, time: state.stats.totalTime } 
        });
        
        if (state.currentVehicle) {
          const newRanking: RankingEntry = {
            rank: state.rankings.length + 1,
            name: 'PLAYER',
            time: state.stats.totalTime,
            levelId: state.currentLevel.id,
            vehicleId: state.currentVehicle.id,
          };
          dispatch({ type: 'ADD_RANKING', payload: newRanking });
        }
      }
    }
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  const getTimeDifference = () => {
    if (!state.currentLevel) return '';
    const diff = state.stats.totalTime - state.currentLevel.targetTime;
    if (diff < 0) {
      return `-${formatTime(Math.abs(diff))}`;
    } else {
      return `+${formatTime(diff)}`;
    }
  };

  return (
    <div className={`game-over-overlay ${isVictory ? 'victory' : 'defeat'}`}>
      <div className="game-over-container">
        <div className="result-header">
          <h1 className={`result-title ${isVictory ? 'victory' : 'defeat'}`}>
            {isVictory ? 'VICTORY!' : 'RACE COMPLETED'}
          </h1>
          <p className="result-subtitle">
            {isVictory 
              ? 'You beat the target time!' 
              : 'Try again to beat the target time!'}
          </p>
        </div>

        <div className="result-stats">
          <div className="stat-row">
            <span className="stat-label">Final Time</span>
            <span className={`stat-value ${isVictory ? 'victory' : ''}`}>
              {formatTime(state.stats.totalTime)}
            </span>
          </div>
          
          <div className="stat-row">
            <span className="stat-label">Target Time</span>
            <span className="stat-value target">
              {state.currentLevel && formatTime(state.currentLevel.targetTime)}
            </span>
          </div>
          
          <div className="stat-row">
            <span className="stat-label">Difference</span>
            <span className={`stat-value ${isVictory ? 'victory' : 'defeat'}`}>
              {getTimeDifference()}
            </span>
          </div>

          <div className="stat-row">
            <span className="stat-label">Laps Completed</span>
            <span className="stat-value">
              {state.stats.currentLap} / {state.stats.totalLaps}
            </span>
          </div>

          <div className="stat-row">
            <span className="stat-label">Best Lap</span>
            <span className="stat-value">
              {formatTime(state.stats.lapTime)}
            </span>
          </div>

          <div className="stat-row">
            <span className="stat-label">Vehicle</span>
            <span className="stat-value">
              {state.currentVehicle?.name}
            </span>
          </div>
        </div>

        {isVictory && (
          <div className="unlock-message">
            <div className="unlock-icon">🎁</div>
            <p>New achievements unlocked!</p>
          </div>
        )}

        <div className="result-buttons">
          <button className="result-button restart" onClick={restartGame}>
            <span className="button-icon">↺</span>
            TRY AGAIN
          </button>
          <button className="result-button rankings" onClick={() => setShowRankings(!showRankings)}>
            <span className="button-icon">🏆</span>
            RANKINGS
          </button>
          <button className="result-button next" onClick={() => {}}>
            <span className="button-icon">▶</span>
            NEXT LEVEL
          </button>
          <button className="result-button exit" onClick={exitToMenu}>
            <span className="button-icon">🏠</span>
            MAIN MENU
          </button>
        </div>

        {showRankings && (
          <div className="rankings-panel">
            <h2>TOP RANKINGS</h2>
            <div className="rankings-list">
              {state.rankings.length > 0 ? (
                state.rankings.slice(0, 5).map((ranking, index) => (
                  <div key={index} className="ranking-item">
                    <span className={`rank-number ${index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : ''}`}>
                      #{index + 1}
                    </span>
                    <span className="rank-name">{ranking.name}</span>
                    <span className="rank-time">{formatTime(ranking.time)}</span>
                  </div>
                ))
              ) : (
                <p className="no-rankings">No rankings yet. Complete a race to set a record!</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GameOver;
