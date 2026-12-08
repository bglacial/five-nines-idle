// Harnais d'équilibrage : mesure les temps de jalon du bot scripté pour chaque
// combinaison de paramètres supportés (difficulté, parts de prestige).
import { difficulties } from '../src/content/catalog.ts'
import { playToVictory, talentIds } from '../test/bot.ts'

const parts = [0, 6, 12]
const rows = []
for (const difficulty of Object.keys(difficulties)) {
  for (const carried of parts) {
    const run = playToVictory({ difficulty, parts: carried })
    rows.push({ difficulty, carried, ...run })
    process.stdout.write('.')
  }
}
console.log('\n')
console.log('difficulté  parts  salle      datacenter  IA           victoire')
for (const row of rows) {
  const fmt = (value) => `${String(Math.floor(value / 60)).padStart(2, ' ')}:${String(value % 60).padStart(2, '0')}`
  console.log(
    `${row.difficulty.padEnd(10)}  ${String(row.carried).padStart(5)}  ${fmt(row.roomAt).padEnd(10)}  ${fmt(row.datacenterAt).padEnd(11)}  ${fmt(row.aiAt).padEnd(11)}  ${fmt(row.victoryAt)}`,
  )
}
console.log(`\n${rows.length} configurations simulées · talents disponibles : ${talentIds.join(', ')}`)
