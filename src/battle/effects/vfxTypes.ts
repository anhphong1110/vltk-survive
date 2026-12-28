import type { ElementId } from "../../contracts/elements.ts";
import type { SkillId } from "../../contracts/skills.ts";

export type SkillVfxKind = "projectile" | "aoe" | "buff" | "ground";

export type SkillVfxAnchor = "caster" | "target";

export interface SkillVfxSpec {
  readonly skillId: SkillId;
  readonly anchor: SkillVfxAnchor;
  readonly kind: SkillVfxKind;
  readonly element: ElementId;
  readonly lifetimeMs: number;
  readonly radiusSu?: number;
}
