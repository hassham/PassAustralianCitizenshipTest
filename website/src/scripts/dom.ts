// Tiny element builder. Text is always set as text, never as HTML.
type Child = Node | string | false | null | undefined;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, unknown> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === false || value === null || value === undefined) continue;
    if (name.startsWith('on') && typeof value === 'function') {
      node.addEventListener(name.slice(2).toLowerCase(), value as EventListener);
    } else {
      node.setAttribute(name, value === true ? '' : String(value));
    }
  }
  node.append(...children.filter((c): c is Node | string => Boolean(c) || c === ''));
  return node;
}

export function readJson<T>(root: ParentNode): T {
  const source = root.querySelector('script[type="application/json"]');
  return JSON.parse(source?.textContent ?? 'null') as T;
}
