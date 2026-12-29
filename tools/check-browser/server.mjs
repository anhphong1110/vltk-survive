import { createServer as createSocketServer } from 'node:net'
import { resolve } from 'node:path'
import { createServer, preview } from 'vite'

export const ROOT = resolve(import.meta.dirname, '../..')
const HOST = '127.0.0.1'

async function freePort() {
  const server = createSocketServer()
  await new Promise((done) => server.listen(0, HOST, done))
  const { port } = server.address()
  await new Promise((done) => server.close(done))
  return port
}

export async function startPreview(plugins = [], project = { root: ROOT }) {
  const port = await freePort()
  const server = await preview({ ...project, logLevel: 'warn', plugins, preview: { host: HOST, port, strictPort: true } })
  return { url: `http://${HOST}:${port}/`, close: () => server.close() }
}

export async function startDev() {
  const port = await freePort()
  const server = await createServer({ root: ROOT, logLevel: 'warn', server: { host: HOST, port, strictPort: true } })
  await server.listen()
  return { url: `http://${HOST}:${port}/`, close: () => server.close() }
}

export async function keepingNodeEnv(start) {
  const nodeEnv = process.env.NODE_ENV
  try {
    return await start()
  } finally {
    if (nodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = nodeEnv
  }
}

export function closeOnSignals() {
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(1))
}
