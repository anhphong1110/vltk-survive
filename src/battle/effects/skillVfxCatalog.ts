import type { ManualId } from "../../contracts/gear.ts";
import type { SkillId, SkillVariantId } from "../../contracts/skills.ts";
import { manualEffects } from "../../data/gear/aggregate.ts";
import {
  buffWardRadius,
  deliveryAoeRadius,
  type SkillEffect,
  type SkillDelivery,
  type SkillSpec,
} from "../../data/schema.ts";
import { ALL_SKILL_SPECS } from "../../data/skills/catalog.ts";
import type { SkillVfxAnchor, SkillVfxSpec } from "./vfxTypes.ts";

export const SHIELD_BREAK_PULSE_SU = 110;
export const M30_SWAP_CUE_MS = 1600;

type SkillVfxStyle = Pick<SkillVfxSpec, "kind" | "lifetimeMs">;

const SKILL_VFX_STYLES: Readonly<Record<SkillId, SkillVfxStyle>> = {
  lienLoi: style("projectile", 160),
  loiTrong: style("aoe", 320),
  tranPhu: style("ground", 340),
  thienTeTanLoi: style("aoe", 240),
  loiKiemTran: style("projectile", 200),
  lietDiaChan: style("aoe", 300),
  hoTheLoiCuong: style("buff", 340),
  danLoiQuyNguyen: style("buff", 300),
  hoaTienLienChau: style("projectile", 200),
  phiDaoHoiToan: style("projectile", 260),
  viemBocTram: style("aoe", 240),
  hoaVuManThien: style("ground", 380),
  xichViemXung: style("aoe", 300),
  phuongHoangNietBan: style("aoe", 380),
  phanThanQuyet: style("buff", 360),
  nhienHuyetCong: style("buff", 320),
  loiTruongTran: style("aoe", 260),
  thienLoiVong: style("ground", 340),
  nguLoiOanhDinh: style("aoe", 240),
  banThachLoiGiap: style("buff", 320),
  hoaLienTram: style("aoe", 240),
  chuTuocAn: style("aoe", 320),
  cuuDuongLienHoa: style("projectile", 260),
  duongViemHoTam: style("buff", 360),
};

function style(kind: SkillVfxSpec["kind"], lifetimeMs: number): SkillVfxStyle {
  return { kind, lifetimeMs };
}

function hitboxRadiusSu(
  spec: SkillSpec,
  variantId: SkillVariantId | null,
): number | undefined {
  if (spec.kind === "buff") {
    const warded = spec.ward ? buffWardRadius(spec.ward) : null;
    return spec.aoeRadius ?? warded ?? undefined;
  }
  const variant = spec.variants.find((entry) => entry.id === variantId);
  const delivery = variant?.delivery ?? spec.delivery;
  switch (delivery.kind) {
    case "projectile":
    case "boomerang":
      return delivery.projectileRadius;
    case "dash":
      return delivery.halfWidth;
    default:
      return deliveryAoeRadius(delivery) ?? undefined;
  }
}

function anchorOf(spec: SkillSpec): SkillVfxAnchor {
  return spec.kind !== "buff" && spec.delivery.kind === "strike"
    ? "target"
    : "caster";
}

function createSpec(spec: SkillSpec): SkillVfxSpec {
  return {
    ...SKILL_VFX_STYLES[spec.id],
    anchor: anchorOf(spec),
    skillId: spec.id,
    element: spec.element,
    radiusSu: hitboxRadiusSu(spec, null),
  };
}

function novaRadius(effects: readonly SkillEffect[]): number | undefined {
  for (const effect of effects) {
    if (effect.kind === "nova") return effect.radius;
  }
  return undefined;
}

const NOVA_RADII = new Map<SkillId | SkillVariantId, number | undefined>(
  ALL_SKILL_SPECS.flatMap((spec) =>
    spec.kind === "buff"
      ? []
      : [spec, ...spec.variants].map(
          (form) => [form.id, novaRadius(form.effects)] as const,
        ),
  ),
);

export function skillNovaRadiusSu(
  skillId: SkillId,
  variantId: SkillVariantId | null,
): number | undefined {
  return NOVA_RADII.get(variantId ?? skillId);
}

const SPECS_BY_ID = new Map<SkillId, SkillSpec>(
  ALL_SKILL_SPECS.map((spec) => [spec.id, spec]),
);

export function skillWindupSeconds(skillId: SkillId): number | undefined {
  const spec = SPECS_BY_ID.get(skillId);
  return spec && spec.kind !== "buff" ? spec.phases.windup : undefined;
}

export function skillActiveSeconds(skillId: SkillId): number | undefined {
  const spec = SPECS_BY_ID.get(skillId);
  return spec && spec.kind !== "buff" ? spec.phases.active : undefined;
}

export function skillDurationScale(
  skillId: SkillId,
  variantId: SkillVariantId | null,
  manualIds: readonly ManualId[],
): number {
  const spec = SPECS_BY_ID.get(skillId);
  if (!spec || spec.kind === "buff") return 1;
  const variant = spec.variants.find((entry) => entry.id === variantId);
  const tags = variant?.tags ?? spec.tags;
  return manualEffects(manualIds).reduce(
    (scale, effect) =>
      effect.kind === "tagParam" &&
      effect.param === "durationPct" &&
      tags.includes(effect.tag)
        ? scale + effect.value
        : scale,
    1,
  );
}

export function skillDelivery(
  skillId: SkillId,
  variantId: SkillVariantId | null,
): SkillDelivery | undefined {
  const spec = SPECS_BY_ID.get(skillId);
  if (!spec || spec.kind === "buff") return undefined;
  const variant = spec.variants.find((entry) => entry.id === variantId);
  return variant?.delivery ?? spec.delivery;
}

export function skillEffect<Kind extends SkillEffect['kind']>(
  skillId: SkillId,
  variantId: SkillVariantId | null,
  kind: Kind,
): Extract<SkillEffect, { kind: Kind }> | undefined {
  const spec = SPECS_BY_ID.get(skillId);
  if (!spec || spec.kind === "buff") return undefined;
  const form = spec.variants.find((entry) => entry.id === variantId) ?? spec;
  return form.effects.find(
    (effect): effect is Extract<SkillEffect, { kind: Kind }> => effect.kind === kind,
  );
}

export function skillWardKnockback(skillId: SkillId) {
  const spec = SPECS_BY_ID.get(skillId);
  return spec?.kind === "buff" ? (spec.ward?.knockback ?? undefined) : undefined;
}

export function skillExplosionRadiusSu(
  skillId: SkillId,
  variantId: SkillVariantId | null,
): number | undefined {
  return skillEffect(skillId, variantId, "explosion")?.radius;
}

export const SKILL_VFX_SPECS = Object.fromEntries(
  ALL_SKILL_SPECS.map((spec) => [spec.id, createSpec(spec)]),
) as Readonly<Record<SkillId, SkillVfxSpec>>;

export function skillLifeSeconds(skillId: SkillId): number {
  return SKILL_VFX_SPECS[skillId].lifetimeMs / 1000;
}

const VARIANT_RADII = new Map<SkillVariantId, number | undefined>(
  ALL_SKILL_SPECS.flatMap((spec) =>
    spec.kind === "buff"
      ? []
      : spec.variants.map(
          (variant) =>
            [variant.id, hitboxRadiusSu(spec, variant.id)] as const,
        ),
  ),
);

export function skillRadiusSu(
  skillId: SkillId,
  variantId: SkillVariantId | null,
): number | undefined {
  if (variantId === null) return SKILL_VFX_SPECS[skillId].radiusSu;
  return VARIANT_RADII.get(variantId) ?? SKILL_VFX_SPECS[skillId].radiusSu;
}
