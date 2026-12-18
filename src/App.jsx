import { Suspense, lazy, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Atom, Cpu, GitBranch, Activity, Home, Volume2, VolumeX, Sparkles, BookOpen } from "lucide-react";
import QuantumHero from "./components/QuantumHero";
import { playQuantumChime, setSoundEnabled, unlockAudio } from "./audio/rohanAudio";

const SingleQubitLab = lazy(() => import("./components/SingleQubitLab"));
const EntanglementLab = lazy(() => import("./components/EntanglementLab"));
const MeasurementLab = lazy(() => import("./components/MeasurementLab"));
const AlgorithmsLab = lazy(() => import("./components/AlgorithmsLab"));
const LearnHub = lazy(() => import("./components/LearnHub"));

const NAV_ITEMS = [
  { id: "home", label: "Overview", icon: Home },
  { id: "qubits", label: "01 · Qubits", icon: Atom },
  { id: "gates", label: "02 · Gates", icon: Cpu },
  { id: "entanglement", label: "03 · Entanglement", icon: GitBranch },
  { id: "measurement", label: "04 · Measurement", icon: Activity },
  { id: "algorithms", label: "05 · Algorithms", icon: Sparkles },
  { id: "learn", label: "06 · Learn", icon: BookOpen },
];

const VIEW_SEO = {
  home: {
    title: "The QuantumUniverse – Interactive Quantum Computing Simulator & Learning Lab",
    description:
      "Explore quantum computing through interactive 3D simulations, Bloch sphere visualization, superposition, quantum gates, entanglement, measurement, and quantum algorithms.",
  },
  qubits: {
    title: "3D Bloch Sphere & Qubits Simulator | The QuantumUniverse",
    description:
      "Visualize single-qubit states on an interactive 3D Bloch sphere, adjust polar θ and azimuthal φ angles, and inspect complex amplitudes.",
  },
  gates: {
    title: "Interactive Quantum Gates Lab (X, Y, Z, H, S, T) | The QuantumUniverse",
    description:
      "Apply Pauli-X, Y, Z, Hadamard, S, T, and continuous Rx, Ry, Rz rotation gates as exact 2×2 unitary matrices in 3D.",
  },
  entanglement: {
    title: "Quantum Entanglement & Bell States Lab | The QuantumUniverse",
    description:
      "Build Bell pairs, inspect reduced density matrices, measure concurrence and von Neumann entropy, and test subsystem collapse.",
  },
  measurement: {
    title: "Quantum Measurement & Born Rule Simulator | The QuantumUniverse",
    description:
      "Run repeated measurement shots in X, Y, and Z bases and compare live probability histograms against Born-rule predictions.",
  },
  algorithms: {
    title: "Quantum Algorithm Observatory (Grover, Teleportation, DJ, QFT) | The QuantumUniverse",
    description:
      "Step through Grover's Search, Quantum Teleportation, Deutsch–Jozsa, and the Quantum Fourier Transform on a multi-qubit simulator.",
  },
  learn: {
    title: "Learn Quantum Computing Online – Guides & Knowledge Checks | The QuantumUniverse",
    description:
      "Step-by-step quantum computing lessons covering qubits, superposition, unitary gates, entanglement, measurement, and quantum algorithms.",
  },
};

function getInitialView() {
  if (typeof window === "undefined") return "home";
  const param = new URLSearchParams(window.location.search).get("lab");
  if (param && Object.prototype.hasOwnProperty.call(VIEW_SEO, param)) return param;
  return "home";
}

export default function App() {
  const [activeView, setActiveView] = useState(getInitialView);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const seo = VIEW_SEO[activeView] ?? VIEW_SEO.home;
    document.title = seo.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", seo.description);
  }, [activeView]);

  useEffect(() => {
    const onFirstInteract = () => {
      unlockAudio();
      window.removeEventListener("pointerdown", onFirstInteract);
    };
    window.addEventListener("pointerdown", onFirstInteract);
    return () => window.removeEventListener("pointerdown", onFirstInteract);
  }, []);

  const toggleSound = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    setSoundEnabled(!nextMuted);
    if (!nextMuted) {
      unlockAudio();
      playQuantumChime(587);
    }
  };

  const navigateTo = (view) => {
    unlockAudio();
    playQuantumChime(view === "home" ? 440 : 528);
    setActiveView(view);
  };

  return (
    <div className="app-shell">
      <div className="ambient-glow glow-1" />
      <div className="ambient-glow glow-2" />

      <header className="top-navbar">
        <button className="brand-btn" onClick={() => setActiveView("home")}>
          <span className="brand-orb" />
          <div className="brand-text">
            <span className="brand-name">THE QUANTUMUNIVERSE</span>
            <span className="brand-sub">CREATED BY ROHAN · 3D QUANTUM LAB</span>
          </div>
        </button>

        <nav className="nav-pills" aria-label="Quantum modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                className={`nav-pill ${isActive ? "active" : ""}`}
                onClick={() => navigateTo(item.id)}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            className={`nav-pill ${!muted ? "active" : ""}`}
            onClick={toggleSound}
            title={muted ? "Unmute sound & Rohan voice" : "Mute sound"}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            <span>{muted ? "Muted" : "Audio On"}</span>
          </button>
        </nav>
      </header>

      <main className="main-stage">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView === "qubits" || activeView === "gates" ? "single" : activeView}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            {activeView === "home" && (
              <QuantumHero onEnterLab={(section) => navigateTo(section)} />
            )}
            <Suspense fallback={<div className="panel-card" style={{ textAlign: "center", padding: 48 }}>Loading 3D Quantum Lab…</div>}>
              {(activeView === "qubits" || activeView === "gates") && (
                <SingleQubitLab initialTab={activeView} />
              )}
              {activeView === "entanglement" && <EntanglementLab />}
              {activeView === "measurement" && <MeasurementLab />}
              {activeView === "algorithms" && <AlgorithmsLab />}
              {activeView === "learn" && <LearnHub onLaunchLab={(id) => navigateTo(id)} />}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="site-footer">
        The QuantumUniverse · Interactive 3D Quantum Computing Platform — Created by{" "}
        <strong>Rohan</strong>
      </footer>
    </div>
  );
}
