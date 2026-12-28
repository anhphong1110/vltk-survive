import type { LegendaryBlockVm } from "../../view-models/inventory/inventoryVm.ts";
import { ArtIcon } from "./ArtIcon.tsx";
import { LegendarySeal } from "./gearIcons.tsx";

export function LegendaryBlock({ block }: { block: LegendaryBlockVm }) {
  return (
    <section class="legend-block" aria-label={`Truyền Thuyết ${block.name}`}>
      <h4>
        <ArtIcon
          icon={{ group: "legendary", id: block.effectId }}
          fallback={<LegendarySeal />}
        />{" "}
        {block.name}
      </h4>
      <ul class="legend-skills" aria-label="Chiêu bị thay đổi">
        {block.skills.map((skill) => (
          <li key={skill.name} class={`element-${skill.elementId}`}>
            <span class="legend-glyph" aria-hidden="true">
              {skill.skillId ? (
                <ArtIcon
                  icon={{ group: "skills", id: skill.skillId }}
                  fallback={skill.glyph}
                />
              ) : (
                skill.glyph
              )}
            </span>
            {skill.name}
            {!skill.learned && " (chưa học)"}
          </li>
        ))}
      </ul>
      <p>
        <strong>Trước:</strong> {block.before}
      </p>
      <p>
        <strong>→ Sau:</strong> {block.after}
      </p>
      <p>
        <strong>Điều kiện:</strong> {block.condition}
      </p>
      <p>
        <strong>Hồi chiêu:</strong> {block.cooldown}
      </p>
    </section>
  );
}
