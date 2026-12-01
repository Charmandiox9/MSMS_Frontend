export const PARTICLE_COUNTS = {
  squid: 3000,
  wake: 280,
  roaming: 100,
  plankton: 370,
} as const;

export const TOTAL_PARTICLES = Object.values(PARTICLE_COUNTS).reduce(
  (total, count) => total + count,
  0,
);

export const ARM_ROOT_X = 0.55;
export const ARM_COUNT = 8;
export const SQUID_PHASE_SPEED = 0.8;
export const LOGIN_ROTATION = Math.PI / 8;
export const HERO_ROTATION = Math.PI / 6;

export type PaletteToken =
  | "--illustration-primary"
  | "--illustration-secondary"
  | "--illustration-fin"
  | "--illustration-accent"
  | "--illustration-highlight"
  | "--illustration-tentacle"
  | "--illustration-current"
  | "--illustration-ink"
  | "--illustration-plankton-a"
  | "--illustration-plankton-b";

export type Particle = {
  type: keyof typeof PARTICLE_COUNTS;
  baseX: number;
  baseY: number;
  baseZ: number;
  t: number;
  speed: number;
  colorToken: PaletteToken;
  mx: number;
  my: number;
  armMotion?: { phase: number; amplitude: number };
};

function createRandomGenerator() {
  let seed = 58_713;

  return () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return (seed - 1) / 2_147_483_646;
  };
}

function createArmShape(isLong: boolean, random: () => number) {
  const index = Math.floor(random() * (isLong ? 2 : ARM_COUNT));
  const progress = random();
  const side = index === 0 ? -1 : 1;
  const angle = isLong ? side * Math.PI / 3 : (index / ARM_COUNT) * Math.PI * 2;
  const spread = 0.45 + progress * (isLong ? 1.55 : 0.95);
  const verticalSpread = spread * (isLong ? 0.7 : 1);
  const curl = progress ** 2;
  const thickness = (1 - progress) * (isLong ? 0.16 : 0.32);
  const length = isLong ? 5.1 : 3.25 + Math.cos(angle) * 0.45;

  return {
    x: ARM_ROOT_X - progress * length,
    y: Math.sin(angle) * verticalSpread - curl * 0.5 + (random() - 0.5) * thickness,
    z: Math.cos(angle) * spread + (random() - 0.5) * thickness,
    motion: {
      phase: -progress * Math.PI + angle * 0.35,
      amplitude: curl * (isLong ? 0.48 : 0.36),
    },
  };
}

export function createParticles(): Particle[] {
  const random = createRandomGenerator();
  const particles: Particle[] = [];

  for (let index = 0; index < PARTICLE_COUNTS.squid; index += 1) {
    let x = 0;
    let y = 0;
    let z = 0;
    let colorToken: PaletteToken;
    let armMotion: Particle["armMotion"];
    const region = random();

    if (region < 0.45) {
      x = random() * 5;
      const maxRadius =
        x < 1.5
          ? (1 - ((x - 1.5) / 1.5) ** 2) * 1.2
          : (1 - ((x - 1.5) / 3.5) ** 2) * 1.2;
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * maxRadius;
      y = Math.sin(angle) * radius;
      z = Math.cos(angle) * radius;
      colorToken = random() > 0.2 ? "--illustration-primary" : "--illustration-secondary";
    } else if (region < 0.6) {
      x = 3 + random() * 2;
      const finWidth = (x - 3) * 1.5;
      y = (random() > 0.5 ? 1 : -1) * (0.2 + random() * finWidth);
      z = (random() - 0.5) * 0.4;
      colorToken = "--illustration-fin";
    } else if (region < 0.65) {
      x = 0.5 + (random() - 0.5) * 0.4;
      const side = random() > 0.5 ? 1 : -1;
      y = (random() - 0.5) * 0.4;
      z = side * 0.65 + (random() - 0.5) * 0.25;
      colorToken = "--illustration-ink";
    } else {
      const isLong = region > 0.9;
      const arm = createArmShape(isLong, random);
      x = arm.x;
      y = arm.y;
      z = arm.z;
      armMotion = arm.motion;
      colorToken = random() < 0.16
        ? "--illustration-highlight"
        : isLong ? "--illustration-tentacle" : "--illustration-secondary";
    }

    particles.push({
      type: "squid",
      baseX: x,
      baseY: y,
      baseZ: z,
      t: random() * 100,
      speed: 0.001 + random() * 0.004,
      colorToken,
      armMotion,
      mx: 0,
      my: 0,
    });
  }

  for (let index = 0; index < PARTICLE_COUNTS.wake; index += 1) {
    particles.push({
      type: "wake",
      baseX: 3 + random() * 12,
      baseY: (random() - 0.5) * 1.5,
      baseZ: (random() - 0.5) * 1.5,
      t: random() * 100,
      speed: 0.01 + random() * 0.015,
      colorToken: random() > 0.5 ? "--illustration-current" : "--illustration-highlight",
      mx: 0,
      my: 0,
    });
  }

  for (let index = 0; index < PARTICLE_COUNTS.roaming; index += 1) {
    particles.push({
      type: "roaming",
      baseX: (random() - 0.5) * 20,
      baseY: (random() - 0.5) * 20,
      baseZ: (random() - 0.5) * 10,
      t: random() * 100,
      speed: 0.005 + random() * 0.01,
      colorToken: random() > 0.8 ? "--illustration-highlight" : "--illustration-current",
      mx: 0,
      my: 0,
    });
  }

  for (let index = 0; index < PARTICLE_COUNTS.plankton; index += 1) {
    particles.push({
      type: "plankton",
      baseX: (random() - 0.5) * 35,
      baseY: (random() - 0.5) * 25,
      baseZ: -4 - random() * 12,
      t: random() * 100,
      speed: 0.002 + random() * 0.005,
      colorToken: random() > 0.5 ? "--illustration-plankton-a" : "--illustration-plankton-b",
      mx: 0,
      my: 0,
    });
  }

  return particles;
}
