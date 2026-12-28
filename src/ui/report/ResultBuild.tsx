import type { IconRef } from "../../art/iconIndex.ts";
import type { ItemDetailVm } from "../../view-models/inventory/inventoryVm.ts";
import type { ResultVm } from "../../view-models/report/resultVm.ts";
import { ArtIcon } from "../components/ArtIcon.tsx";
import { GearButton } from "../components/GearButton.tsx";
import { SkillList } from "./RunLists.tsx";

export interface ResultBuildProps {
  readonly result: ResultVm;
  readonly selectedId: number | null;
  readonly onOpen: (instanceId: number, opener: HTMLElement) => void;
}

function gearNote(item: ItemDetailVm): string {
  return [
    item.slotLabel,
    item.equipped && "Đang mặc",
    item.set && `Bộ ${item.set.name} ${item.set.count}/${item.set.total}`,
    item.legendary?.name,
  ]
    .filter(Boolean)
    .join(" · ");
}

function Gear({ result, selectedId, onOpen }: ResultBuildProps) {
  const { openCount, badges } = result.ring;
  return (
    <section>
      <h2>Trang bị</h2>
      <p class="report-numbers">
        Ngũ Hành Hoàn {openCount}/5 ·{" "}
        {badges.map((badge) => `${badge.name}: ${badge.status}`).join(" · ")}
      </p>
      {result.gearGroups.map((group) => (
        <div key={group.rarity.id} class="gear-group">
          <h3>
            {group.rarity.label} ({group.items.length})
          </h3>
          <ul>
            {group.items.map((item) => (
              <li key={item.instanceId}>
                <GearButton
                  item={item}
                  selected={item.instanceId === selectedId}
                  onOpen={(opener) => onOpen(item.instanceId, opener)}
                />
                <span>
                  {item.name} <span class="report-numbers">+{item.enhance}</span>
                  <small>{gearNote(item)}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

interface TextEntry {
  readonly text: string;
  readonly icon?: IconRef;
}

const textOnly = (text: string): TextEntry => ({ text });

function EntryText({ text, icon }: TextEntry) {
  if (!icon) return <>{text}</>;
  return (
    <span class="art-label">
      <ArtIcon icon={icon} fallback={null} />
      {text}
    </span>
  );
}

function TextList({
  title,
  titleIcon,
  entries,
}: {
  title: string;
  titleIcon?: IconRef;
  entries: readonly TextEntry[];
}) {
  if (entries.length === 0) return null;
  return (
    <section>
      <h2>
        {titleIcon && (
          <>
            <ArtIcon icon={titleIcon} fallback={null} />{" "}
          </>
        )}
        {title}
      </h2>
      <ul class="build-list">
        {entries.map((entry) => (
          <li key={entry.text}>
            <EntryText {...entry} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResultBuild(props: ResultBuildProps) {
  const { manuals, relic, forks, events, skills } = props.result;
  return (
    <>
      <section>
        <h2>Kỹ năng</h2>
        <SkillList skills={skills} />
      </section>
      <Gear {...props} />
      <TextList
        title="Bí Kíp"
        entries={manuals.map((manual) => ({
          text: `${manual.name}: ${manual.effects.join(", ")}`,
          icon: { group: "manual", id: manual.manualId },
        }))}
      />
      {relic && (
        <TextList
          title={`Di vật: ${relic.name}`}
          titleIcon={{ group: "relic", id: relic.relicId }}
          entries={[
            ...relic.benefits.map((text) => textOnly(`Lợi: ${text}`)),
            ...relic.drawbacks.map((text) => textOnly(`Hại: ${text}`)),
          ]}
        />
      )}
      <TextList title="Ngã rẽ" entries={forks.map(textOnly)} />
      <TextList title="Biến cố" entries={events.map(textOnly)} />
    </>
  );
}
