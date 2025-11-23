
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, Float, OrthographicCamera, RoundedBox, Stars, Trail } from '@react-three/drei';
import * as THREE from 'three';
import { Language } from '../types';
import { Layers, Trophy, RotateCcw, Play, Zap, Box } from 'lucide-react';

interface PizzaStackerProps {
  onGameOver: (score: number) => void;
  language: Language;
  autoStart?: boolean;
}

// ... (Keep Constants, Types, and 3D Components) ...
// --- CONSTANTS ---
const BOX_HEIGHT = 1;
const MOVE_SPEED_BASE = 0.15;
const PERFECT_TOLERANCE = 0.2;
const COLORS = ['#ec4899', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b'];

// --- TYPES ---
interface BoxState {
  id: number;
  pos: [number, number, number];
  size: [number, number]; // width, depth
  color: string;
}

interface DebrisState {
  id: number;
  pos: [number, number, number];
  size: [number, number];
  color: string;
  vel: [number, number, number];
  rotVel: [number, number, number];
}

// --- 3D COMPONENTS ---

const Background = ({ score }: { score: number }) => {
    const { scene } = useThree();
    useFrame(() => {
        // Dynamic background based on height
        const h = Math.min(score / 50, 1);
        const c1 = new THREE.Color('#0f172a'); // Slate 900
        const c2 = new THREE.Color('#000000'); // Space
        scene.background = c1.lerp(c2, h);
    });
    return <Stars radius={100} depth={50} count={1000} factor={4} saturation={0} fade speed={1} />;
};

const StackBox = ({ position, size, color, isTop }: { position: [number, number, number], size: [number, number], color: string, isTop?: boolean }) => {
    return (
        <group position={position}>
            <RoundedBox args={[size[0], BOX_HEIGHT, size[1]]} radius={0.05} smoothness={4}>
                <meshStandardMaterial 
                    color={color} 
                    roughness={0.2} 
                    metalness={0.1}
                    emissive={color}
                    emissiveIntensity={isTop ? 0.5 : 0}
                />
            </RoundedBox>
            {/* Neon Edge */}
            <mesh position={[0, 0, 0]}>
                <boxGeometry args={[size[0] + 0.05, BOX_HEIGHT - 0.1, size[1] + 0.05]} />
                <meshBasicMaterial color={color} wireframe />
            </mesh>
            {/* Pizza Logo on Top if visible */}
            {isTop && (
                <mesh position={[0, BOX_HEIGHT/2 + 0.01, 0]} rotation={[-Math.PI/2, 0, 0]}>
                    <planeGeometry args={[size[0]*0.6, size[1]*0.6]} />
                    <meshBasicMaterial color="white" opacity={0.3} transparent />
                </mesh>
            )}
        </group>
    );
};

const FallingDebris = ({ data }: { data: DebrisState }) => {
    const ref = useRef<THREE.Group>(null);
    
    useFrame((state, delta) => {
        if (!ref.current) return;
        // Physics
        ref.current.position.x += data.vel[0] * delta * 60;
        ref.current.position.y += data.vel[1] * delta * 60;
        ref.current.position.z += data.vel[2] * delta * 60;
        
        ref.current.rotation.x += data.rotVel[0] * delta * 60;
        ref.current.rotation.z += data.rotVel[2] * delta * 60;
        
        // Gravity
        data.vel[1] -= 0.02 * delta * 60;
    });

    return (
        <group ref={ref} position={data.pos}>
            <mesh>
                <boxGeometry args={[data.size[0], BOX_HEIGHT, data.size[1]]} />
                <meshStandardMaterial color={data.color} transparent opacity={0.8} />
            </mesh>
        </group>
    );
};

const MovingPiece = ({ position, size, color }: { position: [number, number, number], size: [number, number], color: string }) => {
    return (
        <group position={position}>
            <RoundedBox args={[size[0], BOX_HEIGHT, size[1]]} radius={0.05} smoothness={4}>
                <meshStandardMaterial color={color} emissive="white" emissiveIntensity={0.5} toneMapped={false} />
            </RoundedBox>
            <pointLight position={[0, 1, 0]} distance={3} intensity={2} color={color} />
        </group>
    );
};

const BasePlatform = () => {
    return (
        <group position={[0, -2, 0]}>
            {/* Drone Body */}
            <mesh receiveShadow>
                <cylinderGeometry args={[4, 4, 1, 32]} />
                <meshStandardMaterial color="#333" />
            </mesh>
            {/* Propellers */}
            {[1, -1].map(x => [1, -1].map(z => (
                <group key={`${x}-${z}`} position={[x*2.5, 0, z*2.5]}>
                    <mesh>
                        <cylinderGeometry args={[0.2, 0.2, 0.5]} />
                        <meshStandardMaterial color="#555" />
                    </mesh>
                    <mesh position={[0, 0.3, 0]} rotation={[0, Date.now(), 0]}>
                        <boxGeometry args={[3, 0.05, 0.2]} />
                        <meshBasicMaterial color="#00ffcc" transparent opacity={0.5} />
                    </mesh>
                </group>
            )))}
            {/* Hover Animation */}
            <Float speed={2} rotationIntensity={0.1} floatIntensity={0.5}>
                <group position={[0, 2, 0]}>
                    {/* Pad */}
                    <mesh receiveShadow>
                        <boxGeometry args={[3.5, 0.5, 3.5]} />
                        <meshStandardMaterial color="#111" />
                    </mesh>
                    <mesh position={[0, 0.26, 0]} rotation={[-Math.PI/2, 0, 0]}>
                        <planeGeometry args={[3, 3]} />
                        <meshBasicMaterial color="#ec4899" />
                    </mesh>
                </group>
            </Float>
        </group>
    )
}

const GameScene = ({ 
    isPlaying, 
    stack, 
    debris, 
    activeBox, 
    cameraTargetY 
}: {
    isPlaying: boolean,
    stack: BoxState[],
    debris: DebrisState[],
    activeBox: { pos: number, axis: 'x'|'z', size: [number, number], level: number },
    cameraTargetY: number
}) => {
    const { camera } = useThree();
    
    useFrame((state, delta) => {
        // Smooth Camera Follow
        const currentY = camera.position.y;
        const targetY = 15 + cameraTargetY;
        const nextY = THREE.MathUtils.lerp(currentY, targetY, delta * 2);
        
        camera.position.set(20, nextY, 20);
        camera.lookAt(0, cameraTargetY, 0);
    });

    // Safe access to last stack item
    const lastBox = stack.length > 0 ? stack[stack.length - 1] : { pos: [0, 0, 0] as [number, number, number] };

    // Calculate active box 3D position
    const activePos: [number, number, number] = activeBox.axis === 'x' 
        ? [activeBox.pos, activeBox.level * BOX_HEIGHT, lastBox.pos[2]]
        : [lastBox.pos[0], activeBox.level * BOX_HEIGHT, activeBox.pos];

    return (
        <>
            <ambientLight intensity={0.4} />
            <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
            <pointLight position={[-10, 5, -10]} intensity={0.5} color="blue" />
            
            <Background score={stack.length} />
            
            <BasePlatform />

            {stack.map((box, i) => (
                <StackBox 
                    key={box.id} 
                    position={box.pos} 
                    size={box.size} 
                    color={box.color} 
                    isTop={i === stack.length - 1}
                />
            ))}

            {debris.map(d => (
                <FallingDebris key={d.id} data={d} />
            ))}

            {isPlaying && (
                <MovingPiece 
                    position={activePos} 
                    size={activeBox.size} 
                    color={COLORS[activeBox.level % COLORS.length]} 
                />
            )}
        </>
    );
};

const PizzaStacker: React.FC<PizzaStackerProps> = ({ onGameOver, language, autoStart }) => {
    // Game State
    const [gameState, setGameState] = useState<'start' | 'playing' | 'gameover'>('start');
    const [stack, setStack] = useState<BoxState[]>([]);
    const [debris, setDebris] = useState<DebrisState[]>([]);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    
    // Active Piece State (Controlled by animation loop)
    const [activeBox, setActiveBox] = useState({
        pos: 0,
        direction: 1,
        speed: 0.15,
        axis: 'x' as 'x' | 'z',
        size: [3, 3] as [number, number],
        level: 1
    });

    // Refs for Loop
    const reqRef = useRef<number>(0);
    const lastTimeRef = useRef<number>(0);
    
    // Translations
    const t = {
        title: 'ЛюблюPizza',
        start: language === 'ru' ? 'НАЧАТЬ' : 'START',
        score: language === 'ru' ? 'СЧЕТ' : 'SCORE',
        perfect: language === 'ru' ? 'ИДЕАЛЬНО!' : 'PERFECT!',
        combo: language === 'ru' ? 'КОМБО' : 'COMBO',
        gameover: language === 'ru' ? 'ИГРА ОКОНЧЕНА' : 'GAME OVER',
        claim: language === 'ru' ? 'ЗАБРАТЬ' : 'CLAIM',
        restart: language === 'ru' ? 'ЗАНОВО' : 'RESTART',
    };

    const startGame = () => {
        setStack([{ id: 0, pos: [0, 0, 0], size: [3, 3], color: '#ec4899' }]);
        setDebris([]);
        setScore(0);
        setCombo(0);
        setActiveBox({
            pos: -5,
            direction: 1,
            speed: MOVE_SPEED_BASE,
            axis: 'x',
            size: [3, 3],
            level: 1
        });
        setGameState('playing');
        lastTimeRef.current = Date.now();
        cancelAnimationFrame(reqRef.current);
        animate();
    };

    // Auto Start
    useEffect(() => {
        if (autoStart && gameState === 'start') {
            startGame();
        }
    }, [autoStart]);

    const animate = () => {
        const now = Date.now();
        const delta = (now - lastTimeRef.current) / 16; // Normalize to ~60fps
        lastTimeRef.current = now;

        setActiveBox(prev => {
            let nextPos = prev.pos + (prev.speed * prev.direction * delta);
            // Bounce logic (range +/- 4)
            if (nextPos > 4.5) { nextPos = 4.5; prev.direction = -1; }
            if (nextPos < -4.5) { nextPos = -4.5; prev.direction = 1; }
            return { ...prev, pos: nextPos };
        });

        reqRef.current = requestAnimationFrame(animate);
    };

    const handlePlace = () => {
        if (gameState !== 'playing') return;

        const topBox = stack[stack.length - 1];
        const currentPos = activeBox.pos;
        const isX = activeBox.axis === 'x';
        
        // Calculate delta: center of moving box relative to center of top box
        // topBox center on relevant axis
        const center = isX ? topBox.pos[0] : topBox.pos[2];
        const delta = currentPos - center;
        const absDelta = Math.abs(delta);
        
        // Dimension relevant to the axis
        const dimIndex = isX ? 0 : 1;
        const currentSize = activeBox.size[dimIndex];

        if (absDelta >= currentSize) {
            // MISSED COMPLETELY
            gameOver();
            return;
        }

        let newSize = [...activeBox.size] as [number, number];
        let newPos = [...topBox.pos] as [number, number, number];
        newPos[1] = activeBox.level * BOX_HEIGHT; // Y is always level up

        let debrisData: DebrisState | null = null;

        if (absDelta < PERFECT_TOLERANCE) {
            // PERFECT HIT
            setCombo(c => c + 1);
            setScore(s => s + 10 + (combo + 1) * 5);
            // Snap position to center
            newPos[isX ? 0 : 2] = center;
            // Reward: Slight size increase if not max? (Or just don't shrink)
        } else {
            // CUT
            setCombo(0);
            setScore(s => s + 10);
            
            // New width is overlap
            const overlap = currentSize - absDelta;
            newSize[dimIndex] = overlap;
            
            // New Center is shifted
            const shift = delta / 2;
            newPos[isX ? 0 : 2] = center + shift;

            // Debris
            const debrisSize = [...activeBox.size] as [number, number];
            debrisSize[dimIndex] = absDelta;
            
            const debrisPos = [...newPos] as [number, number, number];
            // Debris is on the side of the delta
            // If delta > 0 (current is to the right/front), debris is further right/front
            // Center of debris = NewCenter + (Overlap/2) + (Debris/2) * sign
            const sign = Math.sign(delta);
            const debrisShift = (overlap / 2 + absDelta / 2) * sign;
            debrisPos[isX ? 0 : 2] = newPos[isX ? 0 : 2] + debrisShift;

            debrisData = {
                id: Date.now(),
                pos: debrisPos,
                size: debrisSize,
                color: '#ef4444', // Red for waste
                vel: [isX ? sign * 0.1 : 0, 0, isX ? 0 : sign * 0.1],
                rotVel: [Math.random()*0.1, Math.random()*0.1, Math.random()*0.1]
            };
        }

        // Update State
        const nextColor = COLORS[(stack.length) % COLORS.length];
        
        setStack(prev => [...prev, {
            id: Date.now(),
            pos: newPos,
            size: newSize,
            color: nextColor
        }]);

        if (debrisData) {
            setDebris(prev => [...prev, debrisData!]);
        }

        // Next Level Setup
        const nextLevel = activeBox.level + 1;
        const nextSpeed = Math.min(0.15 + (nextLevel * 0.005), 0.4); // Cap speed
        
        setActiveBox({
            pos: -5, // Reset to side
            direction: 1,
            speed: nextSpeed,
            axis: isX ? 'z' : 'x',
            size: newSize,
            level: nextLevel
        });
    };

    const gameOver = () => {
        setGameState('gameover');
        cancelAnimationFrame(reqRef.current);
    };

    useEffect(() => {
        return () => cancelAnimationFrame(reqRef.current);
    }, []);

    return (
        <div className="w-full h-[600px] relative bg-gray-950 rounded-3xl overflow-hidden border-4 border-pink-500 shadow-2xl select-none">
            
            {/* 3D Canvas */}
            <div className="absolute inset-0 cursor-pointer" onPointerDown={handlePlace}>
                <Canvas shadows orthographic camera={{ position: [20, 20, 20], zoom: 40, near: -50, far: 200 }}>
                    <GameScene 
                        isPlaying={gameState === 'playing'}
                        stack={stack}
                        debris={debris}
                        activeBox={activeBox}
                        cameraTargetY={stack.length * BOX_HEIGHT}
                    />
                </Canvas>
            </div>

            {/* HUD */}
            <div className="absolute top-6 left-6 flex items-center gap-4 pointer-events-none">
                <h3 className="text-3xl font-black italic text-white drop-shadow-[0_0_10px_rgba(236,72,153,0.8)] neon-text">
                    Люблю<span className="text-pink-500">Pizza</span>
                </h3>
                <div className="bg-pink-600/20 border border-pink-500/50 px-3 py-1 rounded-lg text-pink-400 font-mono font-bold text-xl flex items-center gap-2">
                    <Trophy className="w-5 h-5" /> {score}
                </div>
                {combo > 1 && (
                    <div className="bg-yellow-500/20 border border-yellow-500/50 px-3 py-1 rounded-lg text-yellow-400 font-mono font-bold text-xl flex items-center gap-2 animate-bounce">
                        <Zap className="w-5 h-5" /> {t.combo} x{combo}
                    </div>
                )}
            </div>

            {/* PERFECT EFFECT TEXT */}
            {combo > 0 && gameState === 'playing' && (
                <div key={stack.length} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none animate-[ping_0.5s_ease-out] opacity-0">
                    <div className="text-6xl font-black text-white stroke-black">{t.perfect}</div>
                </div>
            )}

            {/* START SCREEN */}
            {gameState === 'start' && (
                <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-auto z-10 animate-in zoom-in duration-300">
                    <Box className="w-24 h-24 text-pink-500 mb-6 animate-bounce" />
                    <h1 className="text-6xl font-black text-white italic mb-8">
                        Люблю<span className="text-pink-500">Pizza</span>
                    </h1>
                    <button 
                        onClick={startGame}
                        className="px-12 py-5 bg-white text-black font-black text-2xl rounded-full hover:scale-110 hover:bg-pink-400 hover:text-white transition-all shadow-[0_0_40px_rgba(255,255,255,0.4)] flex items-center gap-3"
                    >
                        <Play className="fill-current w-6 h-6" /> {t.start}
                    </button>
                </div>
            )}

            {/* GAME OVER */}
            {gameState === 'gameover' && (
                <div className="absolute inset-0 bg-red-900/80 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto z-10 animate-in zoom-in duration-300">
                    <h2 className="text-5xl font-black text-white mb-2">{t.gameover}</h2>
                    <p className="text-pink-200 font-mono text-2xl mb-8">{t.score}: {score}</p>
                    
                    <div className="flex gap-4">
                        <button 
                            onClick={() => onGameOver(Math.floor(score))}
                            className="px-8 py-4 bg-yellow-500 text-black font-bold rounded-full hover:scale-105 transition-transform shadow-lg"
                        >
                            {t.claim}
                        </button>
                        <button 
                            onClick={startGame}
                            className="px-8 py-4 bg-white text-red-900 font-bold rounded-full hover:bg-gray-200 transition-colors flex items-center gap-2"
                        >
                            <RotateCcw className="w-5 h-5" /> {t.restart}
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
};

export default PizzaStacker;
