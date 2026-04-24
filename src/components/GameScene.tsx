import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { CameraView } from '../types';
import './GameScene.css';

const GameScene: React.FC = () => {
  const { state, dispatch, pauseGame } = useGame();
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>();
  const sceneRef = useRef<THREE.Scene>();
  const cameraRef = useRef<THREE.PerspectiveCamera>();
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const vehicleRef = useRef<THREE.Group>();
  const trackRef = useRef<THREE.Group>();
  const keysRef = useRef<{ [key: string]: boolean }>({});
  
  const [vehiclePosition, setVehiclePosition] = useState({ x: 0, y: 0, z: 0, rotation: 0 });
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [isDrifting, setIsDrifting] = useState(false);
  const [isBoosting, setIsBoosting] = useState(false);

  const vehiclePhysicsRef = useRef({
    position: new THREE.Vector3(0, 0.5, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    rotation: 0,
    speed: 0,
    maxSpeed: 80,
    acceleration: 0.3,
    deceleration: 0.15,
    turnSpeed: 0.04,
    driftAngle: 0,
    boostFuel: 100,
    isDrifting: false,
    isBoosting: false,
  });

  const cameraOffsetRef = useRef({
    chase: { x: 0, y: 8, z: -15 },
    hood: { x: 0, y: 1.5, z: 3 },
    top: { x: 0, y: 40, z: 0 },
    side: { x: 15, y: 5, z: 0 },
  });

  const createVehicle = useCallback((color: string, secondaryColor: string) => {
    const vehicleGroup = new THREE.Group();

    const bodyGeometry = new THREE.BoxGeometry(2, 0.8, 4);
    const bodyMaterial = new THREE.MeshPhongMaterial({ 
      color: color,
      emissive: color,
      emissiveIntensity: 0.2,
      shininess: 100,
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.4;
    vehicleGroup.add(body);

    const cabinGeometry = new THREE.BoxGeometry(1.6, 0.6, 1.8);
    const cabinMaterial = new THREE.MeshPhongMaterial({ 
      color: 0x111122,
      transparent: true,
      opacity: 0.7,
    });
    const cabin = new THREE.Mesh(cabinGeometry, cabinMaterial);
    cabin.position.set(0, 0.9, -0.2);
    vehicleGroup.add(cabin);

    const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
    const wheelMaterial = new THREE.MeshPhongMaterial({ color: 0x222222 });
    
    const wheelPositions = [
      { x: -1.1, y: 0.4, z: 1.2 },
      { x: 1.1, y: 0.4, z: 1.2 },
      { x: -1.1, y: 0.4, z: -1.2 },
      { x: 1.1, y: 0.4, z: -1.2 },
    ];

    wheelPositions.forEach(pos => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(pos.x, pos.y, pos.z);
      vehicleGroup.add(wheel);
    });

    const neonGeometry = new THREE.BoxGeometry(1.8, 0.1, 3.8);
    const neonMaterial = new THREE.MeshBasicMaterial({ 
      color: secondaryColor,
      transparent: true,
      opacity: 0.8,
    });
    const neon = new THREE.Mesh(neonGeometry, neonMaterial);
    neon.position.y = 0.05;
    vehicleGroup.add(neon);

    const tailLightGeometry = new THREE.BoxGeometry(0.2, 0.15, 0.05);
    const tailLightMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    
    const leftTailLight = new THREE.Mesh(tailLightGeometry, tailLightMaterial);
    leftTailLight.position.set(-0.7, 0.4, -2.02);
    vehicleGroup.add(leftTailLight);

    const rightTailLight = new THREE.Mesh(tailLightGeometry, tailLightMaterial);
    rightTailLight.position.set(0.7, 0.4, -2.02);
    vehicleGroup.add(rightTailLight);

    const headLightGeometry = new THREE.BoxGeometry(0.3, 0.15, 0.05);
    const headLightMaterial = new THREE.MeshBasicMaterial({ color: 0xffffaa });
    
    const leftHeadLight = new THREE.Mesh(headLightGeometry, headLightMaterial);
    leftHeadLight.position.set(-0.7, 0.4, 2.02);
    vehicleGroup.add(leftHeadLight);

    const rightHeadLight = new THREE.Mesh(headLightGeometry, headLightMaterial);
    rightHeadLight.position.set(0.7, 0.4, 2.02);
    vehicleGroup.add(rightHeadLight);

    return vehicleGroup;
  }, []);

  const createTrack = useCallback(() => {
    const trackGroup = new THREE.Group();

    const roadGeometry = new THREE.PlaneGeometry(400, 20);
    const roadMaterial = new THREE.MeshPhongMaterial({ 
      color: 0x222233,
      side: THREE.DoubleSide,
    });
    const road = new THREE.Mesh(roadGeometry, roadMaterial);
    road.rotation.x = -Math.PI / 2;
    trackGroup.add(road);

    const lineGeometry = new THREE.PlaneGeometry(400, 0.3);
    const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
    
    for (let i = 0; i < 10; i++) {
      const line = new THREE.Mesh(lineGeometry, lineMaterial);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.01, -200 + i * 40);
      trackGroup.add(line);
    }

    const barrierGeometry = new THREE.BoxGeometry(400, 1, 0.3);
    const barrierMaterial = new THREE.MeshPhongMaterial({ color: 0x00ffff });
    
    const leftBarrier = new THREE.Mesh(barrierGeometry, barrierMaterial);
    leftBarrier.position.set(0, 0.5, -10);
    trackGroup.add(leftBarrier);

    const rightBarrier = new THREE.Mesh(barrierGeometry, barrierMaterial);
    rightBarrier.position.set(0, 0.5, 10);
    trackGroup.add(rightBarrier);

    const curbGeometry = new THREE.BoxGeometry(400, 0.2, 0.5);
    const curbMaterial = new THREE.MeshPhongMaterial({ color: 0xff00ff });
    
    const leftCurb = new THREE.Mesh(curbGeometry, curbMaterial);
    leftCurb.position.set(0, 0.1, -9.5);
    trackGroup.add(leftCurb);

    const rightCurb = new THREE.Mesh(curbGeometry, curbMaterial);
    rightCurb.position.set(0, 0.1, 9.5);
    trackGroup.add(rightCurb);

    return trackGroup;
  }, []);

  const createEnvironment = useCallback((scene: THREE.Scene) => {
    const groundGeometry = new THREE.PlaneGeometry(2000, 2000);
    const groundMaterial = new THREE.MeshPhongMaterial({ 
      color: 0x0a0a15,
      side: THREE.DoubleSide,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    scene.add(ground);

    const buildingGeometry = new THREE.BoxGeometry(15, 30, 15);
    const buildingMaterials = [
      new THREE.MeshPhongMaterial({ color: 0x1a1a2e }),
      new THREE.MeshPhongMaterial({ color: 0x16213e }),
      new THREE.MeshPhongMaterial({ color: 0x0f3460 }),
    ];

    const buildingPositions = [
      { x: -80, z: -50, height: 40 },
      { x: -60, z: 60, height: 35 },
      { x: 50, z: -70, height: 50 },
      { x: 70, z: 40, height: 30 },
      { x: -30, z: -80, height: 45 },
      { x: 40, z: 80, height: 38 },
      { x: -90, z: 30, height: 42 },
      { x: 80, z: -30, height: 32 },
      { x: -50, z: -40, height: 28 },
      { x: 30, z: 50, height: 36 },
    ];

    buildingPositions.forEach(pos => {
      const geometry = new THREE.BoxGeometry(15, pos.height, 15);
      const material = buildingMaterials[Math.floor(Math.random() * buildingMaterials.length)];
      const building = new THREE.Mesh(geometry, material);
      building.position.set(pos.x, pos.height / 2, pos.z);
      scene.add(building);

      const windowGeometry = new THREE.PlaneGeometry(10, pos.height * 0.8);
      const windowMaterial = new THREE.MeshBasicMaterial({ 
        color: Math.random() > 0.5 ? 0x00ffff : 0xff00ff,
        transparent: true,
        opacity: 0.3,
      });
      
      const frontWindow = new THREE.Mesh(windowGeometry, windowMaterial);
      frontWindow.position.set(pos.x, pos.height / 2, pos.z + 7.51);
      scene.add(frontWindow);

      const backWindow = new THREE.Mesh(windowGeometry, windowMaterial);
      backWindow.position.set(pos.x, pos.height / 2, pos.z - 7.51);
      backWindow.rotation.y = Math.PI;
      scene.add(backWindow);
    });

    const ambientLight = new THREE.AmbientLight(0x404060, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 100, 50);
    scene.add(directionalLight);

    const pointLight1 = new THREE.PointLight(0x00ffff, 1, 200);
    pointLight1.position.set(-50, 30, -50);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xff00ff, 1, 200);
    pointLight2.position.set(50, 30, 50);
    scene.add(pointLight2);

    const fogColor = new THREE.Color(0x0a0a1a);
    scene.fog = new THREE.Fog(fogColor, 100, 500);
  }, []);

  const updateCamera = useCallback((cameraView: CameraView) => {
    if (!cameraRef.current || !vehicleRef.current) return;

    const physics = vehiclePhysicsRef.current;
    const offset = cameraOffsetRef.current[cameraView];
    const camera = cameraRef.current;

    if (cameraView === 'chase') {
      const targetX = physics.position.x + Math.sin(physics.rotation) * offset.z;
      const targetY = physics.position.y + offset.y;
      const targetZ = physics.position.z + Math.cos(physics.rotation) * offset.z;
      
      camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.1);
      camera.lookAt(physics.position.x, physics.position.y + 1, physics.position.z);
    } else if (cameraView === 'hood') {
      const targetX = physics.position.x - Math.sin(physics.rotation) * offset.z;
      const targetY = physics.position.y + offset.y;
      const targetZ = physics.position.z - Math.cos(physics.rotation) * offset.z;
      
      camera.position.set(targetX, targetY, targetZ);
      camera.rotation.y = physics.rotation;
    } else if (cameraView === 'top') {
      camera.position.set(physics.position.x, offset.y, physics.position.z);
      camera.lookAt(physics.position.x, 0, physics.position.z);
    } else if (cameraView === 'side') {
      camera.position.set(
        physics.position.x + offset.x,
        physics.position.y + offset.y,
        physics.position.z
      );
      camera.lookAt(physics.position.x, physics.position.y + 1, physics.position.z);
    }
  }, []);

  const updateVehiclePhysics = useCallback(() => {
    if (!vehicleRef.current || state.gameState !== 'playing') return;

    const keys = keysRef.current;
    const physics = vehiclePhysicsRef.current;
    const vehicle = vehicleRef.current;

    if (state.currentVehicle) {
      physics.maxSpeed = state.currentVehicle.maxSpeed;
      physics.acceleration = state.currentVehicle.acceleration / 50;
      physics.turnSpeed = state.currentVehicle.handling / 2000;
    }

    const isAccelerating = keys['ArrowUp'] || keys['KeyW'];
    const isBraking = keys['ArrowDown'] || keys['KeyS'];
    const isTurningLeft = keys['ArrowLeft'] || keys['KeyA'];
    const isTurningRight = keys['ArrowRight'] || keys['KeyD'];
    const isDriftingKey = keys['Space'];
    const isBoostingKey = keys['ShiftLeft'] || keys['ShiftRight'];

    if (isAccelerating) {
      const accelerationMultiplier = physics.isBoosting && physics.boostFuel > 0 ? 2 : 1;
      physics.speed = Math.min(physics.speed + physics.acceleration * accelerationMultiplier, physics.maxSpeed);
    } else if (isBraking) {
      physics.speed = Math.max(physics.speed - physics.deceleration * 2, -physics.maxSpeed * 0.3);
    } else {
      if (physics.speed > 0) {
        physics.speed = Math.max(0, physics.speed - physics.deceleration);
      } else {
        physics.speed = Math.min(0, physics.speed + physics.deceleration);
      }
    }

    if (isBoostingKey && physics.boostFuel > 0 && physics.speed > 0) {
      physics.isBoosting = true;
      physics.boostFuel = Math.max(0, physics.boostFuel - 0.5);
    } else {
      physics.isBoosting = false;
      if (physics.speed < 5) {
        physics.boostFuel = Math.min(100, physics.boostFuel + 0.2);
      }
    }

    const speedFactor = Math.abs(physics.speed) / physics.maxSpeed;
    
    if (isDriftingKey && speedFactor > 0.3) {
      physics.isDrifting = true;
      physics.driftAngle = Math.min(physics.driftAngle + 0.02, 0.5);
    } else {
      physics.isDrifting = false;
      physics.driftAngle = Math.max(0, physics.driftAngle - 0.01);
    }

    if (speedFactor > 0.1) {
      const turnDirection = isTurningLeft ? -1 : isTurningRight ? 1 : 0;
      const driftMultiplier = physics.isDrifting ? 2.5 : 1;
      
      physics.rotation += turnDirection * physics.turnSpeed * speedFactor * driftMultiplier;
      
      if (physics.isDrifting && turnDirection !== 0) {
        physics.speed *= 0.995;
      }
    }

    const moveDirection = new THREE.Vector3(
      Math.sin(physics.rotation),
      0,
      Math.cos(physics.rotation)
    );

    if (physics.isDrifting && physics.driftAngle > 0) {
      const driftDirection = new THREE.Vector3(
        Math.sin(physics.rotation + physics.driftAngle * (isTurningLeft ? 1 : -1)),
        0,
        Math.cos(physics.rotation + physics.driftAngle * (isTurningLeft ? 1 : -1))
      );
      moveDirection.lerp(driftDirection, physics.driftAngle);
    }

    const moveDistance = physics.speed * 0.05;
    physics.position.add(moveDirection.multiplyScalar(moveDistance));

    const trackWidth = 8;
    if (Math.abs(physics.position.x) > trackWidth) {
      physics.position.x = Math.sign(physics.position.x) * trackWidth;
      physics.speed *= 0.7;
      physics.driftAngle = 0;
      physics.isDrifting = false;
    }

    vehicle.position.copy(physics.position);
    vehicle.rotation.y = physics.rotation;

    setVehiclePosition({
      x: physics.position.x,
      y: physics.position.y,
      z: physics.position.z,
      rotation: physics.rotation,
    });
    setCurrentSpeed(physics.speed);
    setIsDrifting(physics.isDrifting);
    setIsBoosting(physics.isBoosting);

    dispatch({
      type: 'UPDATE_STATS',
      payload: {
        currentSpeed: physics.speed,
        isDrifting: physics.isDrifting,
        isBoosting: physics.isBoosting,
      },
    });
  }, [state.gameState, state.currentVehicle, dispatch]);

  const animate = useCallback(() => {
    if (!sceneRef.current || !cameraRef.current || !rendererRef.current) return;

    updateVehiclePhysics();
    updateCamera(state.config.cameraView);

    if (state.gameState === 'playing') {
      dispatch({
        type: 'UPDATE_STATS',
        payload: {
          lapTime: (state.stats.lapTime || 0) + 0.016,
          totalTime: (state.stats.totalTime || 0) + 0.016,
        },
      });
    }

    rendererRef.current.render(sceneRef.current, cameraRef.current);
    animationRef.current = requestAnimationFrame(animate);
  }, [updateVehiclePhysics, updateCamera, state.config.cameraView, state.gameState, state.stats, dispatch]);

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(0, 10, -20);

    const renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    containerRef.current.appendChild(renderer.domElement);

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;

    createEnvironment(scene);

    const track = createTrack();
    scene.add(track);
    trackRef.current = track;

    const vehicleColor = state.currentVehicle?.color || '#00ffff';
    const secondaryColor = state.currentVehicle?.secondaryColor || '#ff00ff';
    const vehicle = createVehicle(vehicleColor, secondaryColor);
    scene.add(vehicle);
    vehicleRef.current = vehicle;

    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      
      if (e.code === 'Escape') {
        if (state.gameState === 'playing') {
          pauseGame();
        }
      }
      
      if (e.code === 'KeyC') {
        const views: CameraView[] = ['chase', 'hood', 'top', 'side'];
        const currentIndex = views.indexOf(state.config.cameraView);
        const nextIndex = (currentIndex + 1) % views.length;
        dispatch({ type: 'SET_CAMERA_VIEW', payload: views[nextIndex] });
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const handleResize = () => {
      if (!cameraRef.current || !rendererRef.current) return;
      cameraRef.current.aspect = window.innerWidth / window.innerHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('resize', handleResize);

    animate();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      
      if (rendererRef.current && containerRef.current) {
        containerRef.current.removeChild(rendererRef.current.domElement);
        rendererRef.current.dispose();
      }
    };
  }, [animate, createEnvironment, createTrack, createVehicle, pauseGame, dispatch, state.gameState, state.config.cameraView, state.currentVehicle]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  const getCameraViewName = () => {
    switch (state.config.cameraView) {
      case 'chase': return 'CHASE';
      case 'hood': return 'HOOD';
      case 'top': return 'TOP';
      case 'side': return 'SIDE';
      default: return 'CHASE';
    }
  };

  return (
    <div className="game-scene">
      <div ref={containerRef} className="canvas-container" />
      
      {state.gameState === 'playing' && (
        <div className="game-hud">
          <div className="hud-top">
            <div className="hud-item">
              <span className="hud-label">LAP</span>
              <span className="hud-value">{state.stats.currentLap}/{state.stats.totalLaps}</span>
            </div>
            <div className="hud-item">
              <span className="hud-label">TIME</span>
              <span className="hud-value">{formatTime(state.stats.totalTime)}</span>
            </div>
            <div className="hud-item">
              <span className="hud-label">LAP TIME</span>
              <span className="hud-value">{formatTime(state.stats.lapTime)}</span>
            </div>
          </div>

          <div className="hud-center">
            <div className="speed-display">
              <span className="speed-value">{Math.round(currentSpeed)}</span>
              <span className="speed-unit">KM/H</span>
            </div>
            
            {isDrifting && (
              <div className="drift-indicator">
                <span>DRIFTING!</span>
              </div>
            )}
            
            {isBoosting && (
              <div className="boost-indicator">
                <span>BOOST!</span>
              </div>
            )}
          </div>

          <div className="hud-bottom">
            <div className="boost-bar-container">
              <span className="boost-label">BOOST</span>
              <div className="boost-bar">
                <div 
                  className="boost-fill"
                  style={{ width: `${vehiclePhysicsRef.current.boostFuel}%` }}
                ></div>
              </div>
            </div>

            <div className="camera-view-indicator">
              <span className="camera-label">CAMERA</span>
              <span className="camera-value">{getCameraViewName()}</span>
            </div>
          </div>

          <div className="controls-hud">
            <div className="control-hint">
              <kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd>
              <span>Move</span>
            </div>
            <div className="control-hint">
              <kbd>SPACE</kbd>
              <span>Drift</span>
            </div>
            <div className="control-hint">
              <kbd>SHIFT</kbd>
              <span>Boost</span>
            </div>
            <div className="control-hint">
              <kbd>C</kbd>
              <span>Camera</span>
            </div>
            <div className="control-hint">
              <kbd>ESC</kbd>
              <span>Pause</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameScene;
