export function el<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  props: Partial<HTMLElementTagNameMap[Tag]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[Tag] {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

export interface Choices<Value> {
  readonly buttons: ReadonlyMap<Value, HTMLButtonElement>
  choose(value: Value): void
}

export function choices<Value>(
  options: readonly (readonly [Value, string])[],
  initial: Value,
  onChoose: (value: Value) => void,
): Choices<Value> {
  const buttons = new Map(options.map(([value, label]) =>
    [value, el('button', { type: 'button', textContent: label })] as const))
  const mark = (chosen: Value) =>
    buttons.forEach((button, value) => button.setAttribute('aria-pressed', String(value === chosen)))
  const choose = (value: Value) => {
    mark(value)
    onChoose(value)
  }
  buttons.forEach((button, value) => button.addEventListener('click', () => choose(value)))
  mark(initial)
  return { buttons, choose }
}
