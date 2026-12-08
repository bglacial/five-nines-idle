import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Monte le vrai <body> de index.html (sans ses scripts) dans happy-dom pour tester l'UI réelle.
export function mountGameHtml(): void {
  const html = readFileSync(join(process.cwd(), 'index.html'), 'utf-8')
  const body = html.match(/<body>([\s\S]*)<\/body>/)?.[1]
  if (!body) throw new Error('index.html sans <body>')
  document.body.innerHTML = body.replace(/<script[\s\S]*?<\/script>/g, '')
}
