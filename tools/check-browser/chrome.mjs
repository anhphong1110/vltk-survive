import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
]
const PROFILES = resolve(import.meta.dirname, '../../node_modules/.cache/check-browser')
const WAIT_MS = 30_000

export async function launchChrome(flags = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], { headless = true } = {}) {
  const executable = CHROME_CANDIDATES.find((path) => path && existsSync(path))
  if (!executable) throw new Error('Chrome not found. Set CHROME_PATH to its executable.')
  const profile = resolve(PROFILES, `profile-${process.pid}-${Date.now()}`)
  await mkdir(profile, { recursive: true })
  const child = spawn(executable, [
    ...(headless ? ['--headless=new'] : []),
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    ...flags,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  const exited = new Promise((done) => child.once('exit', done))
  const killOnExit = () => child.kill('SIGKILL')
  process.once('exit', killOnExit)

  const close = async () => {
    child.kill()
    const stubborn = setTimeout(() => child.kill('SIGKILL'), 5000)
    await exited
    clearTimeout(stubborn)
    process.removeListener('exit', killOnExit)
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }

  try {
    const connection = await connect(await debuggerUrl(child))
    return { connection, close }
  } catch (error) {
    await close()
    throw error
  }
}

function debuggerUrl(child) {
  return new Promise((done, fail) => {
    let log = ''
    const timer = setTimeout(() => fail(new Error(`Chrome did not start: ${log}`)), WAIT_MS)
    child.stderr.on('data', (chunk) => {
      log += chunk
      const url = log.match(/DevTools listening on (ws:\S+)/)?.[1]
      if (!url) return
      clearTimeout(timer)
      done(url)
    })
    child.once('exit', () => {
      clearTimeout(timer)
      fail(new Error(`Chrome exited early: ${log}`))
    })
  })
}

async function connect(url) {
  const socket = new WebSocket(url)
  await new Promise((done, fail) => {
    socket.onopen = done
    socket.onerror = () => fail(new Error('Could not connect to Chrome'))
  })
  const pending = new Map()
  const listeners = new Map()
  let lastId = 0
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id === undefined) return listeners.get(message.sessionId)?.(message.method, message.params)
    const { done, fail, method } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) fail(new Error(`${method}: ${message.error.message}`))
    else done(message.result)
  }
  socket.onclose = () => pending.forEach(({ fail }) => fail(new Error('Chrome connection closed')))
  return {
    send(method, params = {}, sessionId) {
      const id = ++lastId
      socket.send(JSON.stringify({ id, method, params, sessionId }))
      return new Promise((done, fail) => pending.set(id, { done, fail, method }))
    },
    listen: (sessionId, listener) => listeners.set(sessionId, listener),
  }
}

export async function openPage(browser, { width = 1280, height = 720, density = 1, touch = false } = {}) {
  const { connection } = browser
  const { browserContextId } = await connection.send('Target.createBrowserContext')
  const { targetId } = await connection.send('Target.createTarget', { url: 'about:blank', browserContextId })
  const { sessionId } = await connection.send('Target.attachToTarget', { targetId, flatten: true })
  const send = (method, params) => connection.send(method, params, sessionId)
  const problems = []
  const responses = new Map()
  const handlers = new Map()

  connection.listen(sessionId, (method, params) => {
    if (method === 'Runtime.exceptionThrown') {
      const { exception, text } = params.exceptionDetails
      problems.push(`exception: ${exception?.description ?? text}`)
    }
    if (method === 'Runtime.consoleAPICalled' && (params.type === 'error' || params.type === 'assert')) {
      problems.push(`console.error: ${params.args.map((arg) => arg.value ?? arg.description).join(' ')}`)
    }
    if (method === 'Log.entryAdded' && params.entry.level === 'error') {
      problems.push(`${params.entry.source}: ${params.entry.text} ${params.entry.url ?? ''}`)
    }
    if (method === 'Network.responseReceived') responses.set(params.response.url, params.response.status)
    handlers.get(method)?.(params)
  })

  await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map((method) => send(method)))

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    if (exceptionDetails) {
      throw new Error(`${exceptionDetails.exception?.description ?? exceptionDetails.text} in: ${expression}`)
    }
    return result.value
  }

  const waitFor = async (expression, what, timeoutMs = WAIT_MS) => {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      if (await evaluate(expression).catch(() => false)) return
      await sleep(100)
    }
    throw new Error(`Timed out waiting for ${what}. Page problems: ${problems.join(' | ') || 'none'}`)
  }

  const resize = async (size) => {
    await send('Emulation.setDeviceMetricsOverride', { mobile: touch, deviceScaleFactor: density, ...size })
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch })
  }

  const click = async (label) => {
    const button = `[...document.querySelectorAll('button')].find((b) => b.textContent.includes(${JSON.stringify(label)}))`
    const locate = `(() => {
      const button = ${button}
      if (!button || button.disabled) return null
      button.scrollIntoView({ block: 'nearest' })
      const box = button.getBoundingClientRect()
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null
    })()`
    await waitFor(`${locate} !== null`, `the "${label}" button to be clickable`)
    const point = await evaluate(locate)
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      const mouse = { ...point, button: 'left', clickCount: 1 }
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse })
    }
  }

  await resize({ width, height })

  return {
    send,
    evaluate,
    waitFor,
    click,
    resize,
    problems,
    responses,
    on: (method, handler) => handlers.set(method, handler),
    goto: (url) => send('Page.navigate', { url }),
    close: () => connection.send('Target.disposeBrowserContext', { browserContextId }),
  }
}
