import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const ROOT = join(import.meta.dirname, '../..')
const IMPORT_SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g
const FORBIDDEN: Record<'core' | 'shell', RegExp> = {
  core: /^(phaser|preact)|\/(ui|audio|shell|battle|art|debug)\//,
  shell: /^(phaser|preact)|\/(ui|battle|art|debug)\//,
}

function importsIn(directory: string): { file: string; from: string }[] {
  return readdirSync(join(ROOT, directory), { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.tsx?$/.test(name))
    .flatMap((name) => {
      const file = join(directory, name)
      const source = readFileSync(join(ROOT, file), 'utf8')
      return Array.from(source.matchAll(IMPORT_SPECIFIER), (match) => ({ file, from: match[1]! }))
    })
}

test.each(['contracts', 'data', 'rules', 'sim', 'view-models', 'save'])('%s stays free of presentation', (area) => {
  expect(importsIn(`src/${area}`).filter(({ from }) => FORBIDDEN.core.test(from))).toEqual([])
})

test('the shell does not know the Phaser renderer', () => {
  expect(importsIn('src/shell').filter(({ from }) => FORBIDDEN.shell.test(from))).toEqual([])
})
