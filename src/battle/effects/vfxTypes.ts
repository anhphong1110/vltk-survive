import type { ElementId } from "../../contracts/elements.ts";
import type { SkillId } from "../../contracts/skills.ts";

export type VfxLayers = 1 | 2 | 3;

export type SkillVfxKind = "projectile" | "aoe" | "buff" | "ground";
export type ReducedMotionMode = "staticRing" | "fadeOnly";

export type SkillVfxAnchor = "caster" | "target";

export interface SkillVfxSpec {
  readonly skillId: SkillId;
  readonly anchor: SkillVfxAnchor;
  readonly kind: SkillVfxKind;
  readonly element: ElementId;
  readonly layers: VfxLayers;
  readonly lifetimeMs: number;
  readonly radiusSu?: number;
  readonly reducedMotionMode: ReducedMotionMode;
}
