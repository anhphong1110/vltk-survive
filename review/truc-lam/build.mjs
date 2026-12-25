import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url))
const out = new URL('../../.superpowers/truc-lam-02/', import.meta.url)

const PAGES = [
  { entry: 'pilot.ts', name: 'TrucLamPilot', script: 'pilot.js', style: 'pilot.css', page: 'pilot.html' },
  { entry: 'main.ts', name: 'TrucLamReview', script: 'review.js', style: 'static/review.css', page: 'static/vo-nhan-02.html' },
]

const read = path => readFile(new URL(path, import.meta.url), 'utf8')

async function bundle({ entry, name, script }) {
  const [result] = [
    await build({
      configFile: false,
      root,
      publicDir: false,
      logLevel: 'warn',
      build: {
        write: false,
        chunkSizeWarningLimit: 30000,
        lib: { entry, name, formats: ['iife'], fileName: () => script },
      },
    }),
  ].flat()
  return result.output.find(file => file.type === 'chunk').code.replaceAll('</script', '<\\/script')
}

await mkdir(out, { recursive: true })
for (const target of PAGES) {
  const code = await bundle(target)
  const style = await read(target.style)
  const [page, styleName] = [await read(target.page), target.style.split('/').at(-1)]
  const html = page
    .replace(`<link rel="stylesheet" href="${styleName}" />`, () => `<style>\n${style}</style>`)
    .replace(`<script src="${target.script}"></script>`, () => `<script>\n${code}</script>`)
  const file = new URL(target.page.split('/').at(-1), out)
  await writeFile(file, html)
  console.log(`${fileURLToPath(file)} (${(html.length / 1e6).toFixed(1)} MB)`)
}
