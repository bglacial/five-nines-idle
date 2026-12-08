import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { join } from 'node:path'

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const BASE = process.env.BASE_URL ?? 'http://localhost:4183'
const PORT = 9340
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const axeSource = readFileSync(join(process.cwd(), 'node_modules/axe-core/axe.min.js'), 'utf-8')

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=/tmp/rack-a11y-${Date.now()}`,
    '--window-size=1440,1000',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

async function target() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = list.find((entry) => entry.type === 'page')
      if (page) return page
    } catch {
      // Chrome n'a pas encore ouvert le port de debug.
    }
    await sleep(250)
  }
  throw new Error('chrome unreachable')
}

const page = await target()
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})
let nextId = 1
const pending = new Map()
ws.onmessage = (event) => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) {
    const { resolve } = pending.get(message.id)
    pending.delete(message.id)
    resolve(message.result)
  }
}
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = nextId++
    pending.set(id, { resolve })
    ws.send(JSON.stringify({ id, method, params }))
  })
const evaluate = async (expression) =>
  (await send('Runtime.evaluate', { expression, awaitPromise: true })).result?.value

await send('Page.enable')
await send('Runtime.enable')
await send('Page.navigate', { url: BASE })
await sleep(1500)
await send('Page.addScriptToEvaluateOnNewDocument', { source: axeSource })
await send('Page.navigate', { url: BASE })
await sleep(1500)

const states = [
  ['garage', ''],
  ['succès', 'document.getElementById("btn-achievements").click()'],
  [
    'statistiques',
    'document.querySelector("#achievements-dialog .dialog-close")?.click(); document.getElementById("btn-stats").click()',
  ],
  [
    'défis',
    'document.querySelector("#stats-dialog .dialog-close")?.click(); document.getElementById("btn-challenges").click()',
  ],
]

let failures = 0
for (const [name, action] of states) {
  if (action) {
    await evaluate(action)
    await sleep(400)
  }
  const report = await evaluate(
    `axe.run().then((r) => JSON.stringify(r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }))))`,
  )
  const violations = JSON.parse(report ?? '[]')
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  console.log(
    `${name}: ${violations.length} violation(s)${serious.length ? ` — sérieuses: ${JSON.stringify(serious)}` : ''}`,
  )
  failures += serious.length
}

ws.close()
chrome.kill()
process.exit(failures > 0 ? 1 : 0)
