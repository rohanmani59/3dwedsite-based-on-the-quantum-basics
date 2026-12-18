import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Atom, Cpu, GitBranch, Activity, Home, Volume2, VolumeX, Sparkles } from "lucide-react";
import QuantumHero from "./components/QuantumHero";
import SingleQubitLab from "./components/SingleQubitLab";
import EntanglementLab from "./components/EntanglementLab";
import MeasurementLab from "./components/MeasurementLab";
import AlgorithmsLab from "./components/AlgorithmsLab";
import { playQuantumChime, setSoundEnabled, unlockAudio } from "./audio/rohanAudio";

const NAV_ITEMS = [
  { id: "home", label: "Overview", icon: Home },
  { id: "qubits", label: "01 · Qubits", icon: Atom },
  { id: "gates", label: "02 · Gates", icon: Cpu },
  { id: "entanglement", label: "03 · Entanglement", icon: GitBranch },
  { id: "measurement", label: "04 · Measurement", icon: Activity },
  { id: "algorithms", label: "05 · Algorithms", icon: Sparkles },
];

export default function App() {
  const [activeView, setActiveView] = useState("home");
  const [muted, setMuted] = useState(false);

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
            {(activeView === "qubits" || activeView === "gates") && (
              <SingleQubitLab initialTab={activeView} />
            )}
            {activeView === "entanglement" && <EntanglementLab />}
            {activeView === "measurement" && <MeasurementLab />}
            {activeView === "algorithms" && <AlgorithmsLab />}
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
