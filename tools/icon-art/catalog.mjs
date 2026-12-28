import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const load = (path) =>
  import(pathToFileURL(resolve(process.argv[2], "src", path + ".ts")));
const ids = (specs) => specs.map((spec) => spec.id.split(":").at(-1));
const gear = await load("data/gear/templates");
const { ELEMENTS } = await load("contracts/elements");
const { GEM_TIERS } = await load("contracts/gear");
const catalog = {
  skills: ids((await load("data/skills/catalog")).ALL_SKILL_SPECS),
  gear: [...gear.REGULAR_TEMPLATE_SPECS, ...gear.SET_TEMPLATE_SPECS].map(
    (spec) => spec.defId.replace(/^gear:/, ""),
  ),
  legendary: ids((await load("data/gear/legendaries")).LEGENDARY_EFFECT_SPECS),
  manual: ids((await load("data/gear/manuals")).MANUAL_SPECS),
  potion: ids((await load("data/gear/potions")).POTION_CATALOG),
  relic: ids((await load("data/gear/relics")).RELIC_SPECS),
  event: ids((await load("data/events")).EVENT_SPECS),
  gem: ELEMENTS.flatMap((element) =>
    GEM_TIERS.map((tier) => `${element}-${tier}`),
  ),
  pickup: (await load("contracts/simEvents")).PICKUP_KINDS,
  affix: ids((await load("data/enemies/affixes")).ELITE_AFFIX_SPECS),
};
console.log(JSON.stringify(catalog));
