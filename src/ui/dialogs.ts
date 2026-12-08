import { achievements } from '../content/achievements.ts'
import { challenges } from '../content/challenges.ts'
import { journal } from '../content/journal.ts'
import { talents } from '../content/catalog.ts'
import type { TalentId } from '../content/catalog.ts'
import type { Challenge } from '../content/challenges.ts'
import { prestigeGain, scale } from '../game/game.ts'
import type { GameState } from '../game/game.ts'
import { element } from './view.ts'

const numbers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const format = (value: number) => numbers.format(value)
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

function row(name: string, detail: string, hint: string) {
  const item = document.createElement('li')
  item.className = 'offer'
  const text = document.createElement('div')
  text.className = 'offer-text'
  const title = document.createElement('span')
  title.className = 'offer-name'
  title.textContent = name
  const effect = document.createElement('span')
  effect.className = 'offer-effect'
  effect.textContent = detail
  const requirement = document.createElement('span')
  requirement.className = 'offer-requirement'
  requirement.textContent = hint
  text.append(title, effect, requirement)
  item.append(text)
  return item
}

export function createDialogs(handlers: {
  onChallenge: (id: string) => void
  onAbandon: () => void
  onPrestige: () => void
  onTalent: (id: TalentId) => void
}) {
  const dialogs = {
    challenges: element<HTMLDialogElement>('challenges-dialog'),
    achievements: element<HTMLDialogElement>('achievements-dialog'),
    stats: element<HTMLDialogElement>('stats-dialog'),
    prestige: element<HTMLDialogElement>('prestige-dialog'),
    offline: element<HTMLDialogElement>('offline-dialog'),
    victory: element<HTMLDialogElement>('victory-dialog'),
    journal: element<HTMLDialogElement>('journal-dialog'),
  }
  for (const dialog of Object.values(dialogs)) {
    dialog.querySelector('.dialog-close')?.addEventListener('click', () => dialog.close())
  }

  const challengeList = element('challenge-list')
  const challengeButtons = new Map<string, HTMLButtonElement>()
  for (const def of challenges) {
    const item = row(def.name, `${clock(def.timeLimit)} chrono`, def.briefing)
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'offer-button'
    button.setAttribute('aria-label', `Lancer le défi ${def.name}`)
    item.append(button)
    button.addEventListener('click', () => {
      dialogs.challenges.close()
      handlers.onChallenge(def.id)
    })
    challengeButtons.set(def.id, button)
    challengeList.append(item)
  }

  const hud = element('challenge-hud')
  const hudName = element('challenge-name')
  const hudBriefing = element('challenge-briefing')
  const hudTime = element('challenge-time')
  const hudProgress = element<HTMLProgressElement>('challenge-progress')
  element('challenge-abandon').addEventListener('click', handlers.onAbandon)

  const achievementList = element('achievement-list')
  const achievementCount = element('achievements-count')
  const statsList = element('stats-list')
  const prestigeGainNote = element('prestige-gain')
  const keepList = element('prestige-keep')
  const loseList = element('prestige-lose')
  element('prestige-confirm').addEventListener('click', () => {
    dialogs.prestige.close()
    handlers.onPrestige()
  })
  const talentList = element('talent-list')
  const offlineText = element('offline-text')
  const victoryText = element('victory-text')
  element('victory-continue').addEventListener('click', () => dialogs.victory.close())

  function statRow(label: string, value: string) {
    const wrapper = document.createElement('div')
    const term = document.createElement('dt')
    term.textContent = label
    const detail = document.createElement('dd')
    detail.textContent = value
    wrapper.append(term, detail)
    return wrapper
  }

  function stat(label: string, value: string) {
    statsList.append(statRow(label, value))
  }

  const counters = element('achievement-counters')
  const journalList = element('journal-list')

  return {
    showChallenges(records: Record<string, number>) {
      for (const [id, button] of challengeButtons) {
        const best = records[id]
        button.textContent = best === undefined ? 'Lancer' : `Record ${clock(best)}`
      }
      dialogs.challenges.showModal()
    },
    showAchievements(state: GameState) {
      achievementList.replaceChildren()
      for (const achievement of achievements) {
        const earned = state.achievements.includes(achievement.id)
        const secret = achievement.secret === true
        const item = row(
          earned ? achievement.name : secret ? '???' : 'Succès verrouillé',
          `Indice : ${achievement.hint}`,
          earned ? 'Obtenu' : secret ? 'Succès secret à découvrir' : 'À débloquer',
        )
        item.classList.toggle('is-done', earned)
        achievementList.append(item)
      }
      achievementCount.textContent = `${state.achievements.length} / ${achievements.length} succès obtenus.`
      counters.replaceChildren(
        statRow('Clics à la main', format(state.stats.clicks)),
        statRow('Incidents subis', format(state.stats.incidents)),
        statRow('Temps de jeu', clock(state.stats.seconds)),
        statRow('Carrières en bourse', format(state.prestiges)),
      )
      dialogs.achievements.showModal()
    },
    showJournal(step: number) {
      const entry = journal.find((candidate) => candidate.step === step)
      if (!entry) return
      element('journal-title').textContent = entry.title
      element('journal-text').textContent = entry.text
      dialogs.journal.showModal()
    },
    showStats(state: GameState, records: Record<string, number>) {
      statsList.replaceChildren()
      stat('Requêtes traitées à la main', format(state.stats.clicks))
      stat('Requêtes servies au total', format(state.traffic / scale))
      stat('Temps de jeu visible', clock(state.stats.seconds))
      stat('Incidents subis', format(state.stats.incidents))
      stat('Crédits gagnés à jamais', format(state.stats.earned / scale))
      stat('Carrières en bourse', format(state.prestiges))
      stat('Parts détenues', format(state.parts))
      stat('Succès', `${state.achievements.length} / ${achievements.length}`)
      const era = state.victory
        ? 'Cloud orbital'
        : state.aiReady
          ? 'Empire de l’IA'
          : state.datacenterReady
            ? 'Datacenter'
            : state.roomReady
              ? 'Salle serveur'
              : 'Garage'
      stat('Ère atteinte', era)
      for (const def of challenges) {
        const best = records[def.id]
        if (best !== undefined) stat(`Record · ${def.name}`, clock(best))
      }
      journalList.replaceChildren()
      const reached =
        Number(state.roomReady) + Number(state.datacenterReady) + Number(state.aiReady) + Number(state.victory)
      for (const entry of journal) {
        if (entry.step > reached) continue
        journalList.append(row(entry.title, entry.text, 'Journal du fondateur'))
      }
      dialogs.stats.showModal()
    },
    showPrestige(state: GameState) {
      const gain = prestigeGain(state)
      prestigeGainNote.textContent = `${
        gain > 0
          ? `L’introduction rapporte ${gain} part${gain === 1 ? '' : 's'} : +${format(gain * 5)} % de recettes sur tous les contrats.`
          : 'Il faut gagner davantage pour mériter de nouvelles parts.'
      } Étincelles disponibles : ${state.sparks} ✦.`
      talentList.replaceChildren()
      for (const [id, talent] of Object.entries(talents) as Array<[TalentId, (typeof talents)[TalentId]]>) {
        const level = state.talents[id] ?? 0
        const cost = talent.costs[level]
        const item = row(
          talent.name,
          `${'●'.repeat(level)}${'○'.repeat(talent.costs.length - level)} · ${talent.hint}`,
          cost === undefined ? 'Talents maxés.' : `Coût : ${cost} ✦`,
        )
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'offer-button'
        button.textContent = cost === undefined ? 'Max' : `Acheter (${cost} ✦)`
        button.disabled = cost === undefined || state.sparks < cost
        button.addEventListener('click', () => handlers.onTalent(id))
        item.append(button)
        talentList.append(item)
      }
      keepList.replaceChildren(
        row('Succès et records de défis', 'Aucune perte de progression longue.', 'Conservé'),
        row('Parts et statistiques cumulées', 'Elles alimentent le prochain calcul de parts.', 'Conservé'),
      )
      loseList.replaceChildren(
        row('Solde, inventaire et améliorations', 'La carrière repart de zéro crédit.', 'Remis à zéro'),
        row('Contrats et jalons d’ère', 'Garage → salle serveur → datacenter à refaire.', 'Remis à zéro'),
      )
      dialogs.prestige.showModal()
    },
    showOffline(seconds: number, earned: number) {
      offlineText.textContent = `Pendant ${clock(seconds)} hors ligne, l’installation a servi du trafic et rapporté ${format(earned)} CR (production plafonnée et réduite).`
      dialogs.offline.showModal()
    },
    showVictory(state: GameState) {
      victoryText.textContent = `Objectif final atteint : ${format(state.traffic / scale)} requêtes servies, ${format(state.stats.earned)} CR gagnées à jamais et ${state.achievements.length} succès. La partie continue en mode infini.`
      dialogs.victory.showModal()
    },
    showHud(def: Challenge) {
      hudName.textContent = def.name
      hudBriefing.textContent = def.briefing
      hud.hidden = false
    },
    updateHud(elapsed: number, def: Challenge) {
      const left = Math.max(0, def.timeLimit - elapsed)
      hudTime.textContent = clock(left)
      hudProgress.max = def.timeLimit
      hudProgress.value = Math.min(elapsed, def.timeLimit)
      hudTime.parentElement?.classList.toggle('is-warning', left <= 30)
    },
    hideHud() {
      hud.hidden = true
    },
    closeAll() {
      for (const dialog of Object.values(dialogs)) dialog.close()
    },
  }
}
