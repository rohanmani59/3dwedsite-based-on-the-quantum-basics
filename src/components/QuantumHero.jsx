import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Line, OrbitControls, Sparkles, Stars } from "@react-three/drei";
import { AnimatePresence, motion } from "framer-motion";
import { Atom, Cpu, GitBranch, Activity, ArrowRight, Volume2, Sparkles as SparklesIcon, BookOpen } from "lucide-react";
import RohanAvatar from "./RohanAvatar";
import { playRohanSequenceAudio, stopSpeech, unlockAudio } from "../audio/rohanAudio";

function buildRingPts(radius = 0.88, plane = "xz", segments = 96) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const c = Math.cos(a) * radius;
    const s = Math.sin(a) * radius;
    if (plane === "xz") pts.push([c, 0, s]);
    else if (plane === "xy") pts.push([c, s, 0]);
    else pts.push([0, c, s]);
  }
  return pts;
}

function HeroQuantumCore({ position = [-0.95, 0.1, -0.15], scale = 0.72 }) {
  const outerRingRef = useRef();
  const midRingRef = useRef();
  const innerRingRef = useRef();
  const needleRef = useRef();

  const eqPts = useMemo(() => buildRingPts(0.882, "xz"), []);
  const m1Pts = useMemo(() => buildRingPts(0.882, "xy"), []);
  const m2Pts = useMemo(() => buildRingPts(0.882, "yz"), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.28;
      outerRingRef.current.rotation.x = 0.55 + Math.sin(t * 0.35) * 0.15;
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.y -= delta * 0.34;
      midRingRef.current.rotation.z = -0.62 + Math.cos(t * 0.28) * 0.15;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.x += delta * 0.42;
      innerRingRef.current.rotation.y += delta * 0.2;
    }
    if (needleRef.current) {
      needleRef.current.rotation.y += delta * 0.45;
    }
  });

  return (
    <Float speed={1.4} rotationIntensity={0.2} floatIntensity={0.3}>
      <group position={position} scale={scale}>
        <mesh>
          <sphereGeometry args={[0.88, 64, 64]} />
          <meshPhysicalMaterial
            color="#0f2347"
            transparent
            opacity={0.28}
            roughness={0.12}
            metalness={0.2}
            clearcoat={1}
            clearcoatRoughness={0.1}
            depthWrite={false}
          />
        </mesh>

        <Line points={eqPts} color="#38bdf8" lineWidth={1.2} transparent opacity={0.45} />
        <Line points={m1Pts} color="#64748b" lineWidth={0.9} transparent opacity={0.22} />
        <Line points={m2Pts} color="#64748b" lineWidth={0.9} transparent opacity={0.22} />

        <mesh>
          <sphereGeometry args={[0.26, 48, 48]} />
          <meshPhysicalMaterial
            color="#1e1b4b"
            emissive="#4c1d95"
            emissiveIntensity={0.45}
            metalness={0.75}
            roughness={0.18}
            clearcoat={1}
          />
        </mesh>

        <group ref={needleRef}>
          <group rotation={[0.42, 0, -0.52]}>
            <mesh position={[0, 0.34, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.68, 20]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#0ea5e9"
                emissiveIntensity={0.9}
                metalness={0.5}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0.77, 0]}>
              <coneGeometry args={[0.04, 0.18, 28]} />
              <meshStandardMaterial
                color="#e0f2fe"
                emissive="#38bdf8"
                emissiveIntensity={1.1}
                metalness={0.45}
                roughness={0.18}
              />
            </mesh>
          </group>
        </group>

        <group ref={outerRingRef}>
          <mesh>
            <torusGeometry args={[1.44, 0.013, 24, 128]} />
            <meshStandardMaterial
              color="#7dd3fc"
              emissive="#0284c7"
              emissiveIntensity={0.45}
              metalness={0.85}
              roughness={0.18}
            />
          </mesh>
          <mesh position={[1.44, 0, 0]}>
            <sphereGeometry args={[0.042, 20, 20]} />
            <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={1.6} />
          </mesh>
        </group>

        <group ref={midRingRef}>
          <mesh>
            <torusGeometry args={[1.22, 0.013, 24, 128]} />
            <meshStandardMaterial
              color="#c084fc"
              emissive="#7e22ce"
              emissiveIntensity={0.45}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 1.22, 0]}>
            <sphereGeometry args={[0.04, 20, 20]} />
            <meshStandardMaterial color="#f5d0fe" emissive="#a855f7" emissiveIntensity={1.6} />
          </mesh>
        </group>

        <group ref={innerRingRef}>
          <mesh>
            <torusGeometry args={[1.02, 0.01, 24, 128]} />
            <meshStandardMaterial
              color="#6ee7b7"
              emissive="#059669"
              emissiveIntensity={0.4}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[-1.02, 0, 0]}>
            <sphereGeometry args={[0.036, 20, 20]} />
            <meshStandardMaterial color="#d1fae5" emissive="#34d399" emissiveIntensity={1.5} />
          </mesh>
        </group>

        <Sparkles count={32} scale={3.2} size={1.5} speed={0.35} opacity={0.45} color="#7dd3fc" />
      </group>
    </Float>
  );
}

const MODULES = [
  {
    id: "qubits",
    number: "01",
    title: "Qubits",
    subtitle: "Explore quantum states.",
    detail: "Rotate θ & φ on a live 3D Bloch sphere and inspect complex amplitudes.",
    icon: Atom,
    accent: "cyan",
  },
  {
    id: "gates",
    number: "02",
    title: "Quantum Gates",
    subtitle: "Control quantum states.",
    detail: "Apply X, Y, Z, Hadamard, S, T & continuous rotations via 2×2 unitary matrices.",
    icon: Cpu,
    accent: "violet",
  },
  {
    id: "entanglement",
    number: "03",
    title: "Entanglement",
    subtitle: "Explore connected qubits.",
    detail: "Build Bell states, watch reduced Bloch vectors shrink, and collapse subsystems.",
    icon: GitBranch,
    accent: "emerald",
  },
  {
    id: "measurement",
    number: "04",
    title: "Measurement",
    subtitle: "Observe state collapse.",
    detail: "Test Born rule probabilities in X, Y, and Z bases with live shot histograms.",
    icon: Activity,
    accent: "pink",
  },
  {
    id: "algorithms",
    number: "05",
    title: "Algorithms",
    subtitle: "Watch interference solve.",
    detail: "Step through Grover's Search, Teleportation, Deutsch–Jozsa, and QFT in 3D.",
    icon: SparklesIcon,
    accent: "cyan",
  },
  {
    id: "learn",
    number: "06",
    title: "Learn Guides",
    subtitle: "Master the theory.",
    detail: "Interactive explanations, key equations, and quick knowledge checks.",
    icon: BookOpen,
    accent: "violet",
  },
];

export default function QuantumHero({ onEnterLab }) {
  const [showIntro, setShowIntro] = useState(true);
  const [animKey, setAnimKey] = useState(0);
  const [phase, setPhase] = useState("walking");

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const triggerWalkAndLaugh = () => {
    unlockAudio();
    setShowIntro(true);
    setAnimKey((k) => k + 1);
    playRohanSequenceAudio();
  };

  return (
    <section className="hero-section">
      <div className="hero-grid">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
        >
          <div className="hero-badges">
            <span className="badge badge-cyan">Created by Rohan</span>
            <span className="badge badge-violet">3D Learning</span>
            <span className="badge badge-emerald">Live Simulations</span>
          </div>

          <h1 className="hero-title">
            Explore Beyond{" "}
            <span className="gradient-text">Classical Reality.</span>
          </h1>

          <p className="hero-subtitle">
            Welcome to <strong>The QuantumUniverse</strong> — created by{" "}
            <strong>Rohan</strong>. Understand quantum computing by seeing,
            touching, and experimenting with quantum concepts in real time.
          </p>

          <div className="hero-actions">
            <button
              className="btn-primary btn-lg"
              onClick={() => onEnterLab("qubits")}
            >
              Enter the Quantum Lab
              <ArrowRight size={18} />
            </button>
            <button
              className="btn-secondary btn-lg"
              onClick={() => onEnterLab("entanglement")}
            >
              Try Bell States
            </button>
          </div>
        </motion.div>

        <motion.div
          className="hero-canvas-card"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.1 }}
        >
          <AnimatePresence>
            {showIntro && (
              <motion.div
                className="rohan-speech-bubble"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                <div className="rohan-speech-header">
                  <strong>
                    {phase === "laughing"
                      ? "Haha! Hi, I'm Rohan!"
                      : phase === "walking"
                      ? "Rohan is walking in..."
                      : "Hi, I'm Rohan!"}
                  </strong>
                  <button
                    className="rohan-speech-close"
                    onClick={() => setShowIntro(false)}
                    aria-label="Close intro"
                  >
                    ×
                  </button>
                </div>
                <p>
                  {phase === "laughing"
                    ? "Haha! Welcome to The QuantumUniverse — created by me, Rohan! Let's explore qubits, gates & entanglement together!"
                    : "I created The QuantumUniverse to make quantum computing visual and interactive. Click me anytime to walk & laugh!"}
                </p>
                <button className="rohan-replay-btn" onClick={triggerWalkAndLaugh}>
                  <Volume2 size={12} />
                  Walk, Laugh &amp; Speak
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <Canvas camera={{ position: [0.1, 0.35, 4.45], fov: 42 }} dpr={[1, 2]}>
            <color attach="background" args={["#060a18"]} />
            <ambientLight intensity={0.58} />
            <directionalLight position={[5, 6, 5]} intensity={2.1} color="#f8fafc" />
            <pointLight position={[4, 3, 4]} intensity={1.4} color="#38bdf8" />
            <pointLight position={[-4, -3, 2]} intensity={1.1} color="#a855f7" />
            <Stars radius={45} depth={30} count={650} factor={2} fade speed={0.4} />

            {/* Subtle 3D stage floor grid so Rohan visibly walks across 3D space */}
            <group position={[0, -0.92, -0.35]}>
              <gridHelper args={[7, 18, "#1e3a8a", "#132044"]} />
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
                <circleGeometry args={[3.2, 48]} />
                <meshBasicMaterial color="#091128" transparent opacity={0.65} />
              </mesh>
            </group>

            <HeroQuantumCore position={[-0.95, 0.1, -0.15]} scale={0.7} />
            <RohanAvatar
              startPosition={[1.55, -0.06, -1.75]}
              targetPosition={[0.85, -0.06, 0.32]}
              scale={0.94}
              animKey={animKey}
              onPhaseChange={setPhase}
              onGreetClick={triggerWalkAndLaugh}
            />

            <OrbitControls enableZoom={false} enablePan={false} />
          </Canvas>
          <div className="hero-canvas-caption">
            Rohan · Creator of The QuantumUniverse · Click Rohan to walk &amp; laugh
          </div>
        </motion.div>
      </div>

      <div className="module-cards-grid">
        {MODULES.map((mod, idx) => {
          const Icon = mod.icon;
          return (
            <motion.button
              key={mod.id}
              className={`module-card accent-${mod.accent}`}
              onClick={() => onEnterLab(mod.id)}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.15 + idx * 0.08 }}
              whileHover={{ y: -4 }}
            >
              <div className="module-card-top">
                <span className="module-num">{mod.number}</span>
                <Icon size={20} className="module-icon" />
              </div>
              <h3>{mod.title}</h3>
              <p className="module-sub">{mod.subtitle}</p>
              <p className="module-desc">{mod.detail}</p>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
