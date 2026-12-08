import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './style.css'
import { achievements } from './content/achievements.ts'
import { contracts, equipment, incidents, tuning, upgrades } from './content/catalog.ts'
import { createClock } from './game/clock.ts'
import { activate, buy, clickRequest, newGame, tick, toggleService } from './game/game.ts'
import type { GameState } from './game/game.ts'
import { loadGame, saveGame } from './save.ts'
import { createView, element } from './ui/view.ts'

const storage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
}

function startGame(ownsSave: boolean) {
  const loaded = loadGame(storage)
  let state = loaded.state
  let latestSaved = state
  let saveIssue = ownsSave ? loaded.issue : 'La partie est ouverte dans un autre onglet. Recharge cette page après l’avoir fermé pour pouvoir sauvegarder.'
  let refreshNeeded = false
  let lastSavedAt = performance.now()
  const resetButton = element<HTMLButtonElement>('reset-game')
  const resetNote = element('reset-note')
  const process = element<HTMLButtonElement>('process')
  const view = createView(
    (id, pointer) => {
      const name = equipment[id]?.name ?? upgrades[id]?.name
      return apply(buy(state, id), `Achat confirmé. ${name}.`, pointer)
    },
    (id, pointer) => {
      const name = contracts[id]?.name
      if (!state.contracts.includes(id)) return apply(activate(state, id), `Contrat activé. ${name}.`, pointer)
      const action = state.pausedContracts.includes(id) ? 'repris' : 'suspendu'
      return apply(toggleService(state, id), `Contrat ${action}. ${name}.`, pointer)
    },
  )

  function showSaveStatus(error = false) {
    if (saveIssue) {
      view.saveStatus('Session temporaire', saveIssue)
      resetNote.textContent = ownsSave ? 'La sauvegarde d’origine sera remplacée.' : 'Cette action réinitialise la session temporaire.'
    } else if (error) {
      view.saveStatus('Sauvegarde indisponible', 'La partie continue. La sauvegarde sera retentée automatiquement.')
    } else {
      view.saveStatus('Sauvegarde locale')
      resetNote.textContent = 'La progression sauvegardée sera effacée.'
    }
  }

  function persist(now = performance.now()) {
    if (saveIssue || state === latestSaved) return

    lastSavedAt = now
    const stored = saveGame(storage, state)
    if (stored) latestSaved = state
    showSaveStatus(!stored)
  }

  function celebrate(prev: GameState, next: GameState) {
    const milestones: Array<[boolean, string, string]> = [
      [!prev.roomReady && next.roomReady, 'Salle serveur opérationnelle', 'Demande servie, profit positif, installation stable.'],
      [!prev.datacenterReady && next.datacenterReady, 'Datacenter certifié', `Prime de ${tuning.datacenterReward.toLocaleString('fr-FR')} CR encaissée.`],
      [!prev.aiReady && next.aiReady, 'Empire de l’IA certifié', `Prime de ${tuning.aiReward.toLocaleString('fr-FR')} CR encaissée.`],
      [!prev.victory && next.victory, 'Cloud orbital opérationnel', 'Objectif final atteint. La partie continue.'],
    ]
    for (const [fired, title, message] of milestones) {
      if (fired) {
        view.toast(title, message)
        view.say(`${title}. ${message}`)
      }
    }
    const incident = next.incident
    if (incident && (!prev.incident || prev.incident.id !== incident.id)) {
      const definition = incidents[incident.id]!
      view.toast(definition.name, definition.message)
      view.say(`Incident. ${definition.name}. ${definition.message}`)
    }
    for (const id of next.achievements) {
      if (prev.achievements.includes(id)) continue
      const achievement = achievements.find((entry) => entry.id === id)
      if (achievement) view.toast(`Succès : ${achievement.name}`, achievement.hint)
    }
  }

  function apply(next: GameState, message?: string, allowMotion = false) {
    if (next === state) return false

    const previous = state
    state = next
    celebrate(previous, next)
    view.render(state, allowMotion)
    if (message) view.say(message)
    persist()
    return true
  }

  const clock = createClock(() => {
    const previous = state
    const next = tick(state)
    const awarded = next.awardedContracts.length > state.awardedContracts.length
    if (next !== state) refreshNeeded = true
    celebrate(previous, next)
    state = next
    if (awarded) {
      view.say('Prime de contrat encaissée.')
      persist()
    }
  })

  function refresh(now: number) {
    clock.update(now)
    if (refreshNeeded) {
      refreshNeeded = false
      view.render(state)
    }
    if (now - lastSavedAt >= 5_000) persist(now)
  }

  process.addEventListener('click', (event) => {
    const next = clickRequest(state)
    const gain = next.balance - state.balance
    apply(next)
    if (event.detail > 0 && gain > 0) view.showRequestGain(gain)
  })
  resetButton.addEventListener('click', () => {
    if (ownsSave) saveIssue = undefined
    state = newGame()
    refreshNeeded = false
    lastSavedAt = performance.now()
    clock.reset()
    showSaveStatus()
    view.clearRequestGain()
    view.render(state)
    persist()
    element<HTMLDetailsElement>('reset-game').closest('details')?.removeAttribute('open')
    process.focus()
    view.say('Nouvelle partie démarrée.')
  })

  function updateVisibility() {
    clock.suspend()
    if (document.hidden) persist()
    else clock.update(performance.now())
  }

  document.addEventListener('visibilitychange', updateVisibility)
  window.addEventListener('pagehide', () => {
    clock.suspend()
    persist()
  })
  window.addEventListener('pageshow', updateVisibility)
  window.setInterval(() => {
    if (!document.hidden) refresh(performance.now())
  }, 250)

  showSaveStatus()
  view.render(state)
  updateVisibility()
}

if (navigator.locks) {
  void navigator.locks.request('racktopia.save', { ifAvailable: true }, async (lock) => {
    startGame(Boolean(lock))
    // Hold ownership for the document lifetime so a second tab cannot overwrite progress.
    if (lock) await new Promise<void>(() => {})
  }).catch(() => startGame(true))
} else {
  // shortcut: one writable tab on browsers without Web Locks, revisit if legacy browser support is needed.
  startGame(true)
}
