
import React, { useState, useRef, useMemo, Suspense, useEffect } from 'react';
import { Canvas, useFrame, ThreeEvent, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Float, Tube, Text, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { Language } from '../types';
import { ArrowLeft, Zap, Star, Trash2, Camera, Download, Loader2 } from 'lucide-react';

interface SeasonalEventProps {
  language: Language;
  userPoints: number;
  onPurchase: (cost: number, itemName: string) => void;
  onBack: () => void;
}

// --- DATA CONFIG ---
const ORNAMENTS = [
    { id: 'red_gold', name: { ru: 'Красный Шар', en: 'Red Gold' }, color: '#ef4444', type: 'striped' },
    { id: 'blue_silver', name: { ru: 'Синий Иней', en: 'Blue Frost' }, color: '#3b82f6', type: 'sphere' },
    { id: 'gold_gem', name: { ru: 'Золотой Ромб', en: 'Gold Gem' }, color: '#fbbf24', type: 'diamond' },
    { id: 'purple_star', name: { ru: 'Неон Звезда', en: 'Neon Star' }, color: '#d946ef', type: 'star' },
    { id: 'pizza_slice', name: { ru: 'Слайс Пиццы', en: 'Pizza Slice' }, color: '#f97316', type: 'pizza' },
    { id: 'bell', name: { ru: 'Колокольчик', en: 'Golden Bell' }, color: '#fbbf24', type: 'bell' },
    { id: 'gift', name: { ru: 'Подарок', en: 'Gift Box' }, color: '#ec4899', type: 'gift' },
    { id: 'cane', name: { ru: 'Леденец', en: 'Candy Cane' }, color: '#ef4444', type: 'cane' },
    { id: 'icicle', name: { ru: 'Сосулька', en: 'Icicle' }, color: '#a5f3fc', type: 'icicle' },
];

const GARLANDS = [
    { id: 'classic', name: { ru: 'Теплая', en: 'Warm' }, colors: ['#ffaa00', '#ff5500'], intensity: 2 },
    { id: 'cyber', name: { ru: 'Кибер', en: 'Cyber' }, colors: ['#00ffff', '#ff00ff'], intensity: 3 },
    { id: 'multi', name: { ru: 'Мульти', en: 'Multi' }, colors: ['#ff0000', '#00ff00', '#0000ff', '#ffff00'], intensity: 2 },
    { id: 'gold', name: { ru: 'Золото', en: 'Gold' }, colors: ['#fbbf24', '#d97706', '#fcd34d'], intensity: 2.5 },
    { id: 'ice', name: { ru: 'Лед', en: 'Ice' }, colors: ['#bae6fd', '#ffffff', '#38bdf8'], intensity: 3 },
    { id: 'candy', name: { ru: 'Леденец', en: 'Candy' }, colors: ['#ef4444', '#ffffff'], intensity: 2 },
    { id: 'pink', name: { ru: 'Неон Пинк', en: 'Neon Pink' }, colors: ['#ec4899', '#f472b6', '#be185d'], intensity: 3 },
];

const TOPPERS = [
    { id: 'star', name: { ru: 'Звезда', en: 'Star' }, color: '#fbbf24' },
    { id: 'snowflake', name: { ru: 'Снежинка', en: 'Snowflake' }, color: '#bae6fd' },
    { id: 'heart', name: { ru: 'Сердце', en: 'Heart' }, color: '#ef4444' },
];

// --- OPTIMIZED ASSETS (SHARED GLOBALLY) ---
// Creating geometries/materials once to prevent memory leaks and lag
const capGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.15, 8);
const capMat = new THREE.MeshStandardMaterial({ color: "#d4d4d4", metalness: 0.8, roughness: 0.2 });
const sphereGeo = new THREE.SphereGeometry(0.45, 16, 16);
const diamondGeo = new THREE.OctahedronGeometry(0.45, 0);
const bellBodyGeo = new THREE.CylinderGeometry(0.1, 0.4, 0.6, 16);
const bellRimGeo = new THREE.TorusGeometry(0.4, 0.05, 8, 16);
const boxGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
const ribbonVGeo = new THREE.BoxGeometry(0.62, 0.62, 0.15);
const ribbonHGeo = new THREE.BoxGeometry(0.15, 0.62, 0.62);
const ribbonMat = new THREE.MeshStandardMaterial({ color: "#fff" });
const icicleGeo = new THREE.ConeGeometry(0.15, 1.2, 6);
const icicleMat = new THREE.MeshPhysicalMaterial({ color: "#a5f3fc", transmission: 0.9, opacity: 0.9, transparent: true, roughness: 0.1, thickness: 1 });

// Material Cache
const materialCache: Record<string, THREE.MeshPhysicalMaterial> = {};

const getMaterial = (color: string) => {
    if (!materialCache[color]) {
        materialCache[color] = new THREE.MeshPhysicalMaterial({
            color: color,
            roughness: 0.2,
            metalness: 0.1,
            clearcoat: 1
        });
    }
    return materialCache[color];
};

const DetailedOrnament = React.memo(({ type, color }: { type: string, color: string }) => {
    const material = getMaterial(color);

    // Custom Geometries
    if (type === 'pizza') {
        return (
            <group rotation={[0, 0, 0]} scale={0.8}>
                <mesh geometry={capGeo} material={capMat} position={[0, 0.55, 0]} />
                <mesh rotation={[0, Math.PI/6, 0]}>
                    <cylinderGeometry args={[0.4, 0.4, 0.1, 3]} />
                    <meshStandardMaterial color="#fbbf24" />
                </mesh>
                <mesh position={[0, 0, -0.25]} rotation={[0, 0, Math.PI/2]}>
                    <cylinderGeometry args={[0.06, 0.06, 0.7, 8]} />
                    <meshStandardMaterial color="#d97706" />
                </mesh>
                <mesh position={[0.1, 0.06, 0]}>
                    <cylinderGeometry args={[0.08, 0.08, 0.02, 8]} />
                    <meshStandardMaterial color="#ef4444" />
                </mesh>
            </group>
        );
    }

    if (type === 'bell') {
        return (
            <group>
                <mesh geometry={capGeo} material={capMat} position={[0, 0.5, 0]} />
                <mesh geometry={bellBodyGeo} material={material} />
                <mesh position={[0, -0.3, 0]} geometry={bellRimGeo} material={material} />
                <mesh position={[0, -0.3, 0]}>
                    <sphereGeometry args={[0.15, 8, 8]} />
                    <meshStandardMaterial color="#d4af37" />
                </mesh>
            </group>
        );
    }

    if (type === 'gift') {
        return (
            <group>
                <mesh geometry={capGeo} material={capMat} position={[0, 0.5, 0]} />
                <mesh geometry={boxGeo} material={material} />
                <mesh geometry={ribbonVGeo} material={ribbonMat} />
                <mesh geometry={ribbonHGeo} material={ribbonMat} />
            </group>
        );
    }

    if (type === 'cane') {
        return (
            <group position={[0, -0.2, 0]}>
                <mesh geometry={capGeo} material={capMat} position={[0, 0.7, 0]} />
                <mesh position={[0, 0, 0]}>
                    <cylinderGeometry args={[0.08, 0.08, 0.8, 8]} />
                    <meshStandardMaterial color="white" />
                </mesh>
                <mesh position={[0.15, 0.4, 0]} rotation={[0, 0, Math.PI]}>
                    <torusGeometry args={[0.15, 0.08, 8, 16, Math.PI]} />
                    <meshStandardMaterial color="white" />
                </mesh>
                <mesh position={[0, 0.2, 0]} rotation={[0.2, 0, 0]}>
                    <torusGeometry args={[0.085, 0.02, 8, 16]} />
                    <meshStandardMaterial color="red" />
                </mesh>
            </group>
        );
    }

    if (type === 'icicle') {
        return (
            <group>
                <mesh geometry={capGeo} material={capMat} position={[0, 0.5, 0]} />
                <mesh position={[0, -0.2, 0]} geometry={icicleGeo} material={icicleMat} />
            </group>
        );
    }

    return (
        <group>
            <mesh geometry={capGeo} material={capMat} position={[0, 0.45, 0]} />
            {type === 'diamond' ? (
                <mesh geometry={diamondGeo} material={material} />
            ) : type === 'star' ? (
                <mesh>
                    <icosahedronGeometry args={[0.45, 0]} />
                    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} wireframe />
                </mesh>
            ) : (
                <mesh geometry={sphereGeo} material={material} />
            )}
        </group>
    );
});

const BrandedHouse = React.memo(({ position, rotation }: { position: [number, number, number], rotation: [number, number, number] }) => {
    return (
        <group position={position} rotation={rotation}>
            <mesh position={[0, 1.2, 0]}>
                <boxGeometry args={[3, 2.4, 2.5]} />
                <meshStandardMaterial color="#4e342e" roughness={0.9} />
            </mesh>
            <mesh position={[-0.8, 1.2, 1.3]}>
                <planeGeometry args={[0.8, 0.8]} />
                <meshBasicMaterial color="#fef3c7" toneMapped={false} />
            </mesh>
            <mesh position={[0.8, 1.2, 1.3]}>
                <planeGeometry args={[0.8, 0.8]} />
                <meshBasicMaterial color="#fef3c7" toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.9, 1.3]}>
                <planeGeometry args={[0.8, 1.8]} />
                <meshStandardMaterial color="#3e2723" />
            </mesh>
            <mesh position={[0, 2.8, 0]} rotation={[0, Math.PI/4, 0]}>
                <coneGeometry args={[2.8, 1.8, 4]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.2} />
            </mesh>
            <group position={[0, 4.2, 0]}>
                <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
                    <Text position={[0, 0.3, 0]} fontSize={0.35} color="#ef4444" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#fff">
                        ЛюблюPizza
                    </Text>
                    <Text position={[0, -0.2, 0]} fontSize={0.5} color="#ef4444">♥</Text>
                </Float>
                <pointLight distance={3} intensity={1} color="#ef4444" />
            </group>
        </group>
    )
});

const StreetLamp = React.memo(({ position }: { position: [number, number, number] }) => {
    return (
        <group position={position}>
            <mesh position={[0, 2, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 4]} />
                <meshStandardMaterial color="#1f2937" />
            </mesh>
            <mesh position={[0, 4, 0]}>
                <sphereGeometry args={[0.3]} />
                <meshStandardMaterial color="#fef3c7" emissive="#fef3c7" emissiveIntensity={2} toneMapped={false} />
            </mesh>
            <pointLight position={[0, 4, 0]} distance={8} intensity={1} color="#fef3c7" />
        </group>
    )
});

const PizzaVillage = React.memo(() => {
    return (
        <group>
            {Array.from({ length: 5 }).map((_, i) => {
                const angle = (i / 5) * Math.PI * 2;
                const r = 16;
                return (
                    <group key={i}>
                        <BrandedHouse position={[Math.sin(angle)*r, 0, Math.cos(angle)*r]} rotation={[0, angle + Math.PI, 0]} />
                        <StreetLamp position={[Math.sin(angle + 0.6)*14, 0, Math.cos(angle + 0.6)*14]} />
                    </group>
                )
            })}
        </group>
    )
});

const BackgroundForest = React.memo(() => {
    const trees = useMemo(() => Array.from({ length: 20 }).map((_, i) => ({
        x: Math.sin((i / 20) * Math.PI * 2) * (22 + Math.random() * 5),
        z: Math.cos((i / 20) * Math.PI * 2) * (22 + Math.random() * 5),
        s: 0.8 + Math.random() * 0.5,
        h: 1.5 + Math.random() * 1
    })), []);

    return (
        <group>
            {trees.map((t, i) => (
                <group key={i} position={[t.x, 0, t.z]} scale={[t.s, t.s * t.h, t.s]}>
                    <mesh position={[0, 2.5, 0]}>
                        <coneGeometry args={[1.5, 5, 8]} />
                        <meshStandardMaterial color="#064e3b" />
                    </mesh>
                    <mesh position={[0, 4, 0]}>
                        <coneGeometry args={[1, 2, 8]} />
                        <meshStandardMaterial color="#e2e8f0" />
                    </mesh>
                </group>
            ))}
        </group>
    )
});

const TreeGarland = React.memo(({ typeId }: { typeId: string | null }) => {
    const def = GARLANDS.find(g => g.id === typeId);
    
    const curve = useMemo(() => {
        const points = [];
        const loops = 9;
        const startY = 7.8; 
        const height = 6.8; 
        const startRadius = 0.2;
        const endRadius = 3.2; 
        
        for(let i = 0; i <= 100; i++) {
            const t = i / 100;
            const angle = t * Math.PI * 2 * loops;
            const y = startY - (t * height); 
            const r = startRadius + (endRadius - startRadius) * t; 
            points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
        }
        return new THREE.CatmullRomCurve3(points);
    }, []);

    if (!def) return null;

    return (
        <group>
            <Tube args={[curve, 128, 0.04, 6, false]}>
                <meshStandardMaterial color="#111" />
            </Tube>
            {Array.from({ length: 60 }).map((_, i) => {
                const t = i / 60;
                const pos = curve.getPoint(t);
                const color = def.colors[i % def.colors.length];
                return (
                    <mesh key={i} position={pos}>
                        <sphereGeometry args={[0.08, 8, 8]} />
                        <meshBasicMaterial color={color} />
                        <pointLight distance={1.5} intensity={def.intensity} color={color} />
                    </mesh>
                )
            })}
        </group>
    )
});

const HeroTree = ({ 
    selectedDecor, 
    placedItems, 
    onPlace, 
    garlandId, 
    topperId 
}: { 
    selectedDecor: string | null, 
    placedItems: any[], 
    onPlace: (pos: THREE.Vector3, rotation: THREE.Quaternion) => void,
    garlandId: string | null,
    topperId: string | null
}) => {
    const [ghostPos, setGhostPos] = useState<THREE.Vector3 | null>(null);
    const [ghostRot, setGhostRot] = useState<THREE.Quaternion>(new THREE.Quaternion());

    // Mathematical Surface Calculation for Cone
    const calculatePlacement = (point: THREE.Vector3) => {
        const treeTopY = 8.2;
        const treeBottomY = 1.0;
        const maxRadius = 3.2; 
        
        const y = Math.max(treeBottomY, Math.min(treeTopY, point.y));
        const progress = (treeTopY - y) / (treeTopY - treeBottomY);
        const expectedRadius = maxRadius * progress;

        const angle = Math.atan2(point.z, point.x);
        
        const x = Math.cos(angle) * expectedRadius;
        const z = Math.sin(angle) * expectedRadius;
        const pos = new THREE.Vector3(x, y, z);

        const normal = new THREE.Vector3(x, 0, z).normalize();
        normal.y = 0.2; 
        normal.normalize();

        const dummy = new THREE.Object3D();
        dummy.lookAt(normal);
        const q = dummy.quaternion.clone();
        
        return { pos, q };
    };

    const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
        if (!selectedDecor) return;
        e.stopPropagation();
        const { pos, q } = calculatePlacement(e.point);
        setGhostPos(pos);
        setGhostRot(q);
    };

    const handleClick = (e: ThreeEvent<MouseEvent>) => {
        if (!selectedDecor) return;
        e.stopPropagation();
        const { pos, q } = calculatePlacement(e.point);
        onPlace(pos, q);
    };

    return (
        <group>
            {/* INTERACTION HITBOX - Simplified Cone */}
            <mesh 
                visible={false}
                position={[0, 4.5, 0]} 
                onPointerMove={handlePointerMove} 
                onClick={handleClick}
                onPointerOut={() => setGhostPos(null)}
            >
                <cylinderGeometry args={[0, 4, 9, 12]} />
                <meshBasicMaterial color="red" wireframe />
            </mesh>

            {/* VISUAL TREE */}
            <group position={[0, 0, 0]}>
                <mesh position={[0, 0.5, 0]}>
                    <cylinderGeometry args={[0.6, 1, 1.5, 8]} />
                    <meshStandardMaterial color="#3E2723" />
                </mesh>
                {/* Stacked Cones - Static */}
                {[2, 4, 5.8, 7.2].map((y, i) => {
                    const s = [3.2, 2.6, 1.8, 1][i];
                    const h = [3.5, 3, 2.5, 2][i];
                    return (
                        <mesh key={i} position={[0, y, 0]}>
                            <coneGeometry args={[s, h, 16]} />
                            <meshStandardMaterial color="#15803d" roughness={0.7} />
                        </mesh>
                    )
                })}
            </group>

            <TreeGarland typeId={garlandId} />

            {/* TOPPER */}
            {topperId && (
                <group position={[0, 8.2, 0]}>
                    {topperId === 'star' && (
                        <mesh>
                            <octahedronGeometry args={[0.6]} />
                            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={2} />
                        </mesh>
                    )}
                    {topperId === 'heart' && (
                        <Float speed={2}><Text color="#ef4444" fontSize={1}>♥</Text></Float>
                    )}
                    {topperId === 'snowflake' && (
                        <Float speed={2} rotationIntensity={2}>
                            <Text fontSize={1.5} color="#bae6fd" anchorX="center" anchorY="middle">❄</Text>
                            <pointLight distance={2} intensity={2} color="#bae6fd" />
                        </Float>
                    )}
                </group>
            )}

            {/* PLACED ITEMS */}
            {placedItems.map((item) => {
                const def = ORNAMENTS.find(o => o.id === item.typeId);
                if (!def) return null;
                return (
                    <group key={item.id} position={item.position} quaternion={item.quaternion}>
                        <DetailedOrnament type={def.type} color={def.color} />
                    </group>
                );
            })}

            {/* GHOST */}
            {ghostPos && selectedDecor && (
                <group position={ghostPos} quaternion={ghostRot}>
                    <mesh>
                        <sphereGeometry args={[0.3, 8, 8]} />
                        <meshBasicMaterial color="white" opacity={0.5} transparent />
                    </mesh>
                </group>
            )}
        </group>
    );
};

const SeasonalEvent: React.FC<SeasonalEventProps> = ({ language, onBack }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [activeTab, setActiveTab] = useState<'decor' | 'lights' | 'top'>('decor');
    const [selectedDecor, setSelectedDecor] = useState<string | null>(null);
    const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
    
    const [placedItems, setPlacedItems] = useState<any[]>([]);
    const [garland, setGarland] = useState<string | null>(null);
    const [topper, setTopper] = useState<string | null>(null);

    // Load from LocalStorage (FIXED REHYDRATION)
    useEffect(() => {
        const savedData = localStorage.getItem('lyublupizza_tree_state');
        if (savedData) {
            try {
                const parsed = JSON.parse(savedData);
                
                // Rehydrate Objects: Convert plain JSON {x,y,z} back to THREE.Vector3/Quaternion
                const hydratedItems = (parsed.items || []).map((item: any) => ({
                    id: item.id,
                    typeId: item.typeId,
                    position: new THREE.Vector3(item.position.x, item.position.y, item.position.z),
                    quaternion: new THREE.Quaternion(item.quaternion._x, item.quaternion._y, item.quaternion._z, item.quaternion._w)
                }));

                setPlacedItems(hydratedItems);
                setGarland(parsed.garland || null);
                setTopper(parsed.topper || null);
            } catch (e) {
                console.error('Failed to load tree state', e);
            }
        }
    }, []);

    // Save to LocalStorage
    useEffect(() => {
        const data = {
            items: placedItems,
            garland: garland,
            topper: topper
        };
        localStorage.setItem('lyublupizza_tree_state', JSON.stringify(data));
    }, [placedItems, garland, topper]);

    const handleTakePhoto = async () => {
        if (!containerRef.current) return;
        setIsProcessingPhoto(true);

        setTimeout(() => {
            const canvas = containerRef.current?.querySelector('canvas');
            if (!canvas) {
                setIsProcessingPhoto(false);
                return;
            }

            const width = 1080;
            const height = 1350; 
            const outputCanvas = document.createElement('canvas');
            outputCanvas.width = width;
            outputCanvas.height = height;
            const ctx = outputCanvas.getContext('2d');
            if (!ctx) return;

            ctx.fillStyle = '#fdf6e3';
            ctx.fillRect(0, 0, width, height);
            
            // Draw Scene
            const img = new Image();
            img.src = canvas.toDataURL('image/jpeg', 0.95);
            img.onload = () => {
                const margin = 100;
                const bottomMargin = 350;
                const drawW = width - (margin * 2);
                const drawH = height - margin - bottomMargin;
                
                ctx.drawImage(img, 0, 0, img.width, img.height, margin, margin, drawW, drawH);
                
                // Borders
                ctx.strokeStyle = '#d4af37';
                ctx.lineWidth = 10;
                ctx.strokeRect(20, 20, width - 40, height - 40);
                
                ctx.strokeStyle = '#881337';
                ctx.lineWidth = 4;
                ctx.strokeRect(40, 40, width - 80, height - 80);

                // Text
                ctx.textAlign = 'center';
                ctx.fillStyle = '#881337';
                ctx.font = 'bold italic 70px "Times New Roman", serif';
                ctx.fillText(language === 'ru' ? 'С Новым Годом 2026!' : 'Happy New Year 2026!', width / 2, height - 220);
                
                ctx.fillStyle = '#1e293b';
                ctx.font = 'bold 40px monospace';
                ctx.fillText('ЛюблюPizza Club', width / 2, height - 120);

                const link = document.createElement('a');
                link.download = `PizzaNewYear2026_${Date.now()}.jpg`;
                link.href = outputCanvas.toDataURL('image/jpeg', 0.9);
                link.click();
                
                setIsProcessingPhoto(false);
            };
        }, 100);
    };

    const t = {
        title: language === 'ru' ? 'ДЕРЕВНЯ ЛЮБЛЮPIZZA' : 'PIZZA VILLAGE',
        tabs: { decor: 'ИГРУШКИ', lights: 'ГИРЛЯНДЫ', top: 'ВЕРХУШКА' },
        photo: language === 'ru' ? 'Фото на память' : 'Memory Photo',
    };

    return (
        <div ref={containerRef} className="w-full min-h-screen bg-[#0f172a] relative overflow-hidden">
            <div className="absolute inset-0 z-0">
                <Canvas 
                    shadows 
                    camera={{ position: [0, 5, 14], fov: 50 }} 
                    dpr={[1, 1.5]}
                    gl={{ preserveDrawingBuffer: true }}
                >
                    <ambientLight intensity={0.4} color="#3b82f6" />
                    <pointLight position={[10, 10, 10]} intensity={1} color="#ffaa00" />
                    <Stars radius={100} depth={50} count={1000} factor={4} saturation={0} fade speed={0.5} />
                    <fog attach="fog" args={['#0f172a', 15, 45]} />

                    <Suspense fallback={null}>
                        <HeroTree 
                            selectedDecor={selectedDecor} 
                            placedItems={placedItems} 
                            onPlace={(pos, rot) => setPlacedItems(prev => [...prev, { id: Date.now(), typeId: selectedDecor, position: pos, quaternion: rot }])}
                            garlandId={garland}
                            topperId={topper}
                        />
                        <PizzaVillage />
                        <BackgroundForest />
                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
                            <planeGeometry args={[60, 60]} />
                            <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
                        </mesh>
                    </Suspense>
                    
                    <OrbitControls enableZoom={true} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 2 - 0.1} minDistance={8} maxDistance={25} />
                </Canvas>
            </div>

            <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-4">
                <div className="pointer-events-auto flex items-center justify-between w-full max-w-7xl mx-auto">
                    <div className="flex items-center gap-4 bg-black/40 backdrop-blur-md p-3 rounded-2xl border border-white/10">
                        <button onClick={onBack} className="p-2 hover:bg-white/20 rounded-full text-white"><ArrowLeft /></button>
                        <div><h1 className="text-xl font-black text-white italic neon-text">{t.title}</h1></div>
                    </div>

                    <button 
                        onClick={handleTakePhoto}
                        disabled={isProcessingPhoto}
                        className="flex items-center gap-2 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-white px-6 py-3 rounded-full font-bold shadow-[0_0_20px_rgba(236,72,153,0.5)] hover:scale-105 transition-all border border-white/20"
                    >
                        {isProcessingPhoto ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
                        <span className="hidden md:inline">{t.photo}</span>
                    </button>
                </div>

                <div className="pointer-events-auto self-center w-full max-w-3xl">
                    <div className="flex justify-center gap-4 mb-4">
                        {['decor', 'lights', 'top'].map((tab) => (
                            <button key={tab} onClick={() => setActiveTab(tab as any)} className={`px-4 py-2 rounded-full text-xs font-bold uppercase transition-all ${activeTab === tab ? 'bg-pink-600 text-white' : 'bg-black/40 text-gray-400'}`}>
                                {t.tabs[tab as keyof typeof t.tabs]}
                            </button>
                        ))}
                    </div>

                    <div className="bg-black/60 backdrop-blur-xl border border-white/10 rounded-3xl p-4 overflow-x-auto flex gap-4 items-center h-32">
                        {activeTab === 'decor' && ORNAMENTS.map((item) => (
                            <button key={item.id} onClick={() => setSelectedDecor(selectedDecor === item.id ? null : item.id)} className={`min-w-[80px] h-[80px] rounded-xl border-2 flex flex-col items-center justify-center gap-2 ${selectedDecor === item.id ? 'border-pink-500 bg-pink-500/20' : 'border-white/10'}`}>
                                <div className="w-8 h-8 rounded-full shadow-inner" style={{ backgroundColor: item.color }}></div>
                                <span className="text-[9px] font-bold text-gray-300 uppercase">{item.name[language]}</span>
                            </button>
                        ))}
                        {activeTab === 'lights' && GARLANDS.map((g) => (
                            <button key={g.id} onClick={() => setGarland(garland === g.id ? null : g.id)} className={`min-w-[80px] h-[80px] rounded-xl border-2 flex flex-col items-center justify-center gap-2 ${garland === g.id ? 'border-blue-500 bg-blue-500/20' : 'border-white/10'}`}>
                                <Zap className="w-6 h-6" style={{ color: g.colors[0] }} />
                                <span className="text-[9px] font-bold text-gray-300 uppercase">{g.name[language]}</span>
                            </button>
                        ))}
                        {activeTab === 'top' && TOPPERS.map((top) => (
                            <button key={top.id} onClick={() => setTopper(topper === top.id ? null : top.id)} className={`min-w-[80px] h-[80px] rounded-xl border-2 flex flex-col items-center justify-center gap-2 ${topper === top.id ? 'border-yellow-500' : 'border-white/10'}`}>
                                <Star className="w-6 h-6" style={{ color: top.color }} />
                                <span className="text-[9px] font-bold text-gray-300 uppercase">{top.name[language]}</span>
                            </button>
                        ))}
                        {activeTab === 'decor' && placedItems.length > 0 && (
                            <button onClick={() => setPlacedItems([])} className="min-w-[80px] h-[80px] rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 flex flex-col items-center justify-center ml-auto">
                                <Trash2 />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SeasonalEvent;
