import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { VEHICLES } from '../config/gameData';
import { Vehicle } from '../types';
import './VehicleSelect.css';

const VehicleSelect: React.FC = () => {
  const { state, dispatch } = useGame();
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle>(
    state.currentVehicle || VEHICLES.find(v => v.unlocked) || VEHICLES[0]
  );

  const isVehicleUnlocked = (vehicle: Vehicle) => {
    return state.playerData.unlockedVehicles.includes(vehicle.id) || vehicle.unlocked;
  };

  const handleSelectVehicle = (vehicle: Vehicle) => {
    if (isVehicleUnlocked(vehicle)) {
      setSelectedVehicle(vehicle);
    }
  };

  const handleConfirm = () => {
    dispatch({ type: 'SET_VEHICLE', payload: selectedVehicle });
    dispatch({ type: 'SET_GAME_STATE', payload: 'levelSelect' });
  };

  const handleBack = () => {
    dispatch({ type: 'SET_GAME_STATE', payload: 'menu' });
  };

  const getStatBarWidth = (value: number, max: number = 100) => {
    return `${Math.min(100, (value / max) * 100)}%`;
  };

  return (
    <div className="vehicle-select">
      <div className="background-overlay"></div>
      
      <div className="header">
        <h1 className="page-title">SELECT YOUR <span>VEHICLE</span></h1>
      </div>

      <div className="vehicle-grid">
        {VEHICLES.map((vehicle) => {
          const unlocked = isVehicleUnlocked(vehicle);
          const isSelected = selectedVehicle.id === vehicle.id;

          return (
            <div
              key={vehicle.id}
              className={`vehicle-card ${isSelected ? 'selected' : ''} ${!unlocked ? 'locked' : ''}`}
              onClick={() => handleSelectVehicle(vehicle)}
            >
              {!unlocked && (
                <div className="lock-overlay">
                  <span className="lock-icon">🔒</span>
                  <span className="unlock-condition">{vehicle.unlockCondition}</span>
                </div>
              )}
              
              <div 
                className="vehicle-preview"
                style={{ 
                  background: `linear-gradient(135deg, ${vehicle.color}40 0%, ${vehicle.secondaryColor}40 100%)`,
                  borderColor: vehicle.color
                }}
              >
                <div className="vehicle-icon" style={{ color: vehicle.color }}>
                  🚗
                </div>
              </div>

              <div className="vehicle-info">
                <h3 className="vehicle-name" style={{ color: vehicle.color }}>
                  {vehicle.name}
                </h3>
                <p className="vehicle-description">{vehicle.description}</p>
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

      {selectedVehicle && (
        <div className="vehicle-stats-panel">
          <h2 className="stats-title" style={{ color: selectedVehicle.color }}>
            {selectedVehicle.name}
          </h2>
          
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-label">MAX SPEED</span>
              <div className="stat-bar">
                <div 
                  className="stat-fill" 
                  style={{ 
                    width: getStatBarWidth(selectedVehicle.maxSpeed),
                    background: `linear-gradient(90deg, ${selectedVehicle.color}, ${selectedVehicle.secondaryColor})`
                  }}
                ></div>
              </div>
              <span className="stat-value">{selectedVehicle.maxSpeed} km/h</span>
            </div>

            <div className="stat-item">
              <span className="stat-label">ACCELERATION</span>
              <div className="stat-bar">
                <div 
                  className="stat-fill" 
                  style={{ 
                    width: getStatBarWidth(selectedVehicle.acceleration, 30),
                    background: `linear-gradient(90deg, ${selectedVehicle.color}, ${selectedVehicle.secondaryColor})`
                  }}
                ></div>
              </div>
              <span className="stat-value">{selectedVehicle.acceleration}</span>
            </div>

            <div className="stat-item">
              <span className="stat-label">HANDLING</span>
              <div className="stat-bar">
                <div 
                  className="stat-fill" 
                  style={{ 
                    width: getStatBarWidth(selectedVehicle.handling),
                    background: `linear-gradient(90deg, ${selectedVehicle.color}, ${selectedVehicle.secondaryColor})`
                  }}
                ></div>
              </div>
              <span className="stat-value">{selectedVehicle.handling}</span>
            </div>

            <div className="stat-item">
              <span className="stat-label">DRIFT FACTOR</span>
              <div className="stat-bar">
                <div 
                  className="stat-fill" 
                  style={{ 
                    width: getStatBarWidth(selectedVehicle.driftFactor * 100),
                    background: `linear-gradient(90deg, ${selectedVehicle.color}, ${selectedVehicle.secondaryColor})`
                  }}
                ></div>
              </div>
              <span className="stat-value">{(selectedVehicle.driftFactor * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>
      )}

      <div className="navigation-buttons">
        <button className="nav-button back" onClick={handleBack}>
          <span className="button-icon">←</span>
          BACK
        </button>
        <button 
          className="nav-button confirm" 
          onClick={handleConfirm}
          disabled={!isVehicleUnlocked(selectedVehicle)}
        >
          NEXT
          <span className="button-icon">→</span>
        </button>
      </div>
    </div>
  );
};

export default VehicleSelect;
