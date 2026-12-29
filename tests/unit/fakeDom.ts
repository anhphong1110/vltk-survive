type Listener = (this: FakeElement, event: { type: string }) => void

export class FakeNode {
  parentNode: FakeElement | null = null
  data = ''

  constructor(
    readonly nodeType: 1 | 3,
    readonly ownerDocument: unknown,
  ) {}

  get nextSibling(): FakeNode | null {
    const siblings = this.parentNode?.childNodes
    return siblings?.[siblings.indexOf(this) + 1] ?? null
  }

  remove(): void {
    this.parentNode?.removeChild(this)
  }
}

export class FakeElement extends FakeNode {
  readonly namespaceURI = 'http://www.w3.org/1999/xhtml'
  readonly childNodes: FakeNode[] = []
  readonly attributes = new Map<string, string>()
  readonly style: Record<string, string> = {}
  private readonly listeners = new Map<string, Listener>()
  onload = null
  onerror = null

  constructor(readonly localName: string, ownerDocument: unknown) {
    super(1, ownerDocument)
  }

  get firstChild(): FakeNode | null {
    return this.childNodes[0] ?? null
  }

  insertBefore(node: FakeNode, before: FakeNode | null): FakeNode {
    node.parentNode?.removeChild(node)
    this.childNodes.splice(before ? this.childNodes.indexOf(before) : this.childNodes.length, 0, node)
    node.parentNode = this
    return node
  }

  removeChild(node: FakeNode): FakeNode {
    this.childNodes.splice(this.childNodes.indexOf(node), 1)
    node.parentNode = null
    return node
  }

  setAttribute(name: string, value: unknown): void {
    this.attributes.set(name, String(value))
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name)
  }

  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, listener)
  }

  removeEventListener(type: string): void {
    this.listeners.delete(type)
  }

  fire(type: string): void {
    this.listeners.get(type)!.call(this, { type })
  }

  findAll(localName: string): FakeElement[] {
    return this.childNodes.flatMap((child) => {
      if (!(child instanceof FakeElement)) return []
      return [...(child.localName === localName ? [child] : []), ...child.findAll(localName)]
    })
  }

  get spokenText(): string {
    if (this.attributes.get('aria-hidden') === 'true') return ''
    if (this.attributes.get('role') === 'img') return `${this.attributes.get('aria-label')} `
    return this.childNodes
      .map((child) => (child instanceof FakeElement ? child.spokenText : `${child.data} `))
      .join('')
  }
}

const fakeDocument = {
  createElementNS: (_namespace: string, localName: string): FakeElement => new FakeElement(localName, fakeDocument),
  createTextNode: (data: string): FakeNode => Object.assign(new FakeNode(3, fakeDocument), { data }),
}

export const fakeContainer = () => {
  const container = new FakeElement('div', fakeDocument)
  return { container, parent: container as unknown as Element }
}

export const rerendered = () => new Promise<void>((resolve) => setTimeout(resolve))
