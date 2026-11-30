"use client";

import { useEffect, useMemo, useRef } from "react";
import { useTheme } from "next-themes";
import * as THREE from "three";
import {
  createParticles,
  HERO_ROTATION,
  LOGIN_ROTATION,
  type Particle,
  type PaletteToken,
} from "@/components/landing/squid-particles";

const FIELD_OF_VIEW = Math.PI / 3;
const TETRAHEDRON_RADIUS = 0.3 / Math.sqrt(3);
const TETRAHEDRON_VERTICES = [
  new THREE.Vector3(1, 1, 1),
  new THREE.Vector3(-1, -1, 1),
  new THREE.Vector3(-1, 1, -1),
  new THREE.Vector3(1, -1, -1),
].map((vertex) => vertex.multiplyScalar(TETRAHEDRON_RADIUS));
const TETRAHEDRON_FACES = [
  [0, 2, 1],
  [0, 1, 3],
  [0, 3, 2],
  [1, 2, 3],
] as const;

function getWorldViewport(width: number, height: number) {
  const worldHeight = 2 * 15 * Math.tan(FIELD_OF_VIEW / 2);
  return {
    width: (width / height) * worldHeight,
    height: worldHeight,
  };
}

function projectToScreen(
  point: THREE.Vector3,
  width: number,
  height: number,
) {
  const depth = 15 - point.z;
  if (depth <= 0.1) return undefined;

  const scale = height / (2 * Math.tan(FIELD_OF_VIEW / 2) * depth);
  return {
    x: width / 2 + point.x * scale,
    y: height / 2 - point.y * scale,
  };
}

function getParticleTransform(
  particle: Particle,
  isLogin: boolean,
  viewportWidth: number,
  viewportHeight: number,
) {
  const time = particle.t + particle.speed;
  const phase = 0;
  const scale = isLogin
    ? Math.min(viewportWidth * 0.062, viewportHeight * 0.064)
    : 1.5;
  let x = particle.baseX;
  let y = particle.baseY;
  let z = particle.baseZ;
  let particleScale = 0.15;

  if (particle.type === "squid") {
    const wave = particle.armMotion
      ? Math.sin(phase * 2 + particle.armMotion.phase) * particle.armMotion.amplitude
      : 0;
    x = (particle.baseX - 0.2) * scale;
    y = (particle.baseY + wave) * scale;
    z = particle.baseZ * scale;
    particleScale = (0.22 + Math.sin(time * 2) * 0.05) * scale;
  } else if (particle.type === "wake") {
    x = particle.baseX - particle.speed * 2;
    const spread = 1 + (2 - x) * 0.3;
    y = particle.baseY * spread;
    z = particle.baseZ * spread;
  } else if (particle.type === "plankton") {
    y = particle.baseY + particle.speed * 0.5;
    x = particle.baseX + Math.sin(time) * 1.5;
    y += Math.cos(time * 0.8) * 1.5;
    z += Math.cos(time * 0.8) * 1.5;
    particleScale = 0.08 + Math.sin(time) * 0.03;
  } else {
    x = Math.sin(time * 2) * 1.5;
    y = Math.cos(time * 2.5) * 1.5;
  }

  return {
    x,
    y,
    z,
    scale: particleScale,
    time,
  };
}

function drawStaticScene(
  canvas: HTMLCanvasElement,
  particles: Particle[],
  isLogin: boolean,
  isDark: boolean,
) {
  const context = canvas.getContext("2d");
  const bounds = canvas.getBoundingClientRect();
  if (!context || bounds.width === 0 || bounds.height === 0) return;

  const width = bounds.width;
  const height = bounds.height;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.globalCompositeOperation = isDark ? "lighter" : "source-over";
  context.globalAlpha = isDark ? 0.9 : 0.7;

  const paletteElement =
    canvas.closest<HTMLElement>('[data-illustration-palette="login"]') ??
    document.querySelector<HTMLElement>(".institutional-theme") ??
    document.documentElement;
  const palette = getComputedStyle(paletteElement);
  const colors = new Map<PaletteToken, string>();
  const particlesByColor = new Map<PaletteToken, Particle[]>();
  particles.forEach((particle) => {
    const { colorToken } = particle;
    if (!colors.has(colorToken)) {
      colors.set(colorToken, palette.getPropertyValue(colorToken).trim());
      particlesByColor.set(colorToken, []);
    }
    particlesByColor.get(colorToken)?.push(particle);
  });

  const rotation = isLogin ? LOGIN_ROTATION : HERO_ROTATION;
  const groupRotation = new THREE.Euler(0, Math.PI / 12, rotation);
  const viewport = getWorldViewport(width, height);
  const groupPosition = new THREE.Vector3(
    isLogin ? -viewport.width * 0.1 : 3.5,
    isLogin ? -viewport.height * 0.13 : -1,
    0,
  );
  const particleRotation = new THREE.Euler();
  const vertices = TETRAHEDRON_VERTICES.map(() => new THREE.Vector3());
  const particleCenter = new THREE.Vector3();
  const secondEdge = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const cameraDirection = new THREE.Vector3(0, 0, 1);

  particlesByColor.forEach((group, token) => {
    const color = colors.get(token);
    if (!color) return;

    context.beginPath();
    group.forEach((particle) => {
      const transform = getParticleTransform(
        particle,
        isLogin,
        viewport.width,
        viewport.height,
      );
      particleCenter.set(transform.x, transform.y, transform.z);
      particleRotation.set(transform.time, transform.time * 1.5, 0);
      vertices.forEach((vertex, index) => {
        vertex
          .copy(TETRAHEDRON_VERTICES[index])
          .multiplyScalar(transform.scale)
          .applyEuler(particleRotation)
          .add(particleCenter)
          .applyEuler(groupRotation)
          .add(groupPosition);
      });

      TETRAHEDRON_FACES.forEach(([first, second, third]) => {
        const a = vertices[first];
        const b = vertices[second];
        const c = vertices[third];
        normal.subVectors(b, a);
        secondEdge.subVectors(c, a);
        normal.cross(secondEdge);
        if (normal.dot(cameraDirection) <= 0) return;

        const projected = [a, b, c].map((vertex) => projectToScreen(vertex, width, height));
        if (projected.some((point) => !point)) return;
        const [start, middle, end] = projected;
        if (!start || !middle || !end) return;

        context.moveTo(start.x, start.y);
        context.lineTo(middle.x, middle.y);
        context.lineTo(end.x, end.y);
        context.closePath();
      });
    });

    context.fillStyle = color;
    context.fill();
  });
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
}

export default function LoginSquidFallback({ isLogin }: { isLogin: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useMemo(() => createParticles(), []);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let frame = 0;
    drawStaticScene(canvas, particles, isLogin, isDark);
    const scheduleDraw = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        drawStaticScene(canvas, particles, isLogin, isDark);
      });
    };

    const observer = typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(scheduleDraw);
    observer?.observe(canvas.parentElement ?? canvas);
    window.addEventListener("resize", scheduleDraw, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", scheduleDraw);
    };
  }, [isDark, isLogin, particles]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-squid-static=""
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
}
