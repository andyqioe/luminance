export interface Spring {
  position: number;
  velocity: number;
  target: number;
}

export interface SpringForce {
  stiffness: number;
  damping: number;
}

export const make_spring = (position: number): Spring => ({ position, velocity: 0, target: position });

export function step_spring(spring: Spring, { stiffness, damping }: SpringForce, delta_s: number): void {
  const pull = (spring.target - spring.position) * stiffness - spring.velocity * damping;
  spring.velocity += pull * delta_s;
  spring.position += spring.velocity * delta_s;
}

export function settle_spring(spring: Spring): void {
  spring.position = spring.target;
  spring.velocity = 0;
}

export const spring_energy = ({ position, velocity, target }: Spring): number =>
  Math.abs(target - position) + Math.abs(velocity) * 0.05;
