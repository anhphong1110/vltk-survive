import { render } from "preact";
import { describe, expect, test, vi } from "vitest";
import {
  MAX_ACTIVE_ENEMIES,
  SECT_SPECS,
} from "../../src/contracts/index.ts";
import { listenForToggle } from "../../src/debug/hotkey.ts";
import { mountDebugSandbox } from "../../src/debug/mountDebugSandbox.tsx";
import { SandboxController } from "../../src/debug/sandboxController.ts";
import { MemoryStorageAdapter, createSaveStore } from "../../src/save/index.ts";
import { GameShell } from "../../src/shell/gameShell.ts";
import { createHeadlessRenderer } from "./headlessRenderer.ts";

vi.mock("preact", async (original) => ({
  ...(await original<typeof import("preact")>()),
  render: vi.fn(),
}));

const STEP_MS = 1000 / 60;

function createSandbox() {
  let pending: ((nowMs: number) => void) | null = null;
  let nowMs = 0;
  const engine = createHeadlessRenderer();
  const store = createSaveStore(new MemoryStorageAdapter());
  const shell = new GameShell({
    engine,
    controls: {
      autoAim: true,
      applyAutoAim: () => {},
      sample: () => {},
      consumeActions: () => {},
      setActive: () => {},
      dispose: () => {},
    },
    ui: { update: () => {}, dispose: () => {} },
    store,
    touch: false,
    scheduler: {
      request: (frame) => {
        pending = frame;
        return 1;
      },
      cancel: () => {},
    },
  });
  const sandbox = new SandboxController(shell, engine);
  shell.start();
  shell.dispatch({ type: "newRun" });
  shell.dispatch({ type: "chooseSect", sectId: "huyenLoi" });
  const run = (frames: number): void => {
    for (let frame = 0; frame < frames; frame += 1) {
      nowMs += STEP_MS;
      pending?.(nowMs);
    }
  };
  return { engine, store, shell, sandbox, run };
}

function restartRun(shell: GameShell): void {
  shell.dispatch({ type: "restart" });
  shell.dispatch({ type: "confirm" });
  shell.dispatch({ type: "chooseSect", sectId: "huyenLoi" });
}

function key(code: string, target?: object, init: object = {}): Event {
  const event = new Event("keydown", { cancelable: true });
  Object.defineProperties(event, {
    code: { value: code },
    ...(target && { target: { value: target } }),
  });
  return Object.assign(event, init);
}

describe("hotkey and panel state", () => {
  test("toggles on F9 and backquote but not while typing or repeating", () => {
    const keys = new EventTarget();
    const toggle = vi.fn();
    const unlisten = listenForToggle(keys, toggle);
    keys.dispatchEvent(key("F9"));
    keys.dispatchEvent(key("Backquote"));
    keys.dispatchEvent(key("KeyF"));
    keys.dispatchEvent(key("F9", { closest: () => ({}) }));
    keys.dispatchEvent(key("F9", undefined, { repeat: true }));
    keys.dispatchEvent(key("F9", undefined, { ctrlKey: true }));
    keys.dispatchEvent(key("Backquote", undefined, { shiftKey: true }));
    expect(toggle).toHaveBeenCalledTimes(2);
    unlisten();
    keys.dispatchEvent(key("F9"));
    expect(toggle).toHaveBeenCalledTimes(2);
  });

  test("starts closed and inactive, then notifies when toggled", () => {
    const { sandbox } = createSandbox();
    const changed = vi.fn();
    sandbox.onChange = changed;
    expect(sandbox.open).toBe(false);
    expect(sandbox.active).toBe(false);
    sandbox.toggle();
    expect(sandbox.open).toBe(true);
    sandbox.toggle();
    expect(sandbox.active).toBe(false);
    expect(changed).toHaveBeenCalledTimes(2);
  });
});

describe("telemetry", () => {
  test("reports performance, entity counts and hero state", () => {
    const { sandbox, run, engine } = createSandbox();
    engine.drawCalls = 23;
    run(30);
    const rows = Object.fromEntries(sandbox.telemetry());
    expect(rows["FPS (TB)"]).toBe("60.0");
    expect(rows["Frame p95"]).toBe("16.7 ms");
    expect(rows["Draw calls"]).toBe("23");
    expect(rows["Quái"]).toMatch(new RegExp(`^\\d+/${MAX_ACTIVE_ENEMIES}$`));
    expect(rows["Phái"]).toBe("Huyền Lôi Tông");
    expect(rows["Màn"]).toBe("1/30 (fighting)");
  });
});

describe("wave controls", () => {
  test("jumps to density and boss waves and clamps the range", () => {
    const { shell, sandbox, run } = createSandbox();
    for (const [requested, wave] of [
      [5, 5],
      [10, 10],
      [1, 1],
      [99, 30],
      [-3, 1],
    ] as const) {
      shell.togglePause();
      sandbox.jumpToWave(requested);
      expect(shell.paused).toBe(false);
      expect(sandbox.wave).toBe(wave);
      expect(shell.session.sim.snapshot.tick).toBe(0);
    }
    sandbox.jumpToWave(5);
    run(3);
    const { enemies, hostileKinds, hero } = shell.session.sim.snapshot;
    expect(hostileKinds[enemies.kindIndex[0]!]).toBe("traiChuHacLam");
    expect(hero.level).toBeGreaterThan(1);
  });

  test("clears the current wave, ending in victory on the last one", () => {
    const { shell, sandbox, run } = createSandbox();
    run(3);
    sandbox.clearWave();
    run(3);
    expect(shell.session.phase).toBe("intermission");
    expect(shell.session.enemiesRemaining).toBe(0);
    sandbox.jumpToWave(30);
    sandbox.clearWave();
    run(3);
    expect(shell.session.phase).toBe("victory");
  });

  test("god mode survives lethal hits and restores the shield when off", () => {
    const { shell, sandbox, run } = createSandbox();
    sandbox.jumpToWave(10);
    const { hero } = shell.session.sim.snapshot;
    hero.shield = 25;
    sandbox.toggleGodMode();
    hero.hp = 1;
    run(600);
    expect(shell.session.phase).not.toBe("defeat");
    expect(hero.hp).toBe(hero.maxHp);
    sandbox.toggleGodMode();
    expect(hero.shield).toBe(25);
  });

  test("god mode and healing do nothing after defeat", () => {
    const { shell, sandbox, run } = createSandbox();
    const { hero } = shell.session.sim.snapshot;
    for (let frame = 0; frame < 7200; frame += 60) {
      if (shell.session.phase === "defeat") break;
      hero.hp = Math.min(hero.hp, 1);
      run(60);
    }
    expect(shell.session.phase).toBe("defeat");
    const { hp, shield } = hero;
    sandbox.setGodMode(true);
    sandbox.healHero();
    expect(sandbox.godMode).toBe(false);
    expect([hero.hp, hero.shield]).toEqual([hp, shield]);
    expect(shell.session.sandboxMode).toBe(false);
  });

  test.each([
    ["wave jump", (sandbox: SandboxController) => sandbox.jumpToWave(2)],
    ["god mode", (sandbox: SandboxController) => sandbox.setGodMode(true)],
    ["heal", (sandbox: SandboxController) => sandbox.healHero()],
    ["clear wave", (sandbox: SandboxController) => sandbox.clearWave()],
  ])("%s marks the session as sandbox until restart", (_name, cheat) => {
    const { shell, sandbox } = createSandbox();
    expect(shell.session.sandboxMode).toBe(false);
    cheat(sandbox);
    expect(shell.session.sandboxMode).toBe(true);
    restartRun(shell);
    expect(shell.session.sandboxMode).toBe(false);
  });

  test("never overwrite the saved run or record unlocks", () => {
    const { shell, store, sandbox, run } = createSandbox();
    const saved = store.load("runInProgress").data;
    const meta = store.load("meta").data;
    expect(saved).not.toBeNull();
    sandbox.jumpToWave(30);
    sandbox.clearWave();
    run(3);
    expect(shell.model.flow.screen).toBe("results");
    expect(store.load("runInProgress").data).toEqual(saved);
    expect(store.load("meta").data).toEqual(meta);
    shell.dispatch({ type: "restart" });
    expect(shell.model.flow.confirm).toBe("replaceRun");
  });
});

describe("mounting", () => {
  test("shows the badge for ?debug and cleans up on unmount", () => {
    const container = { className: "", remove: vi.fn() };
    const parent = { append: vi.fn() };
    const keys = Object.assign(new EventTarget(), {
      location: { search: "?debug=1" },
    });
    const removed = vi.spyOn(keys, "removeEventListener");
    vi.stubGlobal("window", keys);
    vi.stubGlobal("document", { createElement: () => container });
    const { engine, shell } = createSandbox();

    const unmount = mountDebugSandbox(
      parent as unknown as HTMLElement,
      shell,
      engine,
    );
    expect(parent.append).toHaveBeenCalledWith(container);
    expect(render).toHaveBeenCalledTimes(1);
    unmount();

    expect(removed).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(render).toHaveBeenLastCalledWith(null, container);
    expect(container.remove).toHaveBeenCalled();
    expect(shell.probe).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe("sect switching", () => {
  test("swaps between both sects on the same wave with their own skills", () => {
    const { shell, sandbox, run } = createSandbox();
    sandbox.jumpToWave(5);
    sandbox.switchSect("lietHoa");
    run(120);
    expect(sandbox.sectId).toBe("lietHoa");
    expect(sandbox.wave).toBe(5);
    const { activeSkills } = shell.session.run.hero;
    expect(SECT_SPECS.lietHoa.activeSkills).toEqual(
      expect.arrayContaining(activeSkills.map((skill) => skill.skillId)),
    );
    expect(shell.session.sim.snapshot.tick).toBeGreaterThan(0);
    sandbox.switchSect("huyenLoi");
    run(3);
    expect(sandbox.sectId).toBe("huyenLoi");
  });
});
