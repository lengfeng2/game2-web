import React, { useEffect, useRef, useCallback } from 'react';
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
  const buildingsRef = useRef<THREE.Group[]>([]);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const isPausedRef = useRef(false);
  const lastTimeRef = useRef(0);
  const lapStartTimeRef = useRef(0);
  const totalTimeRef = useRef(0);
  const currentLapRef = useRef(1);
  const checkpointsRef = useRef<number[]>([]);
  const nextCheckpointRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const engineOscillatorRef = useRef<OscillatorNode | null>(null);
  const engineGainRef = useRef<GainNode | null>(null);

  const vehiclePhysicsRef = useRef({
    position: new THREE.Vector3(0, 0.5, 0),
    rotation: 0,
    speed: 0,
    maxSpeed: 80,
    acceleration: 0.3,
    deceleration: 0.15,
    turnSpeed: 0.03,
    driftAngle: 0,
    boostFuel: 100,
    isDrifting: false,
    isBoosting: false,
  });

  const statsDisplayRef = useRef({
    speed: 0,
    isDrifting: false,
    isBoosting: false,
    boostFuel: 100,
    lapTime: 0,
    totalTime: 0,
    currentLap: 1,
  });

  const cameraOffsetRef = useRef({
    chase: { x: 0, y: 8, z: -15 },
    hood: { x: 0, y: 1.5, z: 3 },
    top: { x: 0, y: 40, z: 0 },
    side: { x: 15, y: 5, z: 0 },
  });

  const TRACK_WIDTH = 16;
  const TRACK_LENGTH = 400;
  const TOTAL_LAPS = 3;

  const initAudio = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }, []);

  const resumeAudio = useCallback(() => {
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, []);

  const playEngineSound = useCallback((speed: number) => {
    if (!audioContextRef.current) return;
    
    const ctx = audioContextRef.current;
    const normalizedSpeed = Math.abs(speed) / 100;
    
    if (!engineOscillatorRef.current) {
      engineOscillatorRef.current = ctx.createOscillator();
      engineGainRef.current = ctx.createGain();
      
      engineOscillatorRef.current.type = 'sawtooth';
      engineOscillatorRef.current.frequency.value = 80;
      engineGainRef.current.gain.value = 0;
      
      engineOscillatorRef.current.connect(engineGainRef.current);
      engineGainRef.current.connect(ctx.destination);
      engineOscillatorRef.current.start();
    }
    
    if (engineOscillatorRef.current && engineGainRef.current) {
      const targetFreq = 80 + normalizedSpeed * 150;
      const targetGain = Math.min(0.15, 0.02 + normalizedSpeed * 0.13);
      
      engineOscillatorRef.current.frequency.exponentialRampToValueAtTime(
        Math.max(20, targetFreq),
        ctx.currentTime + 0.05
      );
      engineGainRef.current.gain.exponentialRampToValueAtTime(
        targetGain,
        ctx.currentTime + 0.05
      );
    }
  }, []);

  const playSound = useCallback((type: 'drift' | 'boost' | 'collision' | 'checkpoint') => {
    if (!audioContextRef.current) return;
    
    resumeAudio();
    
    const ctx = audioContextRef.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    switch (type) {
      case 'drift':
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(150, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.2);
        break;
      case 'boost':
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(200, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.3);
        break;
      case 'collision':
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(100, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.3);
        break;
      case 'checkpoint':
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(523, ctx.currentTime);
        oscillator.frequency.setValueAtTime(659, ctx.currentTime + 0.1);
        oscillator.frequency.setValueAtTime(784, ctx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.4);
        break;
    }
  }, [resumeAudio]);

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

    vehicleGroup.rotation.y = -Math.PI / 2;

    return vehicleGroup;
  }, []);

  const createTrack = useCallback(() => {
    const trackGroup = new THREE.Group();

    const roadGeometry = new THREE.PlaneGeometry(TRACK_LENGTH, TRACK_WIDTH);
    const roadMaterial = new THREE.MeshPhongMaterial({ 
      color: 0x222233,
      side: THREE.DoubleSide,
    });
    const road = new THREE.Mesh(roadGeometry, roadMaterial);
    road.rotation.x = -Math.PI / 2;
    trackGroup.add(road);

    const lineLength = 10;
    const lineGap = 5;
    const totalLines = Math.floor(TRACK_LENGTH / (lineLength + lineGap));
    
    for (let i = 0; i < totalLines; i++) {
      const lineGeometry = new THREE.PlaneGeometry(lineLength, 0.3);
      const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const line = new THREE.Mesh(lineGeometry, lineMaterial);
      line.rotation.x = -Math.PI / 2;
      line.position.set(
        -TRACK_LENGTH / 2 + i * (lineLength + lineGap) + lineLength / 2,
        0.01,
        0
      );
      trackGroup.add(line);
    }

    const edgeGeometry = new THREE.BoxGeometry(TRACK_LENGTH, 0.5, 0.5);
    const leftEdgeMaterial = new THREE.MeshPhongMaterial({ color: 0x00ffff });
    const rightEdgeMaterial = new THREE.MeshPhongMaterial({ color: 0xff00ff });
    
    const leftEdge = new THREE.Mesh(edgeGeometry, leftEdgeMaterial);
    leftEdge.position.set(0, 0.25, -TRACK_WIDTH / 2 - 0.25);
    trackGroup.add(leftEdge);

    const rightEdge = new THREE.Mesh(edgeGeometry, rightEdgeMaterial);
    rightEdge.position.set(0, 0.25, TRACK_WIDTH / 2 + 0.25);
    trackGroup.add(rightEdge);

    checkpointsRef.current = [
      -TRACK_LENGTH / 2 + 50,
      -TRACK_LENGTH / 2 + 150,
      -TRACK_LENGTH / 2 + 250,
      -TRACK_LENGTH / 2 + 350,
    ];

    return trackGroup;
  }, []);

  const createBuilding = useCallback((x: number, z: number, height: number, color: number) => {
    const buildingGroup = new THREE.Group();
    
    const geometry = new THREE.BoxGeometry(15, height, 15);
    const material = new THREE.MeshPhongMaterial({ color });
    const building = new THREE.Mesh(geometry, material);
    building.position.set(0, height / 2, 0);
    buildingGroup.add(building);

    const windowGeometry = new THREE.PlaneGeometry(10, height * 0.8);
    const windowMaterial = new THREE.MeshBasicMaterial({ 
      color: Math.random() > 0.5 ? 0x00ffff : 0xff00ff,
      transparent: true,
      opacity: 0.3,
    });
    
    const frontWindow = new THREE.Mesh(windowGeometry, windowMaterial);
    frontWindow.position.set(0, height / 2, 7.51);
    buildingGroup.add(frontWindow);

    buildingGroup.position.set(x, 0, z);
    return buildingGroup;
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

    const buildingPositions = [
      { x: -50, z: -40, height: 40, color: 0x1a1a2e },
      { x: -70, z: 40, height: 35, color: 0x16213e },
      { x: 60, z: -50, height: 50, color: 0x0f3460 },
      { x: 40, z: 30, height: 30, color: 0x1a1a2e },
      { x: -30, z: -60, height: 45, color: 0x16213e },
      { x: 50, z: 50, height: 38, color: 0x0f3460 },
      { x: -80, z: 20, height: 42, color: 0x1a1a2e },
      { x: 70, z: -20, height: 32, color: 0x16213e },
    ];

    buildingPositions.forEach(pos => {
      const building = createBuilding(pos.x, pos.z, pos.height, pos.color);
      scene.add(building);
      buildingsRef.current.push(building);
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
    scene.fog = new THREE.Fog(fogColor, 100, 300);
  }, [createBuilding]);

  const updateCamera = useCallback((cameraView: CameraView) => {
    if (!cameraRef.current) return;

    const physics = vehiclePhysicsRef.current;
    const offset = cameraOffsetRef.current[cameraView];
    const camera = cameraRef.current;

    if (cameraView === 'chase') {
      const targetX = physics.position.x + Math.cos(physics.rotation) * offset.z;
      const targetY = physics.position.y + offset.y;
      const targetZ = physics.position.z - Math.sin(physics.rotation) * offset.z;
      
      camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.1);
      camera.lookAt(physics.position.x, physics.position.y + 1, physics.position.z);
    } else if (cameraView === 'hood') {
      const targetX = physics.position.x + Math.cos(physics.rotation) * offset.z;
      const targetY = physics.position.y + offset.y;
      const targetZ = physics.position.z - Math.sin(physics.rotation) * offset.z;
      
      camera.position.set(targetX, targetY, targetZ);
      camera.rotation.y = physics.rotation;
    } else if (cameraView === 'top') {
      camera.position.set(physics.position.x, offset.y, physics.position.z);
      camera.lookAt(physics.position.x, 0, physics.position.z);
    } else if (cameraView === 'side') {
      camera.position.set(
        physics.position.x + Math.sin(physics.rotation) * offset.x,
        physics.position.y + offset.y,
        physics.position.z + Math.cos(physics.rotation) * offset.x
      );
      camera.lookAt(physics.position.x, physics.position.y + 1, physics.position.z);
    }
  }, []);

  const updateVehiclePhysics = useCallback((_deltaTime: number) => {
    if (!vehicleRef.current) return false;

    const keys = keysRef.current;
    const physics = vehiclePhysicsRef.current;
    const vehicle = vehicleRef.current;

    if (state.currentVehicle) {
      physics.maxSpeed = state.currentVehicle.maxSpeed;
      physics.acceleration = state.currentVehicle.acceleration / 50;
      physics.turnSpeed = state.currentVehicle.handling / 1500;
    }

    const isAccelerating = keys['ArrowUp'] || keys['KeyW'];
    const isBraking = keys['ArrowDown'] || keys['KeyS'];
    const isTurningLeft = keys['ArrowLeft'] || keys['KeyA'];
    const isTurningRight = keys['ArrowRight'] || keys['KeyD'];
    const isDriftingKey = keys['Space'];
    const isBoostingKey = keys['ShiftLeft'] || keys['ShiftRight'];

    const prevBoosting = physics.isBoosting;
    const prevDrifting = physics.isDrifting;

    if (isAccelerating) {
      const accelerationMultiplier = physics.isBoosting && physics.boostFuel > 0 ? 2 : 1;
      physics.speed = Math.min(physics.speed + physics.acceleration * accelerationMultiplier, physics.maxSpeed);
    } else if (isBraking) {
      physics.speed = Math.max(physics.speed - physics.deceleration * 2, -physics.maxSpeed * 0.3);
    } else {
      if (physics.speed > 0) {
        physics.speed = Math.max(0, physics.speed - physics.deceleration * 0.5);
      } else {
        physics.speed = Math.min(0, physics.speed + physics.deceleration * 0.5);
      }
    }

    if (isBoostingKey && physics.boostFuel > 0 && Math.abs(physics.speed) > 2) {
      physics.isBoosting = true;
      physics.boostFuel = Math.max(0, physics.boostFuel - 0.3);
    } else {
      physics.isBoosting = false;
      if (Math.abs(physics.speed) < 2) {
        physics.boostFuel = Math.min(100, physics.boostFuel + 0.2);
      }
    }

    if (!prevBoosting && physics.isBoosting) {
      playSound('boost');
    }

    const speedFactor = Math.abs(physics.speed) / physics.maxSpeed;
    
    if (isDriftingKey && speedFactor > 0.12 && (isTurningLeft || isTurningRight)) {
      physics.isDrifting = true;
      physics.driftAngle = Math.min(physics.driftAngle + 0.03, 0.6);
    } else {
      physics.isDrifting = false;
      physics.driftAngle = Math.max(0, physics.driftAngle - 0.02);
    }

    if (!prevDrifting && physics.isDrifting) {
      playSound('drift');
    }

    if (speedFactor > 0.03) {
      const turnDirection = isTurningLeft ? -1 : isTurningRight ? 1 : 0;
      const driftMultiplier = physics.isDrifting ? 2.5 : 1;
      const direction = physics.speed >= 0 ? 1 : -1;
      
      physics.rotation += turnDirection * physics.turnSpeed * speedFactor * driftMultiplier * direction;
      
      if (physics.isDrifting && turnDirection !== 0) {
        physics.speed *= 0.998;
      }
    }

    const moveDirection = new THREE.Vector3(
      Math.cos(physics.rotation),
      0,
      -Math.sin(physics.rotation)
    );

    if (physics.isDrifting && physics.driftAngle > 0) {
      const driftTurn = isTurningLeft ? 1 : isTurningRight ? -1 : 0;
      const driftDirection = new THREE.Vector3(
        Math.cos(physics.rotation + physics.driftAngle * driftTurn),
        0,
        -Math.sin(physics.rotation + physics.driftAngle * driftTurn)
      );
      moveDirection.lerp(driftDirection, physics.driftAngle);
    }

    const moveDistance = physics.speed * 0.05;
    physics.position.add(moveDirection.multiplyScalar(moveDistance));

    const leftBoundary = -TRACK_WIDTH / 2 + 1;
    const rightBoundary = TRACK_WIDTH / 2 - 1;
    
    if (physics.position.z < leftBoundary) {
      physics.position.z = leftBoundary;
      physics.speed *= 0.5;
      physics.driftAngle = 0;
      physics.isDrifting = false;
      playSound('collision');
    } else if (physics.position.z > rightBoundary) {
      physics.position.z = rightBoundary;
      physics.speed *= 0.5;
      physics.driftAngle = 0;
      physics.isDrifting = false;
      playSound('collision');
    }

    const currentX = physics.position.x;
    const nextCheckpoint = checkpointsRef.current[nextCheckpointRef.current];
    
    if (nextCheckpoint !== undefined && currentX >= nextCheckpoint) {
      nextCheckpointRef.current++;
      playSound('checkpoint');
      
      if (nextCheckpointRef.current >= checkpointsRef.current.length) {
        nextCheckpointRef.current = 0;
        currentLapRef.current++;
        
        if (currentLapRef.current > TOTAL_LAPS) {
          return true;
        }
        lapStartTimeRef.current = performance.now();
      }
    }

    const trackStart = -TRACK_LENGTH / 2;
    const trackEnd = TRACK_LENGTH / 2;
    
    if (physics.position.x < trackStart + 2) {
      physics.position.x = trackStart + 2;
      physics.speed *= 0.3;
      playSound('collision');
    } else if (physics.position.x > trackEnd - 2) {
      physics.position.x = trackEnd - 2;
      physics.speed *= 0.3;
      playSound('collision');
    }

    vehicle.position.copy(physics.position);
    vehicle.rotation.y = physics.rotation;

    statsDisplayRef.current = {
      speed: physics.speed,
      isDrifting: physics.isDrifting,
      isBoosting: physics.isBoosting,
      boostFuel: physics.boostFuel,
      lapTime: (performance.now() - lapStartTimeRef.current) / 1000,
      totalTime: totalTimeRef.current,
      currentLap: currentLapRef.current,
    };

    playEngineSound(physics.speed);

    return false;
  }, [state.currentVehicle, playSound, playEngineSound]);

  const animate = useCallback((time: number) => {
    if (!sceneRef.current || !cameraRef.current || !rendererRef.current) return;

    if (isPausedRef.current) {
      animationRef.current = requestAnimationFrame(animate);
      return;
    }

    const deltaTime = Math.min((time - lastTimeRef.current) / 1000, 0.1);
    lastTimeRef.current = time;

    if (state.gameState === 'playing') {
      totalTimeRef.current += deltaTime;
    }

    const isGameOver = updateVehiclePhysics(deltaTime);
    updateCamera(state.config.cameraView);

    if (isGameOver) {
      const finalTime = totalTimeRef.current;
      
      dispatch({
        type: 'UPDATE_STATS',
        payload: {
          totalTime: finalTime,
          lapTime: statsDisplayRef.current.lapTime,
          currentLap: currentLapRef.current - 1,
          currentSpeed: statsDisplayRef.current.speed,
          isDrifting: statsDisplayRef.current.isDrifting,
          isBoosting: statsDisplayRef.current.isBoosting,
        },
      });

      if (state.currentLevel) {
        dispatch({
          type: 'UPDATE_BEST_TIME',
          payload: {
            levelId: state.currentLevel.id,
            time: finalTime,
          },
        });
      }

      if (finalTime < (state.currentLevel?.targetTime || 999)) {
        dispatch({ type: 'SET_GAME_STATE', payload: 'victory' });
      } else {
        dispatch({ type: 'SET_GAME_STATE', payload: 'gameOver' });
      }
      return;
    }

    rendererRef.current.render(sceneRef.current, cameraRef.current);
    animationRef.current = requestAnimationFrame(animate);
  }, [state.gameState, state.config.cameraView, state.currentLevel, updateVehiclePhysics, updateCamera, dispatch]);

  useEffect(() => {
    initAudio();
  }, [initAudio]);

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

    vehiclePhysicsRef.current = {
      position: new THREE.Vector3(-TRACK_LENGTH / 2 + 10, 0.5, 0),
      rotation: 0,
      speed: 0,
      maxSpeed: 80,
      acceleration: 0.3,
      deceleration: 0.15,
      turnSpeed: 0.03,
      driftAngle: 0,
      boostFuel: 100,
      isDrifting: false,
      isBoosting: false,
    };

    currentLapRef.current = 1;
    nextCheckpointRef.current = 0;
    totalTimeRef.current = 0;
    lapStartTimeRef.current = performance.now();
    lastTimeRef.current = performance.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      const gameKeys = [
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'KeyW', 'KeyA', 'KeyS', 'KeyD',
        'Space', 'ShiftLeft', 'ShiftRight', 'KeyC'
      ];
      
      if (gameKeys.includes(e.code)) {
        e.preventDefault();
      }
      
      keysRef.current[e.code] = true;
      resumeAudio();
      
      if (e.code === 'Escape') {
        if (state.gameState === 'playing') {
          isPausedRef.current = true;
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

    isPausedRef.current = false;
    animationRef.current = requestAnimationFrame(animate);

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

      if (engineOscillatorRef.current) {
        engineOscillatorRef.current.stop();
        engineOscillatorRef.current.disconnect();
        engineOscillatorRef.current = null;
      }
      if (engineGainRef.current) {
        engineGainRef.current.disconnect();
        engineGainRef.current = null;
      }
    };
  }, [animate, createEnvironment, createTrack, createVehicle, pauseGame, dispatch, state.gameState, state.config.cameraView, state.currentVehicle, initAudio, resumeAudio]);

  useEffect(() => {
    isPausedRef.current = state.gameState === 'paused';
  }, [state.gameState]);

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

  const stats = statsDisplayRef.current;

  return (
    <div className="game-scene">
      <div ref={containerRef} className="canvas-container" />
      
      {state.gameState === 'playing' && (
        <div className="game-hud">
          <div className="hud-top">
            <div className="hud-item">
              <span className="hud-label">LAP</span>
              <span className="hud-value">{Math.min(stats.currentLap, TOTAL_LAPS)}/{TOTAL_LAPS}</span>
            </div>
            <div className="hud-item">
              <span className="hud-label">TIME</span>
              <span className="hud-value">{formatTime(stats.totalTime)}</span>
            </div>
            <div className="hud-item">
              <span className="hud-label">LAP TIME</span>
              <span className="hud-value">{formatTime(stats.lapTime)}</span>
            </div>
          </div>

          <div className="hud-center">
            <div className="speed-display">
              <span className="speed-value">{Math.round(Math.abs(stats.speed))}</span>
              <span className="speed-unit">KM/H</span>
            </div>
            
            {stats.isDrifting && (
              <div className="drift-indicator">
                <span>DRIFTING!</span>
              </div>
            )}
            
            {stats.isBoosting && (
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
                  style={{ width: `${Math.max(0, stats.boostFuel)}%` }}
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
