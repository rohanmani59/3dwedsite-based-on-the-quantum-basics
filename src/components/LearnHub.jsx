import { useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, HelpCircle } from "lucide-react";

const LESSONS = [
  {
    id: "qubit",
    category: "Quantum Fundamentals",
    title: "What Is a Qubit & the Bloch Sphere?",
    summary:
      "Unlike a classical bit restricted to 0 or 1, a pure single-qubit state is a normalized complex superposition |ψ⟩ = α|0⟩ + β|1⟩ with |α|² + |β|² = 1.",
    equation: "|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩",
    example:
      "Setting θ = 90° and φ = 0° places the state vector on the equator as |+⟩ = (|0⟩ + |1⟩)/√2, giving a 50/50 measurement probability.",
    labId: "qubits",
    labLabel: "Open 01 · Qubits Lab",
    question: "If α = 1/√2 and β = −i/√2, what is P(1) in the computational basis?",
    options: ["25%", "50%", "100%"],
    answerIndex: 1,
  },
  {
    id: "gates",
    category: "Quantum Programming",
    title: "How Quantum Gates Transform States",
    summary:
      "Single-qubit gates are reversible 2×2 unitary matrices U satisfying U†U = I, preserving total probability while rotating the state vector around the Bloch sphere.",
    equation: "X = [[0,1],[1,0]],  H = (1/√2)[[1,1],[1,−1]]",
    example:
      "Applying Hadamard (H) then Z then H maps |0⟩ → |+⟩ → |−⟩ → |1⟩, turning a pure relative phase flip into a measurable bit flip.",
    labId: "gates",
    labLabel: "Open 02 · Gates Lab",
    question: "Which gate creates an equal superposition from |0⟩?",
    options: ["Pauli-Z", "Hadamard (H)", "Identity (I)"],
    answerIndex: 1,
  },
  {
    id: "entanglement",
    category: "Multi-Qubit Physics",
    title: "Quantum Entanglement & Bell States",
    summary:
      "Two qubits become entangled when their joint state cannot be factored into |ψ_A⟩ ⊗ |ψ_B⟩. Measuring one qubit instantly determines the state of its partner.",
    equation: "|Φ⁺⟩ = (|00⟩ + |11⟩) / √2",
    example:
      "In |Φ⁺⟩, each individual qubit's reduced density matrix is maximally mixed (½ I, Bloch length 0), yet joint outcomes are 100% correlated.",
    labId: "entanglement",
    labLabel: "Open 03 · Entanglement Lab",
    question: "What is the Bloch vector length of a single qubit inside the |Φ⁺⟩ Bell pair?",
    options: ["0 (maximally mixed)", "0.5", "1.0 (pure)"],
    answerIndex: 0,
  },
  {
    id: "measurement",
    category: "Quantum Experiments",
    title: "Quantum Measurement & the Born Rule",
    summary:
      "Measurement projects a quantum superposition onto a basis state. The probability of each outcome equals the squared magnitude of its complex amplitude.",
    equation: "P(0) = |α|²,   P(1) = |β|²",
    example:
      "Changing relative phase φ leaves Z-basis probabilities unchanged, but rotates outcomes when you measure in the X or Y basis.",
    labId: "measurement",
    labLabel: "Open 04 · Measurement Lab",
    question: "Does global phase e^{iγ}|ψ⟩ change Born-rule measurement probabilities?",
    options: ["Yes, always", "No, |e^{iγ}|² = 1", "Only in the Z basis"],
    answerIndex: 1,
  },
  {
    id: "algorithms",
    category: "Quantum Algorithms",
    title: "Amplitude Amplification, Teleportation, Deutsch–Jozsa & QFT",
    summary:
      "Quantum algorithms orchestrate interference so wrong computational paths cancel out while target answers reinforce—achieving exponential or quadratic speedups.",
    equation: "P_Grover(k) = sin²((2k + 1) θ_G),   θ_G = arcsin(1/√N)",
    example:
      "On 3 qubits (N = 8), 2 Grover iterations amplify any marked state to 94.53% probability, while pushing to 3 iterations over-rotates down to 33.01%.",
    labId: "algorithms",
    labLabel: "Open 05 · Algorithms Observatory",
    question: "How many oracle queries does Deutsch–Jozsa need to separate constant vs. balanced functions?",
    options: ["1 query", "2^{n−1} + 1 queries", "N queries"],
    answerIndex: 0,
  },
];

export default function LearnHub({ onLaunchLab }) {
  const [selectedAnswers, setSelectedAnswers] = useState({});

  const pickAnswer = (lessonId, optionIdx) => {
    setSelectedAnswers((prev) => ({ ...prev, [lessonId]: optionIdx }));
  };

  return (
    <section className="learn-hub">
      <div className="panel-card" style={{ marginBottom: 20 }}>
        <span className="eyebrow">EDUCATIONAL GUIDES · THE QUANTUMUNIVERSE</span>
        <h1 style={{ fontSize: "clamp(26px, 3.2vw, 38px)", marginBottom: 10 }}>
          Learn Quantum Computing <span className="gradient-text">Step by Step.</span>
        </h1>
        <p style={{ color: "var(--text-muted)", maxWidth: 760, lineHeight: 1.6, fontSize: 14.5 }}>
          Each concept pairs rigorous quantum mathematics with an interactive 3D experiment and a quick knowledge check.
          Explore the fundamentals below, then launch any laboratory directly.
        </p>
      </div>

      <div className="learn-grid">
        {LESSONS.map((lesson) => {
          const picked = selectedAnswers[lesson.id];
          const isCorrect = picked === lesson.answerIndex;
          return (
            <article key={lesson.id} className="panel-card learn-card">
              <div className="learn-card-head">
                <span className="eyebrow">{lesson.category.toUpperCase()}</span>
                <BookOpen size={18} className="text-cyan" />
              </div>
              <h2 style={{ fontSize: 20, marginBottom: 10 }}>{lesson.title}</h2>
              <p className="learn-summary">{lesson.summary}</p>

              <div className="readout-box" style={{ marginTop: 12 }}>
                <span className="readout-label">Key Equation</span>
                <div className="mono-math">{lesson.equation}</div>
              </div>

              <p className="learn-example">
                <strong>Example:</strong> {lesson.example}
              </p>

              <div className="learn-quiz">
                <div className="learn-quiz-q">
                  <HelpCircle size={14} className="text-violet" />
                  <span>{lesson.question}</span>
                </div>
                <div className="preset-grid" style={{ marginTop: 8 }}>
                  {lesson.options.map((opt, idx) => (
                    <button
                      key={opt}
                      className={`chip-btn ${picked === idx ? "active" : ""}`}
                      onClick={() => pickAnswer(lesson.id, idx)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {picked !== undefined && (
                  <p className="learn-quiz-feedback" style={{ color: isCorrect ? "#34d399" : "#f472b6" }}>
                    <CheckCircle2 size={13} />
                    {isCorrect
                      ? "Correct! Ready to test it in the 3D simulator."
                      : `Not quite — try again or explore ${lesson.labLabel}.`}
                  </p>
                )}
              </div>

              <button
                className="btn-primary"
                style={{ marginTop: 16, width: "100%" }}
                onClick={() => onLaunchLab(lesson.labId)}
              >
                {lesson.labLabel}
                <ArrowRight size={16} />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
