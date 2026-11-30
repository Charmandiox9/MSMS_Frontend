"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useTheme } from "next-themes";
import * as THREE from "three";
import LoginSquidFallback from "@/components/auth/LoginSquidFallback";
import {
  createParticles,
  HERO_ROTATION,
  LOGIN_ROTATION,
  SQUID_PHASE_SPEED,
  TOTAL_PARTICLES,
} from "@/components/landing/squid-particles";

const WEBGL_OPTIONS = {
  alpha: true,
  antialias: false,
  powerPreference: "low-power",
} as const;

function ParticleSquidSwarm({ isLogin }: { isLogin: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const rotation = isLogin ? LOGIN_ROTATION : HERO_ROTATION;
  const mouse = useRef({ x: 0, y: 0 });
  const particles = useMemo(() => createParticles(), []);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      mouse.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, []);

  useEffect(() => {
    const currentMesh = mesh.current;
    if (!currentMesh) return;

    const paletteElement =
      document.querySelector<HTMLElement>('[data-illustration-palette="login"]') ??
      document.querySelector<HTMLElement>(".institutional-theme") ??
      document.documentElement;
    const palette = getComputedStyle(paletteElement);
    const colors = new Map<string, THREE.Color>();

    particles.forEach((particle, index) => {
      const value = palette.getPropertyValue(particle.colorToken).trim();
      let color = colors.get(value);
      if (!color) {
        color = new THREE.Color(value);
        colors.set(value, color);
      }
      currentMesh.setColorAt(index, color);
    });

    if (currentMesh.instanceColor) currentMesh.instanceColor.needsUpdate = true;
  }, [particles, isDark]);

  useFrame((state) => {
    const currentMesh = mesh.current;
    if (!currentMesh) return;

    const phase = state.clock.getElapsedTime() * SQUID_PHASE_SPEED;
    const { width, height } = state.viewport;
    const squidScale = isLogin ? Math.min(width * 0.062, height * 0.064) : 1.5;
    const targetX = mouse.current.x * 12;
    const targetY = mouse.current.y * 12;
    const localTargetX =
      targetX * Math.cos(rotation) + targetY * Math.sin(rotation);
    const localTargetY =
      -targetX * Math.sin(rotation) + targetY * Math.cos(rotation);

    particles.forEach((particle, index) => {
      particle.t += particle.speed;

      if (particle.type === "squid") {
        const wave = particle.armMotion
          ? Math.sin(phase * 2 + particle.armMotion.phase) * particle.armMotion.amplitude
          : 0;
        dummy.position.set(
          (particle.baseX - 0.2) * squidScale,
          (particle.baseY + wave) * squidScale,
          particle.baseZ * squidScale,
        );
        dummy.scale.setScalar((0.22 + Math.sin(particle.t * 2) * 0.05) * squidScale);
      } else if (particle.type === "wake") {
        particle.baseX -= particle.speed * 2;
        if (particle.baseX < -15) {
          particle.baseX = 2 + Math.random() * 2;
          particle.baseY = (Math.random() - 0.5) * 1.5;
          particle.baseZ = (Math.random() - 0.5) * 1.5;
        }
        const spread = 1 + (2 - particle.baseX) * 0.3;
        dummy.position.set(
          particle.baseX,
          particle.baseY * spread,
          particle.baseZ * spread,
        );
        dummy.scale.setScalar(0.15);
      } else if (particle.type === "plankton") {
        particle.baseY += particle.speed * 0.5;
        if (particle.baseY > 15) particle.baseY = -15;
        dummy.position.set(
          particle.baseX + Math.sin(particle.t) * 1.5 + mouse.current.x * 0.5,
          particle.baseY + mouse.current.y * 0.5,
          particle.baseZ + Math.cos(particle.t * 0.8) * 1.5,
        );
        dummy.scale.setScalar(0.08 + Math.sin(particle.t) * 0.03);
      } else {
        particle.mx += (localTargetX - particle.mx) * 0.03;
        particle.my += (localTargetY - particle.my) * 0.03;
        dummy.position.set(
          particle.mx + Math.sin(particle.t * 2) * 1.5,
          particle.my + Math.cos(particle.t * 2.5) * 1.5,
          particle.baseZ,
        );
        dummy.scale.setScalar(0.15);
      }

      dummy.rotation.set(particle.t, particle.t * 1.5, 0);
      dummy.updateMatrix();
      currentMesh.setMatrixAt(index, dummy.matrix);
    });

    currentMesh.position.y = (isLogin ? -height * 0.13 : -1) + Math.sin(phase) * 0.35;
    currentMesh.position.x = isLogin ? -width * 0.1 : 3.5;
    currentMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, TOTAL_PARTICLES]}
      rotation={[0, Math.PI / 12, rotation]}
    >
      <tetrahedronGeometry args={[0.3, 0]} />
      <meshBasicMaterial
        transparent
        opacity={isDark ? 0.9 : 0.7}
        blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
}

export default function Hero3D({ variant }: { variant?: "login" }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [isWebGLAvailable, setIsWebGLAvailable] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setIsReducedMotion(motionPreference.matches);
    const updatePageVisibility = () => setIsPageVisible(document.visibilityState === "visible");
    const supportsIntersectionObserver = "IntersectionObserver" in window;

    updateMotionPreference();
    updatePageVisibility();
    const supportsMediaQueryEvents =
      typeof motionPreference.addEventListener === "function";
    if (supportsMediaQueryEvents) {
      motionPreference.addEventListener("change", updateMotionPreference);
    } else {
      motionPreference.addListener(updateMotionPreference);
    }
    document.addEventListener("visibilitychange", updatePageVisibility);

    const observer = supportsIntersectionObserver
      ? new IntersectionObserver(
        ([entry]) => setIsVisible(entry.isIntersecting),
        { rootMargin: "128px" },
      )
      : undefined;
    observer?.observe(container);
    const revealCanvasFrame = observer
      ? undefined
      : window.requestAnimationFrame(() => setIsVisible(true));

    return () => {
      observer?.disconnect();
      if (revealCanvasFrame !== undefined) window.cancelAnimationFrame(revealCanvasFrame);
      if (supportsMediaQueryEvents) {
        motionPreference.removeEventListener("change", updateMotionPreference);
      } else {
        motionPreference.removeListener(updateMotionPreference);
      }
      document.removeEventListener("visibilitychange", updatePageVisibility);
    };
  }, []);

  useEffect(() => {
    if (!isVisible || isReducedMotion) return;

    const frame = window.requestAnimationFrame(() => {
      const context = document.createElement("canvas").getContext("webgl2", WEBGL_OPTIONS);
      const hasWebGL = context !== null && "getExtension" in context;
      setIsWebGLAvailable(hasWebGL);
      if (hasWebGL) context.getExtension("WEBGL_lose_context")?.loseContext();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isVisible, isReducedMotion]);

  const shouldRenderCanvas = isVisible && !isReducedMotion && isWebGLAvailable;
  const isLogin = variant === "login";

  return (
    <div ref={containerRef} aria-hidden="true" className="absolute inset-0 size-full">
      {!shouldRenderCanvas && <LoginSquidFallback isLogin={isLogin} />}
      {shouldRenderCanvas && (
        <Canvas
          camera={{ position: [0, 0, 15], fov: 60 }}
          dpr={[1, 1.25]}
          frameloop={isPageVisible ? "always" : "never"}
          gl={WEBGL_OPTIONS}
        >
          <ParticleSquidSwarm isLogin={isLogin} />
        </Canvas>
      )}
    </div>
  );
}
