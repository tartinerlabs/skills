export const unquote = (text: string) => text.trim().replace(/^(['"])(.*)\1$/, '$2').trim()

// A comment at the end of a line, outside quotes.
const uncomment = (text: string) => text.replace(/\s+[#;].*$/, '').trim()

const keyPattern = (key: string) => `["']?${key.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&')}["']?`

/** The value `text` gives `key`, from YAML, TOML or an `.npmrc`. */
export const valueOf = (text: string, key: string): string | undefined => {
  const value = text.match(new RegExp(`^[ \\t]*${keyPattern(key)}[ \\t]*[:=][ \\t]*(.*)$`, 'm'))?.[1]

  return value === undefined ? undefined : unquote(uncomment(value))
}

/** Items of a list or table body, split at its top-level commas. */
const splitTop = (inner: string): string[] => {
  const items: string[] = []
  let depth = 0
  let start = 0

  for (let i = 0; i < inner.length; i++) {
    const char = inner[i]!

    if (char === '[' || char === '{') depth++
    if (char === ']' || char === '}') depth--
    if (char === ',' && depth === 0) {
      items.push(inner.slice(start, i))
      start = i + 1
    }
  }

  items.push(inner.slice(start))

  return items.map(item => unquote(item.replace(/\s*=\s*/g, '=').replace(/\s+/g, ' '))).filter(Boolean)
}

/**
 * The entries `text` lists under `key`: a YAML list or map, a TOML array,
 * inline table or full table, or `.npmrc` lines; a map's entries read `name=value`.
 */
export const entriesOf = (text: string, key: string): string[] => {
  const lines = text.split('\n')
  const found: string[] = []
  const line = new RegExp(`^([ \\t]*)(${keyPattern(key)})(\\[\\])?[ \\t]*[:=][ \\t]*(.*)$`)
  const table = new RegExp(`^\\s*\\[\\[?(?:[\\w.-]+\\.)?${keyPattern(key)}\\]\\]?\\s*$`)

  for (let i = 0; i < lines.length; i++) {
    if (table.test(lines[i]!)) {
      for (i++; i < lines.length && !/^\s*\[/.test(lines[i]!); i++) {
        const [name, ...value] = uncomment(lines[i]!).split('=')

        if (name !== undefined && value.length > 0) found.push(`${unquote(name)}=${unquote(value.join('='))}`)
      }

      i--
      continue
    }

    const match = lines[i]!.match(line)

    if (match === null) continue

    const [, indent, , array] = match
    let rest = uncomment(match[4]!)

    if (array !== undefined) {
      found.push(unquote(rest))
    } else if (rest.startsWith('[') || rest.startsWith('{')) {
      const depth = (text: string) => [...text].reduce((sum, char) => sum + (char === '[' || char === '{' ? 1 : char === ']' || char === '}' ? -1 : 0), 0)

      while (depth(rest) > 0 && i + 1 < lines.length) rest += ` ${uncomment(lines[++i]!)}`

      found.push(...splitTop(rest.slice(1, rest.lastIndexOf(rest.startsWith('[') ? ']' : '}'))))
    } else if (rest !== '') {
      found.push(...splitTop(rest))
    } else {
      let child: number | undefined

      for (; i + 1 < lines.length; i++) {
        const next = lines[i + 1]!

        if (next.trim() === '' || next.trim().startsWith('#')) continue

        const width = next.match(/^\s*/)![0].length

        if (width <= indent!.length && !next.trim().startsWith('-')) break

        child ??= width
        if (width !== child) continue

        const item = next.trim().match(/^-\s*(.+)$/)?.[1]
        const pair = next.trim().match(/^(.+?):(?:\s+(.*))?$/)

        if (item !== undefined) found.push(unquote(uncomment(item)))
        else if (pair !== null) found.push(`${unquote(pair[1]!)}=${unquote(uncomment(pair[2] ?? ''))}`)
      }
    }
  }

  return found
}

/** The leaves under `path` in a JSON manifest: array items as they are, object leaves as `a.b=value`. */
export const jsonEntriesOf = (text: string, path: string): string[] => {
  let value: unknown

  try {
    value = path.split('.').reduce<unknown>((node, part) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), JSON.parse(text || '{}'))
  } catch {
    return []
  }

  const leaves = (node: unknown, prefix: string): string[] =>
    Array.isArray(node)
      ? node.map(item => (typeof item === 'string' ? item : JSON.stringify(item)))
      : node !== null && typeof node === 'object'
        ? Object.entries(node).flatMap(([name, child]) => leaves(child, prefix === '' ? name : `${prefix}.${name}`))
        : node === undefined
          ? []
          : [`${prefix}=${String(node)}`]

  return leaves(value, '')
}

