
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, extend } from '@react-three/fiber';
import { Text, Float, PerspectiveCamera, Stars, Trail, useTexture, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { Language } from '../types';
import { Play, Skull, Trophy, RotateCcw, Zap, Wind } from 'lucide-react';

// --- CONFIG ---
const LANES = [-2.5, 0, 2.5];
const SPEED_START = 20;
const SPEED_MAX = 60;
const JUMP_FORCE = 0.6;
const GRAVITY = 2.5;

interface PizzaRunnerProps {
  onGameOver: (score: number) => void;
  language: Language;
  isActive: boolean;
  autoStart?: boolean;
}

// ... (Keep existing sub-components: HeartShape, BrandedBackpack, SkaterCharacter, DynamicAtmosphere, RoadChunk, CyberBus, Obstacle, SideCity, GameWorld, WarpEffect) ...
// --- UTILS ---
const HeartShape = () => {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    const x = 0, y = 0;
    s.moveTo(x + 0.25, y + 0.25);
    s.bezierCurveTo(x + 0.25, y + 0.25, x + 0.20, y, x, y);
    s.bezierCurveTo(x - 0.30, y, x - 0.30, y + 0.35, x - 0.30, y + 0.35);
    s.bezierCurveTo(x - 0.30, y + 0.55, x - 0.10, y + 0.77, x + 0.25, y + 0.95);
    s.bezierCurveTo(x + 0.60, y + 0.77, x + 0.80, y + 0.55, x + 0.80, y + 0.35);
    s.bezierCurveTo(x + 0.80, y + 0.35, x + 0.80, y, x + 0.50, y);
    s.bezierCurveTo(x + 0.35, y, x + 0.25, y + 0.25, x + 0.25, y + 0.25);
    return s;
  }, []);
  return shape;
};

// --- 3D COMPONENTS ---

const BrandedBackpack = () => {
  const shape = HeartShape();
  return (
    <group position={[0, 0.5, -0.25]}>
        {/* Main Bag */}
        <mesh castShadow>
            <boxGeometry args={[0.7, 0.7, 0.3]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.2} />
        </mesh>
        {/* Straps */}
        <mesh position={[-0.2, 0, 0.16]}>
            <boxGeometry args={[0.1, 0.7, 0.05]} />
            <meshStandardMaterial color="#1f2937" />
        </mesh>
        <mesh position={[0.2, 0, 0.16]}>
            <boxGeometry args={[0.1, 0.7, 0.05]} />
            <meshStandardMaterial color="#1f2937" />
        </mesh>
        
        {/* Logo Plate */}
        <group position={[0, 0.1, -0.16]} rotation={[0, Math.PI, 0]} scale={0.5}>
            <mesh position={[0, 0, -0.01]}>
                <circleGeometry args={[0.5, 32]} />
                <meshBasicMaterial color="white" />
            </mesh>
            {/* 3D Heart Logo */}
            <mesh position={[-0.25, -0.35, 0.02]} rotation={[0, 0, 0]} scale={0.8}>
                <extrudeGeometry args={[shape, { depth: 0.05, bevelEnabled: false }]} />
                <meshBasicMaterial color="#dc2626" />
            </mesh>
        </group>
    </group>
  )
}

const SkaterCharacter = ({ lane, isJumping, speed }: { lane: number, isJumping: boolean, speed: number }) => {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const board = useRef<THREE.Group>(null);
  
  useFrame((state, delta) => {
    if (!group.current || !body.current || !board.current) return;
    
    const targetX = LANES[lane + 1];
    
    // X Movement
    group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, targetX, delta * 12);
    
    // Dynamic Tilt
    const diff = targetX - group.current.position.x;
    const tilt = -diff * 0.8; 
    const speedLean = Math.min(speed / SPEED_MAX, 1) * 0.3; // Lean forward at high speeds

    body.current.rotation.z = THREE.MathUtils.lerp(body.current.rotation.z, tilt, delta * 10);
    body.current.rotation.x = THREE.MathUtils.lerp(body.current.rotation.x, speedLean, delta * 5);
    
    board.current.rotation.z = THREE.MathUtils.lerp(board.current.rotation.z, tilt, delta * 10);
    board.current.rotation.x = isJumping ? -0.4 : 0;
  });

  return (
    <group ref={group}>
      {/* CHARACTER BODY */}
      <group ref={body} position={[0, 0.5, 0]}>
         {/* Branded Bag */}
         <BrandedBackpack />

         {/* Torso */}
         <mesh position={[0, 0.6, 0]} castShadow>
            <boxGeometry args={[0.5, 0.6, 0.3]} />
            <meshStandardMaterial color="#ffffff" />
         </mesh>
         
         {/* Head */}
         <mesh position={[0, 1.1, 0]}>
            <boxGeometry args={[0.3, 0.35, 0.3]} />
            <meshStandardMaterial color="#fca5a5" />
         </mesh>
         
         {/* Branded Cap */}
         <group position={[0, 1.25, 0]}>
             <mesh castShadow>
                <boxGeometry args={[0.32, 0.15, 0.35]} />
                <meshStandardMaterial color="#dc2626" />
             </mesh>
             <mesh position={[0, -0.05, 0.2]}>
                <boxGeometry args={[0.32, 0.05, 0.15]} />
                <meshStandardMaterial color="#dc2626" />
             </mesh>
             <mesh position={[0, 0, 0.18]} rotation={[0, 0, 0]} scale={0.15}>
                 <circleGeometry args={[0.5, 32]} />
                 <meshBasicMaterial color="white" />
             </mesh>
         </group>

         {/* Arms */}
         <mesh position={[-0.35, 0.6, 0]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[0.15, 0.5, 0.15]} />
            <meshStandardMaterial color="#fca5a5" />
         </mesh>
         <mesh position={[0.35, 0.6, 0]} rotation={[0, 0, 0.2]}>
            <boxGeometry args={[0.15, 0.5, 0.15]} />
            <meshStandardMaterial color="#fca5a5" />
         </mesh>

         {/* Jeans */}
         <mesh position={[-0.15, 0.15, 0]}>
            <boxGeometry args={[0.18, 0.4, 0.2]} />
            <meshStandardMaterial color="#1e3a8a" />
         </mesh>
         <mesh position={[0.15, 0.15, 0]}>
            <boxGeometry args={[0.18, 0.4, 0.2]} />
            <meshStandardMaterial color="#1e3a8a" />
         </mesh>
      </group>

      {/* CYBER SKATEBOARD */}
      <group ref={board} position={[0, 0.1, 0]}>
         <mesh castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.05, 1.6]} />
            <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.5} />
         </mesh>
         {/* Neon Underglow */}
         <pointLight position={[0, -0.2, 0]} distance={2} intensity={2} color="#34d399" />
         
         {/* Wheels */}
         <mesh position={[0.25, -0.05, 0.5]} rotation={[0, 0, Math.PI/2]}>
            <cylinderGeometry args={[0.08, 0.08, 0.1, 16]} />
            <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={2} />
         </mesh>
         <mesh position={[-0.25, -0.05, 0.5]} rotation={[0, 0, Math.PI/2]}>
            <cylinderGeometry args={[0.08, 0.08, 0.1, 16]} />
            <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={2} />
         </mesh>
         <mesh position={[0.25, -0.05, -0.5]} rotation={[0, 0, Math.PI/2]}>
            <cylinderGeometry args={[0.08, 0.08, 0.1, 16]} />
            <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={2} />
         </mesh>
         <mesh position={[-0.25, -0.05, -0.5]} rotation={[0, 0, Math.PI/2]}>
            <cylinderGeometry args={[0.08, 0.08, 0.1, 16]} />
            <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={2} />
         </mesh>

         {/* Trail Effect at High Speed */}
         {speed > 30 && (
             <Trail width={0.4} length={4} color="#34d399" attenuation={(t) => t * t}>
                 <mesh visible={false} />
             </Trail>
         )}
      </group>
    </group>
  );
};

const DynamicAtmosphere = ({ score }: { score: number }) => {
    useFrame((state) => {
        // 0 - 500: Sunset (Orange/Purple)
        // 500 - 1500: Night (Dark Blue/Neon)
        // 1500+: Void (Black/Cyber)
        
        let color = new THREE.Color('#1e1b4b'); // Default dark blue
        let fogColor = new THREE.Color('#312e81');

        if (score < 500) {
            // Sunset
            color.set('#4c1d95'); 
            fogColor.set('#7c3aed');
        } else if (score < 1500) {
            // Deep Night
            color.set('#0f172a');
            fogColor.set('#1e293b');
        } else {
            // Cyber Void
            color.set('#000000');
            fogColor.set('#000000');
        }

        // Smooth lerp
        state.scene.background = new THREE.Color().lerp(color, 0.05);
        if (state.scene.fog) {
            (state.scene.fog as THREE.Fog).color.lerp(fogColor, 0.05);
        }
    });
    return null;
};

const RoadChunk = ({ z, theme }: { z: number, theme: 'sunset' | 'night' | 'void' }) => {
    const stripColor = theme === 'sunset' ? '#f59e0b' : theme === 'night' ? '#3b82f6' : '#ec4899';
    
    return (
    <group position={[0, 0, z]}>
        {/* Main Road */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[12, 20]} />
            <meshStandardMaterial color="#111" roughness={0.4} metalness={0.8} />
        </mesh>
        
        {/* Neon Edges */}
        <mesh position={[-6.2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.4, 20]} />
            <meshBasicMaterial color={stripColor} toneMapped={false} />
        </mesh>
        <mesh position={[6.2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.4, 20]} />
            <meshBasicMaterial color={stripColor} toneMapped={false} />
        </mesh>

        {/* Lane Lines */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2, 0.01, 0]}>
            <planeGeometry args={[0.15, 20]} />
            <meshStandardMaterial color="#ffffff" opacity={0.3} transparent />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2, 0.01, 0]}>
            <planeGeometry args={[0.15, 20]} />
            <meshStandardMaterial color="#ffffff" opacity={0.3} transparent />
        </mesh>
    </group>
)};

const CyberBus = () => {
    return (
        <group scale={1.2}>
            {/* Main Body */}
            <mesh position={[0, 1.2, 0]} castShadow>
                <boxGeometry args={[2.2, 2.0, 5]} />
                <meshStandardMaterial color="#fbbf24" roughness={0.2} />
            </mesh>
            
            {/* Side Stripe (Neon) */}
            <mesh position={[1.11, 1.5, 0]}>
                <boxGeometry args={[0.05, 0.2, 4.8]} />
                <meshBasicMaterial color="#ef4444" toneMapped={false} />
            </mesh>
            <mesh position={[-1.11, 1.5, 0]}>
                <boxGeometry args={[0.05, 0.2, 4.8]} />
                <meshBasicMaterial color="#ef4444" toneMapped={false} />
            </mesh>

            {/* Windows (Glowing) */}
            <mesh position={[0, 1.8, 2.51]}>
                <planeGeometry args={[1.8, 0.8]} />
                <meshBasicMaterial color="#60a5fa" toneMapped={false} />
            </mesh>
            <mesh position={[1.11, 1.8, 0]} rotation={[0, Math.PI/2, 0]}>
                <planeGeometry args={[4, 0.8]} />
                <meshBasicMaterial color="#60a5fa" toneMapped={false} opacity={0.5} transparent />
            </mesh>
            <mesh position={[-1.11, 1.8, 0]} rotation={[0, -Math.PI/2, 0]}>
                <planeGeometry args={[4, 0.8]} />
                <meshBasicMaterial color="#60a5fa" toneMapped={false} opacity={0.5} transparent />
            </mesh>

            {/* Signage */}
            <Text position={[0, 2.5, 0]} fontSize={0.4} color="#ef4444" anchorX="center" anchorY="middle" rotation={[0, Math.PI, 0]}>
                PIZZA EXPRESS
            </Text>
            <Text position={[0, 2.5, 0]} fontSize={0.4} color="#ef4444" anchorX="center" anchorY="middle">
                PIZZA EXPRESS
            </Text>

            {/* Wheels */}
            <mesh position={[1.1, 0.4, 1.5]} rotation={[0, 0, Math.PI/2]}>
                <cylinderGeometry args={[0.4, 0.4, 0.4, 16]} />
                <meshStandardMaterial color="#1f2937" />
            </mesh>
            <mesh position={[-1.1, 0.4, 1.5]} rotation={[0, 0, Math.PI/2]}>
                <cylinderGeometry args={[0.4, 0.4, 0.4, 16]} />
                <meshStandardMaterial color="#1f2937" />
            </mesh>
            <mesh position={[1.1, 0.4, -1.5]} rotation={[0, 0, Math.PI/2]}>
                <cylinderGeometry args={[0.4, 0.4, 0.4, 16]} />
                <meshStandardMaterial color="#1f2937" />
            </mesh>
            <mesh position={[-1.1, 0.4, -1.5]} rotation={[0, 0, Math.PI/2]}>
                <cylinderGeometry args={[0.4, 0.4, 0.4, 16]} />
                <meshStandardMaterial color="#1f2937" />
            </mesh>
        </group>
    );
};

const Obstacle = ({ type, position }: { type: 'cone' | 'barrier' | 'pizza' | 'bus', position: [number, number, number] }) => {
    const mesh = useRef<THREE.Group>(null);
    
    useFrame((state) => {
        if (type === 'pizza' && mesh.current) {
            mesh.current.rotation.y += 0.05;
            mesh.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 5) * 0.2;
        }
    });

    return (
        <group ref={mesh} position={position}>
            {type === 'cone' && (
                <mesh position={[0, 0.4, 0]} castShadow>
                    <coneGeometry args={[0.3, 0.8, 16]} />
                    <meshStandardMaterial color="orange" />
                </mesh>
            )}
            {type === 'barrier' && (
                <group position={[0, 0.5, 0]}>
                    <RoundedBox args={[2.2, 1, 0.3]} radius={0.1}>
                        <meshStandardMaterial color="#ef4444" />
                    </RoundedBox>
                    <mesh position={[0, 0, 0.16]}>
                        <planeGeometry args={[2, 0.2]} />
                        <meshBasicMaterial color="white" />
                    </mesh>
                    <mesh position={[0, 0.3, 0.16]}>
                        <planeGeometry args={[2, 0.2]} />
                        <meshBasicMaterial color="white" />
                    </mesh>
                </group>
            )}
            {type === 'pizza' && (
                <group scale={1.2}>
                    <mesh rotation={[0.5, 0, 0]}>
                        <cylinderGeometry args={[0.5, 0.5, 0.1, 32]} />
                        <meshStandardMaterial color="#fbbf24" />
                    </mesh>
                    <mesh rotation={[0.5, 0, 0]} position={[0, 0.06, 0]}>
                        <cylinderGeometry args={[0.4, 0.4, 0.05, 32]} />
                        <meshStandardMaterial color="#ef4444" />
                    </mesh>
                    <pointLight distance={1} intensity={2} color="yellow" />
                </group>
            )}
            {type === 'bus' && (
                <CyberBus />
            )}
        </group>
    )
}

const SideCity = ({ z, score }: { z: number, score: number }) => {
    // Determine density based on score
    const isCyber = score > 500;
    const color = isCyber ? '#1e293b' : '#0f172a';
    const winColor = isCyber ? (Math.random() > 0.5 ? 'cyan' : 'magenta') : 'yellow';

    return (
        <group position={[0, 0, z]}>
            <group position={[-12, 0, 0]}>
                <mesh position={[0, 5, 0]}>
                    <boxGeometry args={[6, 10, 6]} />
                    <meshStandardMaterial color={color} />
                </mesh>
                {/* Glowing Windows */}
                {Array.from({ length: 5 }).map((_, i) => (
                    <mesh key={i} position={[3.1, i * 2 + 1, 0]}>
                        <planeGeometry args={[0.5, 1]} />
                        <meshBasicMaterial color={winColor} />
                    </mesh>
                ))}
            </group>
            <group position={[12, 0, -10]}>
                <mesh position={[0, 7, 0]}>
                    <boxGeometry args={[6, 14, 6]} />
                    <meshStandardMaterial color={color} />
                </mesh>
                {Array.from({ length: 8 }).map((_, i) => (
                    <mesh key={i} position={[-3.1, i * 1.5 + 1, 0]}>
                        <planeGeometry args={[0.5, 0.8]} />
                        <meshBasicMaterial color={winColor} />
                    </mesh>
                ))}
            </group>
        </group>
    )
}

const GameWorld = ({ isPlaying, speed, playerLane, playerY, onHit, onCollect, score }: any) => {
    const [objects, setObjects] = useState<any[]>([]);
    const spawnTimer = useRef(0);

    // Determine theme based on score
    const theme = score < 500 ? 'sunset' : score < 1500 ? 'night' : 'void';

    useFrame((state, delta) => {
        if (!isPlaying) return;

        // Move objects
        setObjects(prev => {
            const next = prev.map(obj => ({ ...obj, z: obj.z + speed * delta }));
            
            return next.filter(obj => {
                // Z-Collision Range
                // Normal objects are small (~1 unit deep). Bus is ~5 units deep.
                // Player is at z=0.
                const collisionDepth = obj.type === 'bus' ? 3 : 0.5;
                
                if (obj.active && obj.z > -collisionDepth && obj.z < collisionDepth) {
                    const objLaneX = LANES[obj.lane];
                    const playerLaneX = LANES[playerLane + 1];
                    
                    if (objLaneX === playerLaneX) {
                        if (obj.type === 'pizza') {
                            onCollect();
                            return false; 
                        } else {
                            if (playerY < 0.5) {
                                onHit(0);
                                return false;
                            }
                        }
                    }
                }
                return obj.z < 15; // cull behind camera
            });
        });

        // Spawn Logic
        spawnTimer.current -= delta;
        if (spawnTimer.current <= 0) {
            const lane = Math.floor(Math.random() * 3);
            
            let type = 'barrier';
            const r = Math.random();
            
            if (r > 0.85) type = 'pizza';
            else if (r > 0.65) type = 'cone';
            else if (r > 0.50) type = 'bus'; // 15% Chance for Bus
            else type = 'barrier';
            
            setObjects(prev => [...prev, {
                id: Math.random(),
                type,
                lane,
                z: -60, // Spawn further away
                active: true
            }]);
            
            // Dynamic spawn rate based on speed
            // Add extra delay if it was a bus to prevent overlap
            const extraDelay = type === 'bus' ? 0.5 : 0;
            spawnTimer.current = (30 / speed) + extraDelay; 
        }
    });

    return (
        <group>
            {/* Infinite Road Chunks */}
            <RoadChunk z={0} theme={theme} />
            <RoadChunk z={-20} theme={theme} />
            <RoadChunk z={-40} theme={theme} />
            <RoadChunk z={-60} theme={theme} />

            {/* Infinite City Chunks */}
            <SideCity z={0} score={score} />
            <SideCity z={-20} score={score} />
            <SideCity z={-40} score={score} />
            <SideCity z={-60} score={score} />

            {/* Game Objects */}
            {objects.map(obj => (
                <Obstacle key={obj.id} type={obj.type} position={[LANES[obj.lane], 0, obj.z]} />
            ))}
        </group>
    );
}

const WarpEffect = ({ speed }: { speed: number }) => {
    const starsRef = useRef<any>(null);
    useFrame(() => {
        if (starsRef.current) {
            // Stretch stars to simulate warp speed
            starsRef.current.rotation.z += 0.001 * speed;
        }
    });
    return (
        <Stars 
            ref={starsRef} 
            radius={50} 
            depth={50} 
            count={speed > 40 ? 2000 : 500} 
            factor={speed > 40 ? 6 : 4} 
            saturation={0} 
            fade 
            speed={speed / 10} 
        />
    );
}

// --- MAIN COMPONENT ---

const PizzaRunner: React.FC<PizzaRunnerProps> = ({ onGameOver, language, isActive, autoStart }) => {
  const [gameState, setGameState] = useState<'start' | 'playing' | 'dead'>('start');
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(SPEED_START);
  
  // Refs for physics
  const playerLaneRef = useRef(0);
  const playerYRef = useRef(0);
  const playerVelYRef = useRef(0);
  const playerGroup = useRef<THREE.Group>(null);

  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setSpeed(SPEED_START);
    playerLaneRef.current = 0;
    playerYRef.current = 0;
    playerVelYRef.current = 0;
  };

  // Auto Start Logic
  useEffect(() => {
      if (autoStart && isActive && gameState === 'start') {
          startGame();
      }
  }, [autoStart, isActive]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (gameState !== 'playing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a') playerLaneRef.current = Math.max(-1, playerLaneRef.current - 1);
      if (e.key === 'ArrowRight' || e.key === 'd') playerLaneRef.current = Math.min(1, playerLaneRef.current + 1);
      if ((e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') && playerYRef.current <= 0) {
        playerVelYRef.current = JUMP_FORCE;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [gameState]);

  const PhysicsLoop = () => {
    useFrame((state, delta) => {
        if (gameState !== 'playing') return;

        // Jump Physics
        playerYRef.current += playerVelYRef.current;
        playerVelYRef.current -= GRAVITY * 0.015;
        if (playerYRef.current < 0) {
            playerYRef.current = 0;
            playerVelYRef.current = 0;
        }

        if (playerGroup.current) {
            playerGroup.current.position.y = playerYRef.current;
        }

        setScore(s => s + 1);
        setSpeed(s => Math.min(s + delta * 0.8, SPEED_MAX)); // Accelerate faster
    });
    return null;
  };

  const t = {
      start: language === 'ru' ? 'НАЧАТЬ ГОНКУ' : 'START RACE',
      gameover: language === 'ru' ? 'АВАРИЯ!' : 'CRASHED!',
      score: language === 'ru' ? 'СЧЕТ' : 'SCORE',
      restart: language === 'ru' ? 'ЗАНОВО' : 'RESTART',
      title: 'CYBER RUSH'
  };

  return (
    <div className="w-full h-[600px] relative bg-black rounded-3xl overflow-hidden border-4 border-pink-500 shadow-[0_0_50px_rgba(236,72,153,0.4)]">
        
        <Canvas shadows camera={{ position: [0, 3, 6], fov: 60 }} dpr={[1, 2]}>
            <DynamicAtmosphere score={score} />
            
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 20, 5]} intensity={1.5} castShadow shadow-bias={-0.0001} />
            <pointLight position={[0, 2, 2]} intensity={1} color="orange" />

            <group>
                <group ref={playerGroup}>
                    <SkaterCharacter 
                        lane={playerLaneRef.current} 
                        isJumping={playerYRef.current > 0}
                        speed={speed}
                    />
                </group>

                <GameWorld 
                    isPlaying={gameState === 'playing'} 
                    speed={speed}
                    playerLane={playerLaneRef.current}
                    playerY={playerYRef.current}
                    score={score}
                    onHit={() => { setGameState('dead'); onGameOver(Math.floor(score/10)); }}
                    onCollect={() => setScore(s => s + 500)}
                />
            </group>

            <PhysicsLoop />
            <WarpEffect speed={speed} />
        </Canvas>

        {/* --- UI OVERLAY --- */}
        <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between">
            {/* HUD */}
            <div className="flex justify-between items-start">
                <div>
                    <h3 className="text-3xl font-black italic text-white drop-shadow-[0_0_10px_rgba(236,72,153,0.8)]">{t.title}</h3>
                    <div className="flex items-center gap-2 text-pink-400 font-mono text-xs tracking-widest">
                        <Wind className="w-3 h-3" /> {Math.floor(speed * 3)} KM/H
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-xs font-bold text-yellow-400 uppercase tracking-widest">{t.score}</div>
                    <div className="text-5xl font-black text-white font-mono drop-shadow-md">{score}</div>
                </div>
            </div>

            {/* CONTROLS (Touch Zones) */}
            {gameState === 'playing' && (
                <div className="grid grid-cols-2 gap-4 pointer-events-auto h-48">
                    <div 
                        className="active:bg-white/10 transition-colors rounded-2xl"
                        onPointerDown={() => playerLaneRef.current = Math.max(-1, playerLaneRef.current - 1)}
                    ></div>
                    <div 
                        className="active:bg-white/10 transition-colors rounded-2xl"
                        onPointerDown={() => playerLaneRef.current = Math.min(1, playerLaneRef.current + 1)}
                    ></div>
                    {/* Jump Zone Bottom Center */}
                    <div 
                        className="absolute bottom-4 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full border-2 border-white/20 active:bg-white/20 flex items-center justify-center"
                        onPointerDown={() => { if(playerYRef.current <= 0) playerVelYRef.current = JUMP_FORCE; }}
                    >
                        <Zap className="w-8 h-8 text-white opacity-50" />
                    </div>
                </div>
            )}

            {/* START SCREEN */}
            {gameState === 'start' && (
                <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-auto z-20">
                    <div className="relative">
                        <div className="absolute inset-0 bg-pink-500 blur-3xl opacity-20 animate-pulse"></div>
                        <Zap className="w-24 h-24 text-yellow-400 relative z-10 mb-6 drop-shadow-[0_0_20px_rgba(250,204,21,0.8)]" />
                    </div>
                    <h1 className="text-6xl font-black text-white italic tracking-tighter mb-8 text-center leading-none">
                        CYBER<br/><span className="text-pink-500">DELIVERY</span>
                    </h1>
                    <button 
                        onClick={startGame}
                        className="px-12 py-5 bg-white text-black font-black text-2xl rounded-full hover:scale-110 hover:bg-pink-400 hover:text-white transition-all flex items-center gap-3 shadow-[0_0_40px_rgba(255,255,255,0.4)]"
                    >
                        <Play className="fill-current w-6 h-6" /> {t.start}
                    </button>
                </div>
            )}

            {/* GAME OVER */}
            {gameState === 'dead' && (
                <div className="absolute inset-0 bg-red-900/80 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto z-20 animate-in zoom-in duration-300">
                    <Skull className="w-24 h-24 text-white mb-4 animate-pulse" />
                    <h2 className="text-6xl font-black text-white mb-2">{t.gameover}</h2>
                    <div className="text-pink-200 font-mono text-xl mb-8">SCORE: {score}</div>
                    <button 
                        onClick={startGame}
                        className="px-10 py-4 bg-white text-red-900 font-bold text-xl rounded-full hover:bg-gray-200 transition-colors flex items-center gap-2"
                    >
                        <RotateCcw className="w-6 h-6" /> {t.restart}
                    </button>
                </div>
            )}
        </div>

    </div>
  );
};

export default PizzaRunner;
