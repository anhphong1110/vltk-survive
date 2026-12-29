import { AudioDirector } from "../audio/director.ts";
import type { AudioPort } from "../audio/types.ts";
import { FIXED_DT_SECONDS } from "../contracts/constants.ts";
import type { SimInput } from "../contracts/sim.ts";
import type { SimEvent } from "../contracts/simEvents.ts";
import { SECTS, type SectId } from "../contracts/skills.ts";
import type { WorldSnapshot } from "../contracts/snapshot.ts";
import type { SaveStore } from "../save/store.ts";
import { createIdleInput } from "../sim/fixture.ts";
import type { Run } from "../sim/run.ts";
import {
  AppModel,
  type AppAction,
  type AppVm,
  type FrameStats,
} from "../view-models/app/appModel.ts";
import { stageToPlay } from "../view-models/app/gameSaves.ts";
import { canPlaySect } from "../view-models/app/sectSelectVm.ts";
import { HUD_INTERVAL_MS } from "../view-models/hud/hudVm.ts";
import type { ArtState, BattleRenderer } from "./battleRenderer.ts";
import { FixedStepClock } from "./fixedStep.ts";
import { screenAngleOfGround } from "./groundProjection.ts";
import { createHeroBuildCache } from "./heroBuild.ts";
import { ResultHold } from "./resultHold.ts";
import { ResumeGrace } from "./resumeGrace.ts";
import { WaveSession } from "./waveSession.ts";

export interface ShellControls {
  autoAim: boolean;
  applyAutoAim(autoAim: boolean, gamepadAutoAim: boolean): void;
  poll?(nowMs: number): void;
  rumble?(
    settings: { screenShake: boolean; reducedMotion?: boolean },
    nowMs: number,
  ): void;
  sample(input: SimInput, heroX: number, heroZ: number): void;
  consumeActions(): void;
  setActive(active: boolean): void;
  dispose(): void;
}

export interface ArtStatus {
  readonly state: ArtState;
  readonly inBattle: boolean;
  readonly zoneArtFailed: boolean;
}

export interface ShellUi {
  update(vm: Readonly<AppVm>, art: ArtStatus): void;
  dispose(): void;
}

export interface FrameScheduler {
  request(frame: (nowMs: number) => void): number;
  cancel(handle: number): void;
}

export interface FrameProbe {
  beforeStep(): void;
  beforeRender(nowMs: number): void;
}

export interface GameShellOptions {
  readonly engine: BattleRenderer;
  readonly controls: ShellControls;
  readonly ui: ShellUi;
  readonly store: SaveStore;
  readonly touch: boolean;
  readonly nextSeed?: () => number;
  readonly scheduler?: FrameScheduler;
  readonly audio?: AudioPort;
}

type MenuArtScreen = "title" | "sectSelect";

const BROWSER_SCHEDULER: FrameScheduler = {
  request: (frame) => requestAnimationFrame(frame),
  cancel: (handle) => cancelAnimationFrame(handle),
};

export class GameShell {
  readonly session = new WaveSession();
  readonly model: AppModel;
  probe: FrameProbe | null = null;
  private readonly clock = new FixedStepClock();
  private readonly grace = new ResumeGrace();
  private readonly resultHold = new ResultHold();
  private readonly buildOf = createHeroBuildCache();
  private readonly input = createIdleInput();
  private readonly frameSnapshot: {
    world: Readonly<WorldSnapshot>;
    interpolation: number;
  } = { world: this.session.sim.snapshot, interpolation: 0 };
  private readonly scheduler: FrameScheduler;
  private readonly director: AudioDirector | null;
  private handle: number | null = null;
  private nowMs = 0;
  private lastHudMs = Number.NEGATIVE_INFINITY;
  private shownArtState: ArtState | null = null;
  private shownZoneArtFailed = false;
  private menuArtAsked: MenuArtScreen | null = null;
  private preparedSerial = 0;
  private preparedWave = 0;
  private preparedAhead = false;

  constructor(private readonly options: GameShellOptions) {
    this.scheduler = options.scheduler ?? BROWSER_SCHEDULER;
    this.director = options.audio ? new AudioDirector(options.audio) : null;
    this.model = new AppModel({
      session: this.session,
      store: options.store,
      touch: options.touch,
      nextSeed: options.nextSeed ?? (() => 1),
      applyAutoAim: (autoAim, gamepadAutoAim) => {
        options.controls.applyAutoAim(autoAim, gamepadAutoAim);
      },
    });
  }

  start(): void {
    if (this.handle !== null) return;
    this.clock.reset();
    this.syncInput();
    this.publish();
    this.handle = this.scheduler.request(this.frame);
  }

  dispatch(action: AppAction): void {
    if (this.resultHold.active && action.type !== "toggleMute") return;
    const serial = this.model.runSerial;
    const wasPaused = this.paused;
    this.model.dispatch(action);
    this.director?.acted(action.type, this.session.run);
    if (this.model.runSerial !== serial) {
      this.clock.reset();
      this.flushInput();
    }
    this.updateGrace(wasPaused, serial);
    this.syncInput();
    this.publish();
  }

  get paused(): boolean {
    const { overlay, confirm } = this.model.flow;
    return overlay !== null || confirm !== null;
  }

  togglePause(): void {
    this.dispatch({ type: "togglePause" });
  }

  loadRun(run: Run): void {
    this.model.loadRun(run);
    this.resume();
  }

  resume(): void {
    this.model.resume();
    this.clock.reset();
    this.flushInput();
    this.grace.cancel();
    this.resultHold.cancel();
    this.model.resuming = false;
    this.syncInput();
    this.publish();
  }

  refresh(): void {
    this.publish();
  }

  dispose(): void {
    if (this.handle !== null) this.scheduler.cancel(this.handle);
    this.handle = null;
    this.options.controls.dispose();
    this.options.ui.dispose();
    this.options.engine.dispose();
    this.options.audio?.dispose();
  }

  private readonly frame = (nowMs: number): void => {
    this.handle = this.scheduler.request(this.frame);
    this.nowMs = nowMs;
    this.options.controls.poll?.(nowMs);
    this.watchArt();
    this.advance(nowMs);
    this.draw();
    this.observeAudio();
    if (this.resultHold.finishes(nowMs)) this.publish();
    if (this.model.simulating && nowMs - this.lastHudMs >= HUD_INTERVAL_MS) {
      this.publishChanges();
    }
  };

  private watchArt(): void {
    const { artState, zoneArtFailed } = this.options.engine;
    if (
      artState === this.shownArtState &&
      zoneArtFailed === this.shownZoneArtFailed
    ) {
      return;
    }
    this.publish();
  }

  private advance(nowMs: number): void {
    if (this.options.engine.artState !== "ready") return this.holdForArt(nowMs);
    if (this.grace.active) return this.countDown(nowMs);
    if (!this.model.simulating) return this.clock.hold(nowMs);
    const steps = this.clock.advance(nowMs);
    this.options.engine.perf.recordSimulation(
      this.clock.elapsedSeconds,
      steps * FIXED_DT_SECONDS,
    );
    this.simulate(steps);
  }

  private holdForArt(nowMs: number): void {
    this.clock.hold(nowMs);
    this.options.controls.consumeActions();
    if (this.grace.active) this.grace.arm();
  }

  private countDown(nowMs: number): void {
    this.clock.hold(nowMs);
    this.options.controls.consumeActions();
    if (!this.grace.finishes(nowMs)) return;
    this.model.resuming = false;
    this.publish();
  }

  private updateGrace(wasPaused: boolean, serial: number): void {
    if (this.model.runSerial !== serial || !this.model.simulating) {
      this.grace.cancel();
    } else if (wasPaused) {
      this.grace.arm();
    }
    if (wasPaused !== this.paused) this.flushInput();
    this.model.resuming = this.grace.active;
  }

  private flushInput(): void {
    this.options.controls.consumeActions();
    Object.assign(this.input, {
      moveX: 0,
      moveZ: 0,
      dash: false,
      buffSlot0: false,
      buffSlot1: false,
    });
  }

  private simulate(steps: number): void {
    const { controls } = this.options;
    for (let step = 0; step < steps && this.model.simulating; step += 1) {
      const { hero } = this.session.sim.snapshot;
      controls.sample(this.input, hero.x, hero.z);
      this.probe?.beforeStep();
      this.session.step(this.input, this.showEffect);
      controls.consumeActions();
      if (this.model.syncRun()) {
        if (this.heroIsFalling()) this.resultHold.start(this.nowMs);
        this.syncInput();
        this.publish();
      }
    }
  }

  private heroIsFalling(): boolean {
    return (
      this.model.flow.screen === "results" &&
      this.session.phase === "defeat" &&
      !this.model.settings.reducedMotion
    );
  }

  private syncInput(): void {
    this.options.controls.setActive(
      this.model.simulating && this.options.engine.artState !== "failed",
    );
  }

  private observeAudio(): void {
    const held =
      this.options.engine.artState !== "ready" || this.grace.active;
    this.director?.observe(this.model, this.session.run, held);
  }

  private readonly showEffect = (event: SimEvent): void => {
    this.director?.event(event, this.session.run);
    if (event.type === "heroDamaged" || event.type === "legendaryTriggered") {
      this.options.controls.rumble?.(this.model.settings, this.nowMs);
    }
    if (event.type === "subWaveStarted") {
      this.model.cueSubWave(
        event,
        screenAngleOfGround(event.spawnAngleRadians),
      );
    }
    this.options.engine.showEvent(
      event,
      this.session.sim.snapshot,
      this.buildOf(this.session.run),
      this.nowMs,
      this.model.settings.graphicsQuality,
    );
  };

  private draw(): void {
    const { session, frameSnapshot } = this;
    frameSnapshot.world = session.sim.snapshot;
    frameSnapshot.interpolation =
      session.phase === "fighting" ? this.clock.alpha : 1;
    this.options.engine.applyMotionSettings(this.model.settings);
    this.probe?.beforeRender(this.nowMs);
    this.options.engine.render(frameSnapshot, this.nowMs);
  }

  private publish(): void {
    this.prepareWaveArt();
    this.observeAudio();
    this.show(this.model.view(this.frameStats()));
  }

  private prepareWaveArt(): void {
    const { screen } = this.model.flow;
    if (screen === "title" || screen === "sectSelect") this.prepareMenuArt(screen);
    else if (screen === "run") this.prepareRunArt();
  }

  private prepareMenuArt(screen: MenuArtScreen): void {
    if (this.menuArtAsked === screen) return;
    this.menuArtAsked = screen;
    const saved = this.options.store.load("runInProgress").data;
    if (screen === "sectSelect") {
      this.prepareSectChoice(saved?.hero.sectId ?? this.session.run.hero.sectId);
    } else {
      this.options.engine.prepareWave(
        saved ? stageToPlay(saved) : 1,
        saved?.hero.sectId ?? "huyenLoi",
      );
    }
  }

  private prepareSectChoice(lastPlayed: SectId): void {
    const meta = this.options.store.load("meta").data;
    this.options.engine.prepareWave(1, lastPlayed);
    for (const sect of SECTS) {
      if (sect !== lastPlayed && canPlaySect(sect, meta)) {
        this.options.engine.prepareSect(sect);
      }
    }
  }

  private prepareRunArt(): void {
    this.menuArtAsked = null;
    const { runSerial } = this.model;
    const { wave, phase } = this.session;
    if (runSerial !== this.preparedSerial || wave !== this.preparedWave) {
      this.preparedSerial = runSerial;
      this.preparedWave = wave;
      this.preparedAhead = false;
      this.options.engine.prepareWave(wave, this.session.run.hero.sectId);
    }
    if (this.preparedAhead || phase === "fighting") return;
    this.preparedAhead = true;
    this.options.engine.prepareAhead(wave);
  }

  private publishChanges(): void {
    const vm = this.model.changedView(this.frameStats());
    if (vm !== null) this.show(vm);
  }

  private show(vm: Readonly<AppVm>): void {
    const { artState: state, zoneArtFailed } = this.options.engine;
    if (state !== this.shownArtState) this.syncInput();
    this.shownArtState = state;
    this.shownZoneArtFailed = zoneArtFailed;
    this.options.ui.update(this.resultHold.active ? { ...vm, result: null } : vm, {
      state,
      inBattle: this.model.simulating,
      zoneArtFailed,
    });
  }

  private frameStats(): FrameStats {
    const perf = this.options.engine.perf.sample();
    this.lastHudMs = this.nowMs;
    return {
      autoAim: this.options.controls.autoAim,
      fps: Math.round(perf.averageFps),
      drawCalls: perf.drawCalls,
    };
  }
}
