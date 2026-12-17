import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import * as THREE from "three";

function Sneaker({ color = "#e2e8f0", accent = "#38bdf8" }) {
  return (
    <group>
      {/* Main sculpted rounded shoe upper */}
      <mesh position={[0, 0.02, 0.03]} scale={[1, 0.72, 1.45]}>
        <sphereGeometry args={[0.072, 20, 16]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      {/* Cyan glowing sole */}
      <mesh position={[0, -0.022, 0.03]} scale={[1.04, 0.34, 1.5]}>
        <sphereGeometry args={[0.072, 20, 12]} />
        <meshStandardMaterial
          color={accent}
          emissive="#0284c7"
          emissiveIntensity={0.65}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

export default function RohanAvatar({
  targetPosition = [0.88, -0.06, 0.3],
  startPosition = [1.45, -0.06, -1.65],
  scale = 0.94,
  animKey = 0,
  onPhaseChange,
  onGreetClick,
}) {
  const rootRef = useRef();
  const bodyBounceRef = useRef();
  const torsoRef = useRef();
  const headRef = useRef();

  const leftHipRef = useRef();
  const leftKneeRef = useRef();
  const rightHipRef = useRef();
  const rightKneeRef = useRef();

  const leftShoulderRef = useRef();
  const leftElbowRef = useRef();
  const rightShoulderRef = useRef();
  const rightElbowRef = useRef();

  const mouthOpenRef = useRef();
  const leftEyeRef = useRef();
  const rightEyeRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();

  const startClockRef = useRef(null);
  const lastAnimKeyRef = useRef(animKey);
  const reportedPhaseRef = useRef("");

  useFrame((state) => {
    const now = state.clock.elapsedTime;
    if (startClockRef.current === null || lastAnimKeyRef.current !== animKey) {
      startClockRef.current = now;
      lastAnimKeyRef.current = animKey;
      reportedPhaseRef.current = "";
    }

    const elapsed = now - startClockRef.current;

    // 3-stage choreography:
    // 0.0s - 1.6s: Walk briskly onto the holographic stage
    // 1.6s - 4.8s: Laugh happily + wave hello
    // 4.8s+: Interactive idle with gentle periodic chuckle & wave
    const walkDuration = 1.6;
    const laughDuration = 3.2;

    const isWalking = elapsed < walkDuration;
    const isLaughing =
      (elapsed >= walkDuration && elapsed < walkDuration + laughDuration) ||
      (elapsed >= walkDuration + laughDuration && Math.sin(elapsed * 0.75) > 0.68);
    const isWaving =
      elapsed >= walkDuration &&
      elapsed < walkDuration + laughDuration + 1.8;

    const phaseName = isWalking ? "walking" : isLaughing ? "laughing" : "idle";
    if (reportedPhaseRef.current !== phaseName) {
      reportedPhaseRef.current = phaseName;
      onPhaseChange?.(phaseName);
    }

    // 1. Root 3D walk trajectory from back-right into the spotlight
    if (rootRef.current) {
      const walkProgress = THREE.MathUtils.clamp(elapsed / walkDuration, 0, 1);
      // Smooth ease-out curve
      const ease = 1 - Math.pow(1 - walkProgress, 2.2);
      const px = THREE.MathUtils.lerp(startPosition[0], targetPosition[0], ease);
      const py = THREE.MathUtils.lerp(startPosition[1], targetPosition[1], ease);
      const pz = THREE.MathUtils.lerp(startPosition[2], targetPosition[2], ease);
      rootRef.current.position.set(px, py, pz);

      // Face walking direction during walk, then turn toward the user (-0.22 rad)
      const walkAngle = Math.atan2(
        targetPosition[0] - startPosition[0],
        targetPosition[2] - startPosition[2]
      );
      const targetAngle = -0.22;
      const turnT = THREE.MathUtils.smoothstep(walkProgress, 0.72, 1.0);
      rootRef.current.rotation.y = THREE.MathUtils.lerp(walkAngle, targetAngle, turnT);
    }

    // 2. Vertical bounce & torso posture (walk steps vs rhythmic belly-laugh!)
    if (bodyBounceRef.current && torsoRef.current) {
      if (isWalking) {
        const stride = elapsed * 8.2;
        bodyBounceRef.current.position.y = Math.abs(Math.sin(stride)) * 0.055;
        torsoRef.current.rotation.y = Math.sin(stride) * 0.09;
        torsoRef.current.rotation.x = 0.06; // slight forward lean while walking
        torsoRef.current.rotation.z = Math.cos(stride) * 0.03;
      } else if (isLaughing) {
        const laughPulse = Math.abs(Math.sin(elapsed * 14.5));
        bodyBounceRef.current.position.y = laughPulse * 0.045;
        torsoRef.current.rotation.x = -0.09 - laughPulse * 0.06; // lean back laughing!
        torsoRef.current.rotation.y = Math.sin(elapsed * 3.5) * 0.06;
        torsoRef.current.rotation.z = 0;
      } else {
        bodyBounceRef.current.position.y = Math.sin(elapsed * 2.1) * 0.015;
        torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, 0, 0.1);
        torsoRef.current.rotation.y = Math.sin(elapsed * 0.9) * 0.04;
        torsoRef.current.rotation.z = 0;
      }
    }

    // 3. Articulated Legs (Hip + Knee stride)
    if (leftHipRef.current && leftKneeRef.current && rightHipRef.current && rightKneeRef.current) {
      if (isWalking) {
        const stride = elapsed * 8.2;
        // Negative X rotation swings downward leg forward (+Z)
        leftHipRef.current.rotation.x = -Math.sin(stride) * 0.56;
        rightHipRef.current.rotation.x = Math.sin(stride) * 0.56;
        // Positive X rotation bends knee backward
        leftKneeRef.current.rotation.x = Math.max(0, Math.sin(stride + 0.55)) * 0.85;
        rightKneeRef.current.rotation.x = Math.max(0, -Math.sin(stride + 0.55)) * 0.85;
      } else {
        leftHipRef.current.rotation.x = THREE.MathUtils.lerp(leftHipRef.current.rotation.x, 0, 0.18);
        rightHipRef.current.rotation.x = THREE.MathUtils.lerp(rightHipRef.current.rotation.x, 0, 0.18);
        leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0, 0.18);
        rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0, 0.18);
      }
    }

    // 4. Articulated Arms (Opposite swing while walking, wave + joyful bounce when laughing)
    if (leftShoulderRef.current && leftElbowRef.current && rightShoulderRef.current && rightElbowRef.current) {
      if (isWalking) {
        const stride = elapsed * 8.2;
        // Left arm opposite left leg
        leftShoulderRef.current.rotation.x = Math.sin(stride) * 0.45;
        leftShoulderRef.current.rotation.z = 0.14;
        leftElbowRef.current.rotation.x = -0.35 - Math.max(0, -Math.sin(stride)) * 0.35;

        rightShoulderRef.current.rotation.x = -Math.sin(stride) * 0.45;
        rightShoulderRef.current.rotation.z = -0.14;
        rightElbowRef.current.rotation.x = -0.35 - Math.max(0, Math.sin(stride)) * 0.35;
      } else if (isWaving || isLaughing) {
        // Left arm (screen-right, +X): raised outward & waving!
        leftShoulderRef.current.rotation.z = 2.15 + Math.sin(elapsed * 7.2) * 0.25;
        leftShoulderRef.current.rotation.x = -0.2;
        leftElbowRef.current.rotation.x = -0.45 + Math.sin(elapsed * 7.2) * 0.22;

        // Right arm (screen-left, -X): joyful laugh gesture near waist/chest
        rightShoulderRef.current.rotation.z = -0.32 - (isLaughing ? Math.abs(Math.sin(elapsed * 12)) * 0.12 : 0);
        rightShoulderRef.current.rotation.x = isLaughing ? -0.55 : -0.15;
        rightElbowRef.current.rotation.x = isLaughing ? -0.95 : -0.35;
      } else {
        leftShoulderRef.current.rotation.z = THREE.MathUtils.lerp(leftShoulderRef.current.rotation.z, 0.16, 0.12);
        leftShoulderRef.current.rotation.x = THREE.MathUtils.lerp(leftShoulderRef.current.rotation.x, 0, 0.12);
        leftElbowRef.current.rotation.x = THREE.MathUtils.lerp(leftElbowRef.current.rotation.x, -0.2, 0.12);

        rightShoulderRef.current.rotation.z = THREE.MathUtils.lerp(rightShoulderRef.current.rotation.z, -0.16, 0.12);
        rightShoulderRef.current.rotation.x = THREE.MathUtils.lerp(rightShoulderRef.current.rotation.x, 0, 0.12);
        rightElbowRef.current.rotation.x = THREE.MathUtils.lerp(rightElbowRef.current.rotation.x, -0.2, 0.12);
      }
    }

    // 5. Head & Facial Laugh Animation (head tilt back + pulsing laughing mouth + happy squint!)
    if (headRef.current) {
      if (isLaughing) {
        const laughOsc = Math.sin(elapsed * 14.5);
        headRef.current.rotation.x = -0.16 + laughOsc * 0.08;
        headRef.current.rotation.z = Math.sin(elapsed * 5.2) * 0.08;
      } else if (isWalking) {
        headRef.current.rotation.x = 0.04;
        headRef.current.rotation.z = Math.sin(elapsed * 4.1) * 0.03;
      } else {
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, Math.sin(elapsed * 1.2) * 0.04, 0.1);
        headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, Math.sin(elapsed * 1.6) * 0.04, 0.1);
      }
    }

    if (mouthOpenRef.current) {
      if (isLaughing) {
        const openScale = 0.75 + Math.abs(Math.sin(elapsed * 14.5)) * 0.75;
        mouthOpenRef.current.scale.set(1.15, openScale, 1);
      } else {
        mouthOpenRef.current.scale.set(0.95, 0.25, 1);
      }
    }

    if (leftEyeRef.current && rightEyeRef.current) {
      const eyeScaleY = isLaughing ? 0.35 : 1.05;
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, eyeScaleY, 0.25);
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, eyeScaleY, 0.25);
    }

    if (ring1Ref.current) ring1Ref.current.rotation.z = now * 0.75;
    if (ring2Ref.current) ring2Ref.current.rotation.z = -now * 0.55;
  });

  const handleClick = (e) => {
    e.stopPropagation();
    onGreetClick?.();
  };

  return (
    <group ref={rootRef} position={startPosition} scale={scale}>
      {/* Holographic Pedestal Rings following Rohan */}
      <group position={[0, -0.88, 0]}>
        <mesh ref={ring1Ref} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.56, 0.016, 16, 64]} />
          <meshStandardMaterial color="#38bdf8" emissive="#00e5ff" emissiveIntensity={1.6} />
        </mesh>
        <mesh ref={ring2Ref} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
          <torusGeometry args={[0.40, 0.011, 16, 64]} />
          <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.45, 0.55, 0.44, 32, 1, true]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.11} side={2} depthWrite={false} />
        </mesh>
      </group>

      {/* Articulated 3D Boy Character — Rohan */}
      <group
        ref={bodyBounceRef}
        onClick={handleClick}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        {/* Left Leg (Hip -> Thigh -> Knee -> Shin -> Sneaker) */}
        <group ref={leftHipRef} position={[0.115, -0.22, 0]}>
          <mesh position={[0, -0.14, 0]}>
            <capsuleGeometry args={[0.072, 0.16, 8, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.65} />
          </mesh>
          <group ref={leftKneeRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.14, 0]}>
              <capsuleGeometry args={[0.064, 0.16, 8, 16]} />
              <meshStandardMaterial color="#172033" roughness={0.65} />
            </mesh>
            <group position={[0, -0.32, 0]}>
              <Sneaker />
            </group>
          </group>
        </group>

        {/* Right Leg (Hip -> Thigh -> Knee -> Shin -> Sneaker) */}
        <group ref={rightHipRef} position={[-0.115, -0.22, 0]}>
          <mesh position={[0, -0.14, 0]}>
            <capsuleGeometry args={[0.072, 0.16, 8, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.65} />
          </mesh>
          <group ref={rightKneeRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.14, 0]}>
              <capsuleGeometry args={[0.064, 0.16, 8, 16]} />
              <meshStandardMaterial color="#172033" roughness={0.65} />
            </mesh>
            <group position={[0, -0.32, 0]}>
              <Sneaker />
            </group>
          </group>
        </group>

        {/* Upper Torso + Arms + Head */}
        <group ref={torsoRef} position={[0, -0.18, 0]}>
          {/* Torso Hoodie */}
          <mesh position={[0, 0.16, 0]}>
            <capsuleGeometry args={[0.225, 0.28, 14, 28]} />
            <meshPhysicalMaterial
              color="#15203d"
              roughness={0.5}
              clearcoat={0.2}
            />
          </mesh>

          {/* Hoodie Collar Rim */}
          <mesh position={[0, 0.36, -0.02]} rotation={[Math.PI / 2 + 0.15, 0, 0]}>
            <torusGeometry args={[0.145, 0.036, 12, 28]} />
            <meshStandardMaterial color="#1e2d52" roughness={0.55} />
          </mesh>

          {/* Glowing Quantum Emblem on Chest */}
          <mesh position={[0, 0.21, 0.22]}>
            <torusGeometry args={[0.056, 0.011, 12, 24]} />
            <meshStandardMaterial color="#38bdf8" emissive="#00e5ff" emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0, 0.21, 0.222]}>
            <sphereGeometry args={[0.02, 12, 12]} />
            <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={1.6} />
          </mesh>

          {/* Left Arm (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand) */}
          <group ref={leftShoulderRef} position={[0.275, 0.30, 0]}>
            <mesh position={[0, -0.11, 0]}>
              <capsuleGeometry args={[0.058, 0.14, 8, 16]} />
              <meshStandardMaterial color="#1b294d" roughness={0.55} />
            </mesh>
            <group ref={leftElbowRef} position={[0, -0.22, 0]}>
              <mesh position={[0, -0.10, 0]}>
                <capsuleGeometry args={[0.052, 0.12, 8, 16]} />
                <meshStandardMaterial color="#1e2d52" roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.22, 0]}>
                <sphereGeometry args={[0.058, 16, 16]} />
                <meshStandardMaterial color="#f1c29b" roughness={0.48} />
              </mesh>
            </group>
          </group>

          {/* Right Arm (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand) */}
          <group ref={rightShoulderRef} position={[-0.275, 0.30, 0]}>
            <mesh position={[0, -0.11, 0]}>
              <capsuleGeometry args={[0.058, 0.14, 8, 16]} />
              <meshStandardMaterial color="#1b294d" roughness={0.55} />
            </mesh>
            <group ref={rightElbowRef} position={[0, -0.22, 0]}>
              <mesh position={[0, -0.10, 0]}>
                <capsuleGeometry args={[0.052, 0.12, 8, 16]} />
                <meshStandardMaterial color="#1e2d52" roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.22, 0]}>
                <sphereGeometry args={[0.058, 16, 16]} />
                <meshStandardMaterial color="#f1c29b" roughness={0.48} />
              </mesh>
            </group>
          </group>

          {/* Neck */}
          <mesh position={[0, 0.44, 0]}>
            <cylinderGeometry args={[0.07, 0.082, 0.12, 18]} />
            <meshStandardMaterial color="#e8b48b" roughness={0.48} />
          </mesh>

          {/* Sculpted 3D Head */}
          <group ref={headRef} position={[0, 0.72, 0]}>
            <mesh scale={[1, 1.06, 0.96]}>
              <sphereGeometry args={[0.285, 36, 36]} />
              <meshStandardMaterial color="#f1c29b" roughness={0.46} />
            </mesh>

            {/* Ears */}
            <mesh position={[-0.275, -0.01, 0]}>
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshStandardMaterial color="#e8b48b" roughness={0.48} />
            </mesh>
            <mesh position={[0.275, -0.01, 0]}>
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshStandardMaterial color="#e8b48b" roughness={0.48} />
            </mesh>

            {/* Subtle 3D Nose */}
            <mesh position={[0, -0.015, 0.275]} scale={[0.9, 0.85, 1]}>
              <sphereGeometry args={[0.032, 16, 16]} />
              <meshStandardMaterial color="#e6af85" roughness={0.48} />
            </mesh>

            {/* Rosy Cheeks */}
            <mesh position={[-0.145, -0.05, 0.225]} scale={[1.2, 0.7, 0.4]}>
              <sphereGeometry args={[0.04, 14, 14]} />
              <meshBasicMaterial color="#fb7185" transparent opacity={0.28} />
            </mesh>
            <mesh position={[0.145, -0.05, 0.225]} scale={[1.2, 0.7, 0.4]}>
              <sphereGeometry args={[0.04, 14, 14]} />
              <meshBasicMaterial color="#fb7185" transparent opacity={0.28} />
            </mesh>

            {/* Layered Dark Hair */}
            <mesh position={[0, 0.05, -0.025]} rotation={[-0.26, 0, 0]}>
              <sphereGeometry args={[0.30, 36, 36, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshStandardMaterial color="#1f1a24" roughness={0.68} />
            </mesh>
            <mesh position={[0.06, 0.21, 0.16]} rotation={[0.25, -0.2, -0.25]} scale={[1.38, 0.65, 0.8]}>
              <sphereGeometry args={[0.13, 20, 20]} />
              <meshStandardMaterial color="#1f1a24" roughness={0.68} />
            </mesh>
            <mesh position={[-0.10, 0.19, 0.17]} rotation={[0.2, 0.25, 0.2]} scale={[1.1, 0.6, 0.75]}>
              <sphereGeometry args={[0.11, 20, 20]} />
              <meshStandardMaterial color="#1f1a24" roughness={0.68} />
            </mesh>

            {/* Eyebrows */}
            <mesh position={[-0.095, 0.088, 0.252]} rotation={[0, 0, Math.PI / 2 + 0.12]}>
              <capsuleGeometry args={[0.011, 0.052, 6, 10]} />
              <meshBasicMaterial color="#1f1a24" />
            </mesh>
            <mesh position={[0.095, 0.088, 0.252]} rotation={[0, 0, Math.PI / 2 - 0.12]}>
              <capsuleGeometry args={[0.011, 0.052, 6, 10]} />
              <meshBasicMaterial color="#1f1a24" />
            </mesh>

            {/* Expressive Eyes (squint happily when laughing!) */}
            <group ref={leftEyeRef} position={[-0.095, 0.025, 0.255]}>
              <mesh>
                <sphereGeometry args={[0.032, 16, 16]} />
                <meshStandardMaterial color="#0f172a" roughness={0.2} />
              </mesh>
              <mesh position={[0.01, 0.012, 0.026]}>
                <sphereGeometry args={[0.01, 10, 10]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>

            <group ref={rightEyeRef} position={[0.095, 0.025, 0.255]}>
              <mesh>
                <sphereGeometry args={[0.032, 16, 16]} />
                <meshStandardMaterial color="#0f172a" roughness={0.2} />
              </mesh>
              <mesh position={[0.01, 0.012, 0.026]}>
                <sphereGeometry args={[0.01, 10, 10]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>

            {/* Animated Laughing Mouth */}
            <group ref={mouthOpenRef} position={[0, -0.095, 0.255]}>
              {/* Mouth cavity */}
              <mesh scale={[1.15, 0.85, 0.45]}>
                <sphereGeometry args={[0.055, 18, 16]} />
                <meshBasicMaterial color="#450a0a" />
              </mesh>
              {/* Upper teeth highlight */}
              <mesh position={[0, 0.025, 0.012]} scale={[1.05, 0.35, 0.35]}>
                <sphereGeometry args={[0.042, 14, 12]} />
                <meshBasicMaterial color="#f8fafc" />
              </mesh>
            </group>

            {/* Holographic Name Callout Pointer */}
            <Line
              points={[
                [-0.32, 0.06, 0],
                [-0.72, 0.22, 0],
              ]}
              color="#38bdf8"
              lineWidth={1.6}
            />
            <Html position={[-0.76, 0.24, 0]} center style={{ pointerEvents: "none" }}>
              <div className="rohan-callout">
                <strong>Rohan</strong>
                <span>Creator</span>
              </div>
            </Html>
          </group>
        </group>
      </group>
    </group>
  );
}
