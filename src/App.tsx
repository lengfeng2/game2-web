import { GameProvider } from './context/GameContext';
import MainMenu from './components/MainMenu';
import VehicleSelect from './components/VehicleSelect';
import LevelSelect from './components/LevelSelect';
import GameScene from './components/GameScene';
import PauseMenu from './components/PauseMenu';
import GameOver from './components/GameOver';
import { useGame } from './context/GameContext';

function GameContent() {
  const { state } = useGame();

  return (
    <>
      {state.gameState === 'menu' && <MainMenu />}
      {state.gameState === 'vehicleSelect' && <VehicleSelect />}
      {state.gameState === 'levelSelect' && <LevelSelect />}
      {(state.gameState === 'playing' || state.gameState === 'paused') && <GameScene />}
      {state.gameState === 'paused' && <PauseMenu />}
      {(state.gameState === 'gameOver' || state.gameState === 'victory') && <GameOver />}
    </>
  );
}

function App() {
  return (
    <GameProvider>
      <GameContent />
    </GameProvider>
  );
}

export default App;
