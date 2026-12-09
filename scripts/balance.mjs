// Harnais d'équilibrage : mesure les temps de jalon du bot scripté pour chaque
// combinaison de paramètres supportés (difficulté, parts de prestige).
import { difficulties } from '../src/content/catalog.ts'
import { playToVictory, talentIds } from '../test/bot.ts'

const check = process.argv.includes('--check')
const fmt = (value) => `${String(Math.floor(value / 60)).padStart(2, ' ')}:${String(value % 60).padStart(2, '0')}`

if (check) {
  // Garde-fou : les temps de jalon doivent rester dans des bornes plausibles et ordonnées.
  const standard = playToVictory({ difficulty: 'standard' })
  const detente = playToVictory({ difficulty: 'detente' })
  const expert = playToVictory({ difficulty: 'expert' })
  const problems = []
  if (standard.roomAt < 15 * 60 || standard.roomAt > 30 * 60)
    problems.push(`salle standard hors bornes : ${fmt(standard.roomAt)}`)
  if (standard.victoryAt < 70 * 60 || standard.victoryAt > 100 * 60)
    problems.push(`victoire standard hors bornes : ${fmt(standard.victoryAt)}`)
  if (!(detente.victoryAt < standard.victoryAt))
    problems.push(`détente (${fmt(detente.victoryAt)}) pas plus rapide que standard (${fmt(standard.victoryAt)})`)
  if (!(standard.victoryAt < expert.victoryAt))
    problems.push(`standard (${fmt(standard.victoryAt)}) pas plus rapide que expert (${fmt(expert.victoryAt)})`)
  if (!(
    standard.roomAt < standard.datacenterAt &&
    standard.datacenterAt < standard.aiAt &&
    standard.aiAt < standard.victoryAt
  )) {
    problems.push('jalons standard non ordonnés')
  }
  console.log(
    `garde-fou : salle ${fmt(standard.roomAt)} · victoire ${fmt(standard.victoryAt)} · détente ${fmt(detente.victoryAt)} · expert ${fmt(expert.victoryAt)}`,
  )
  if (problems.length) {
    console.error(`ÉQUILIBRAGE DRIFTÉ :
- ${problems.join('\n- ')}`)
    process.exit(1)
  }
  console.log('garde-fou OK')
  process.exit(0)
}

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
  console.log(
    `${row.difficulty.padEnd(10)}  ${String(row.carried).padStart(5)}  ${fmt(row.roomAt).padEnd(10)}  ${fmt(row.datacenterAt).padEnd(11)}  ${fmt(row.aiAt).padEnd(11)}  ${fmt(row.victoryAt)}`,
  )
}
console.log(`\n${rows.length} configurations simulées · talents disponibles : ${talentIds.join(', ')}`)
