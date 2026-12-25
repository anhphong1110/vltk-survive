import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url))
const out = new URL('../../.superpowers/truc-lam-02/', import.meta.url)

const [result] = [
  await build({
    configFile: false,
    root,
    publicDir: false,
    logLevel: 'warn',
    build: {
      write: false,
      lib: { entry: 'main.ts', name: 'TrucLamPilot', formats: ['iife'], fileName: () => 'pilot.js' },
    },
  }),
].flat()

const script = result.output.find(file => file.type === 'chunk').code.replaceAll('</script', '<\\/script')
const style = await readFile(new URL('pilot.css', import.meta.url), 'utf8')
const page = await readFile(new URL('pilot.html', import.meta.url), 'utf8')

const html = page
  .replace('<link rel="stylesheet" href="pilot.css" />', () => `<style>\n${style}</style>`)
  .replace('<script src="pilot.js"></script>', () => `<script>\n${script}</script>`)

await mkdir(out, { recursive: true })
await writeFile(new URL('pilot.html', out), html)
console.log(`${fileURLToPath(new URL('pilot.html', out))} (${(html.length / 1e6).toFixed(1)} MB)`)
