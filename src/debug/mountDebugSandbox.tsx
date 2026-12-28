import { render } from "preact";
import type { BattleRenderer } from "../shell/battleRenderer.ts";
import type { GameShell } from "../shell/gameShell.ts";
import { listenForToggle } from "./hotkey.ts";
import { SandboxController } from "./sandboxController.ts";
import { DebugView } from "./ui/DebugPanel.tsx";

export function mountDebugSandbox(
  parent: HTMLElement,
  shell: GameShell,
  engine: Pick<BattleRenderer, "perf">,
): () => void {
  const container = document.createElement("div");
  container.className = "debug-root";
  parent.append(container);
  const sandbox = new SandboxController(shell, engine);
  sandbox.onChange = () =>
    render(<DebugView sandbox={sandbox} />, container);
  const unlisten = listenForToggle(window, () => sandbox.toggle());
  if (new URLSearchParams(window.location.search).has("debug")) {
    sandbox.badgePinned = true;
    sandbox.onChange();
  }
  return () => {
    unlisten();
    sandbox.dispose();
    render(null, container);
    container.remove();
  };
}
