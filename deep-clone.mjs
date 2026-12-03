function emptyCopy(source) {
  if (Array.isArray(source)) return [];
  if (source instanceof Date) return new Date(Date.prototype.getTime.call(source));
  if (source instanceof Map) return new Map();
  if (source instanceof Set) return new Set();
  if (source instanceof RegExp) return new RegExp(source.source, source.flags);
  return Object.create(Object.getPrototypeOf(source));
}

export function deepClone(value) {
  const copies = new WeakMap();
  const pending = [];

  function copyOf(source) {
    // Functions keep their closure; symbols and other primitives keep their value.
    if (source === null || typeof source !== 'object') return source;
    if (copies.has(source)) return copies.get(source);

    const copy = emptyCopy(source);
    Object.setPrototypeOf(copy, Object.getPrototypeOf(source));
    copies.set(source, copy);
    pending.push([source, copy]);
    return copy;
  }

  const root = copyOf(value);
  // Allocate before visiting children so cycles resolve to existing copies.
  while (pending.length > 0) {
    const [source, copy] = pending.pop();

    if (source instanceof Map) {
      for (const [key, entry] of Map.prototype.entries.call(source)) {
        Map.prototype.set.call(copy, copyOf(key), copyOf(entry));
      }
    } else if (source instanceof Set) {
      for (const entry of Set.prototype.values.call(source)) {
        Set.prototype.add.call(copy, copyOf(entry));
      }
    }

    for (const key of Reflect.ownKeys(source)) {
      const descriptor = Object.getOwnPropertyDescriptor(source, key);
      if ('value' in descriptor) descriptor.value = copyOf(descriptor.value);
      Object.defineProperty(copy, key, descriptor);
    }
    if (!Object.isExtensible(source)) Object.preventExtensions(copy);
  }
  return root;
}
