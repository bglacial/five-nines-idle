import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/chakra-petch/latin-500.css'
import '@fontsource/chakra-petch/latin-700.css'
import './style.css'
import { achievements } from './content/achievements.ts'
import { challenges } from './content/challenges.ts'
import type { Challenge } from './content/challenges.ts'
import { contracts, equipment, incidents, tuning, upgrades } from './content/catalog.ts'
import { eventForWeek } from './content/events.ts'
import { createClock } from './game/clock.ts'
import {
  activate,
  buyMany,
  bulkMax,
  catchUp,
  clickRequest,
  doPrestige,
  economy,
  newGame,
  buyTalent,
  resolveIncident,
  rolloverDaily,
  rolloverEvent,
  startDaily,
  tick,
  toggleService,
  unlockAchievement,
} from './game/game.ts'
import type { GameState } from './game/game.ts'
import type { Difficulty } from './content/catalog.ts'
import { exportSave, importSave, loadGame, loadMuted, loadRecords, saveGame, saveMuted, saveRecords } from './save.ts'
import { createDialogs } from './ui/dialogs.ts'
import { createSound } from './ui/sound.ts'
import { applyI18n } from './ui/i18nDom.ts'
import { getLocale, setLocale, t } from './content/i18n.ts'
import { loadLocale, saveLocale } from './save.ts'
import { isoWeek } from './content/events.ts'
import { createView, element, today } from './ui/view.ts'
import type { Bulk } from './ui/view.ts'

const storage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
}

type Run = { def: Challenge; state: GameState; elapsed: number; startedAt: number; pausedAt?: number }

function startGame(ownsSave: boolean) {
  const loaded = loadGame(storage)
  let career = loaded.state
  let state = career
  let run: Run | null = null
  let records = loadRecords(storage)
  let muted = loadMuted(storage)
  const loadNote = ownsSave ? loaded.issue : undefined
  let saveIssue = ownsSave
    ? loaded.blocking
      ? loaded.issue
      : undefined
    : 'La partie est ouverte dans un autre onglet. Recharge cette page après l’avoir fermé pour pouvoir sauvegarder.'
  let refreshNeeded = false
  let lastSavedAt = performance.now()
  const sound = createSound(() => muted)
  const resetButton = element<HTMLButtonElement>('reset-game')
  const resetNote = element('reset-note')
  const process = element<HTMLButtonElement>('process')
  const soundButton = element<HTMLButtonElement>('btn-sound')
  const prestigeEntry = element<HTMLDetailsElement>('prestige-entry')
  let bulk: Bulk = 1
  const bulkButtons = {
    1: element<HTMLButtonElement>('bulk-1'),
    10: element<HTMLButtonElement>('bulk-10'),
    max: element<HTMLButtonElement>('bulk-max'),
  } as const
  const bulkLabel = element('bulk-label')
  const difficultySelect = element<HTMLSelectElement>('difficulty-select')
  function setBulk(next: Bulk) {
    bulk = next
    bulkLabel.textContent = t('bulk.label', { count: next === 'max' ? 'max' : next })
    for (const [key, button] of Object.entries(bulkButtons)) {
      button.setAttribute('aria-pressed', String((key === 'max' ? 'max' : Number(key)) === next))
    }
    renderView()
  }
  const view = createView(
    (id, pointer) => {
      const name = equipment[id]?.name ?? upgrades[id]?.name
      const result = buyMany(state, id, bulk === 'max' ? bulkMax(state, id) : bulk)
      const ok = apply(
        result.state,
        result.bought > 0 ? `Achat confirmé. ${name} ×${result.bought}.` : undefined,
        pointer,
      )
      sound.play(ok ? 'buy' : 'error')
      return ok
    },
    (id, pointer) => {
      const name = contracts[id]?.name
      if (!state.contracts.includes(id)) {
        const ok = apply(activate(state, id), `Contrat activé. ${name}.`, pointer)
        sound.play(ok ? 'contract' : 'error')
        return ok
      }
      const action = state.pausedContracts.includes(id) ? 'repris' : 'suspendu'
      const ok = apply(toggleService(state, id), `Contrat ${action}. ${name}.`, pointer)
      sound.play(ok ? 'contract' : 'error')
      return ok
    },
    (id, pointer) => {
      const ok = apply(startDaily(state, today()), 'Rendez-vous du jour activé.', pointer)
      sound.play(ok ? 'contract' : 'error')
      return ok
    },
  )
  const dialogs = createDialogs({
    onChallenge: startChallenge,
    onAbandon: () => finishChallenge(false),
    onPrestige: confirmPrestige,
    onTalent: (id) => {
      const ok = apply(buyTalent(career, id))
      sound.play(ok ? 'buy' : 'error')
      if (ok) dialogs.showPrestige(career)
    },
  })

  function showSaveStatus(error = false) {
    if (saveIssue) {
      view.saveStatus('Session temporaire', saveIssue)
      resetNote.textContent = ownsSave
        ? 'La sauvegarde d’origine sera remplacée.'
        : 'Cette action réinitialise la session temporaire.'
    } else if (error) {
      view.saveStatus('Sauvegarde indisponible', 'La partie continue. La sauvegarde sera retentée automatiquement.')
    } else {
      view.saveStatus('Sauvegarde locale', loadNote)
      resetNote.textContent = 'La progression sauvegardée sera effacée.'
    }
  }

  function persist(now = performance.now()) {
    if (saveIssue || run) return

    const snapshot = { ...career, lastSeen: Date.now() }
    lastSavedAt = now
    showSaveStatus(!saveGame(storage, snapshot))
  }

  function celebrate(prev: GameState, next: GameState) {
    const milestones: Array<[boolean, number, string, string]> = [
      [
        !prev.roomReady && next.roomReady,
        1,
        'Salle serveur opérationnelle',
        'Demande servie, profit positif, installation stable.',
      ],
      [
        !prev.datacenterReady && next.datacenterReady,
        2,
        'Datacenter certifié',
        `Prime de ${tuning.datacenterReward.toLocaleString('fr-FR')} CR encaissée.`,
      ],
      [
        !prev.aiReady && next.aiReady,
        3,
        'Empire de l’IA certifié',
        `Prime de ${tuning.aiReward.toLocaleString('fr-FR')} CR encaissée.`,
      ],
      [!prev.victory && next.victory, 4, 'Cloud orbital opérationnel', 'Objectif final atteint. La partie continue.'],
    ]
    for (const [fired, step, title, message] of milestones) {
      if (fired) {
        view.toast(title, message)
        view.say(`${title}. ${message}`)
        sound.play(next.victory ? 'victory' : 'milestone')
        dialogs.showJournal(step)
      }
    }
    const incident = next.incident
    if (incident && (!prev.incident || prev.incident.id !== incident.id)) {
      const definition = incidents[incident.id]!
      view.toast(definition.name, definition.message)
      view.say(`Incident. ${definition.name}. ${definition.message}`)
      sound.play('incident')
    }
    // Les succès d'un défi restent dans le défi : seule la carrière les mérite.
    if (!run) {
      for (const id of next.achievements) {
        if (prev.achievements.includes(id)) continue
        const achievement = achievements.find((entry) => entry.id === id)
        if (achievement) {
          view.toast(`Succès : ${achievement.name}`, achievement.hint)
          sound.play('achievement')
        }
      }
    }
    if (!prev.victory && next.victory) dialogs.showVictory(next)
  }

  function apply(next: GameState, message?: string, allowMotion = false) {
    if (next === state) return false

    const previous = state
    state = next
    if (run) run.state = next
    else career = next
    celebrate(previous, next)
    view.render(state, allowMotion)
    updatePrestigeEntry()
    if (message) view.say(message)
    persist()
    return true
  }

  function updatePrestigeEntry() {
    prestigeEntry.hidden = run !== null || !career.datacenterReady
  }

  function renderView(allowMotion = false) {
    view.render(state, allowMotion, bulk)
    difficultySelect.value = state.difficulty
  }

  const clock = createClock(() => {
    if (run) return
    const previous = career
    const next = tick(state)
    const awarded = next.awardedContracts.length > state.awardedContracts.length
    if (next !== state) refreshNeeded = true
    celebrate(previous, next)
    career = next
    state = next
    if (awarded) {
      view.say('Prime de contrat encaissée.')
      persist()
    }
  })

  function startChallenge(id: string) {
    const def = challenges.find((entry) => entry.id === id)
    if (!def || run) return

    run = { def, state: def.start(), elapsed: 0, startedAt: performance.now() }
    state = run.state
    clock.suspend()
    dialogs.showHud(def)
    updatePrestigeEntry()
    sound.play('challenge')
    renderView()
    view.say(`Défi lancé. ${def.name}. ${def.briefing}`)
  }

  function finishChallenge(success: boolean) {
    if (!run) return
    const { def, elapsed } = run
    run = null
    if (success) {
      const best = records[def.id]
      if (best === undefined || elapsed < best) {
        records = { ...records, [def.id]: elapsed }
        saveRecords(storage, records)
      }
      career = unlockAchievement(career, 'challenge-1')
      if (challenges.every((entry) => records[entry.id] !== undefined))
        career = unlockAchievement(career, 'challenge-all')
      sound.play('milestone')
      view.toast('Défi réussi', `${def.name} bouclé en ${elapsed} s.`)
      view.say(`Défi réussi. ${def.name} en ${elapsed} secondes.`)
    } else {
      sound.play('error')
      view.toast('Défi terminé', `${def.name} : retour à la carrière.`)
      view.say(`Défi terminé. ${def.name} : retour à la carrière.`)
    }
    state = career
    clock.suspend()
    dialogs.hideHud()
    updatePrestigeEntry()
    renderView()
    persist()
  }

  function confirmPrestige() {
    const next = doPrestige(career)
    if (next === career) {
      sound.play('error')
      view.say('Introduction impossible pour le moment.')
      return
    }
    career = next
    state = career
    sound.play('milestone')
    view.toast('Introduction en bourse', 'Nouvelle carrière lancée avec vos parts.')
    view.say('Introduction en bourse confirmée. Nouvelle carrière.')
    renderView()
    updatePrestigeEntry()
    persist()
  }

  function refresh(now: number) {
    if (run) {
      const elapsed = Math.floor((now - run.startedAt) / 1000)
      while (run.elapsed < elapsed) {
        run.elapsed++
        run.state = tick(run.state, () => 1)
        state = run.state
      }
      refreshNeeded = true
      dialogs.updateHud(run.elapsed, run.def)
      if (run.def.succeeded(run.state, economy(run.state))) finishChallenge(true)
      else if (run.elapsed >= run.def.timeLimit) finishChallenge(false)
    } else {
      const date = today()
      if (career.daily?.date !== date) {
        career = rolloverDaily(career, date)
        state = career
      }
      if (career.event !== eventForWeek(isoWeek(date)).id) {
        career = rolloverEvent(career, isoWeek(date))
        state = career
      }
      clock.update(now)
    }
    if (refreshNeeded) {
      refreshNeeded = false
      renderView()
    }
    if (now - lastSavedAt >= 5_000) persist(now)
  }

  process.addEventListener('click', (event) => {
    const next = clickRequest(state)
    const gain = next.balance - state.balance
    apply(next)
    sound.play(gain > 0 ? 'click' : 'error')
    if (event.detail > 0 && gain > 0) view.showRequestGain(gain)
  })
  resetButton.addEventListener('click', () => {
    if (ownsSave) saveIssue = undefined
    career = newGame()
    state = career
    run = null
    refreshNeeded = false
    lastSavedAt = performance.now()
    clock.reset()
    showSaveStatus()
    view.clearRequestGain()
    dialogs.closeAll()
    dialogs.hideHud()
    updatePrestigeEntry()
    renderView()
    persist()
    element<HTMLDetailsElement>('reset-game').closest('details')?.removeAttribute('open')
    process.focus()
    view.say('Nouvelle partie démarrée.')
  })

  element('btn-challenges').addEventListener('click', () => {
    sound.play('click')
    dialogs.showChallenges(records)
  })
  element('btn-achievements').addEventListener('click', () => {
    sound.play('click')
    dialogs.showAchievements(career)
  })
  element('btn-stats').addEventListener('click', () => {
    sound.play('click')
    dialogs.showStats(career, records)
  })
  function renderSoundButton() {
    soundButton.setAttribute('aria-pressed', String(!muted))
    soundButton.textContent = muted ? t('top.soundOff') : t('top.sound')
  }
  soundButton.addEventListener('click', toggleMute)
  element('prestige-open').addEventListener('click', () => dialogs.showPrestige(career))
  const saveCode = element<HTMLTextAreaElement>('save-code')
  element('save-export').addEventListener('click', () => {
    saveCode.value = exportSave(career)
    saveCode.select()
    view.say('Code de sauvegarde exporté dans le champ.')
  })
  element('save-import').addEventListener('click', () => {
    const result = importSave(saveCode.value)
    if ('issue' in result) {
      sound.play('error')
      view.toast('Import refusé', result.issue)
      view.say(result.issue)
      return
    }
    const ok = apply(result.state, 'Sauvegarde importée.')
    sound.play(ok ? 'buy' : 'error')
    if (ok) view.toast('Sauvegarde importée', 'La carrière chargée remplace la précédente.')
  })
  element('incident-choice').addEventListener('click', () => {
    const ok = apply(resolveIncident(state), 'Incident résorbé.')
    sound.play(ok ? 'buy' : 'error')
  })
  difficultySelect.addEventListener('change', () => {
    const next = difficultySelect.value as Difficulty
    if (run || next === career.difficulty) {
      difficultySelect.value = state.difficulty
      return
    }
    apply(
      { ...career, difficulty: next },
      `Difficulté ${next === 'standard' ? 'standard' : next === 'expert' ? 'expert' : 'détente'} appliquée.`,
    )
    view.say('Difficulté de la carrière modifiée.')
  })
  for (const [key, button] of Object.entries(bulkButtons)) {
    button.addEventListener('click', () => setBulk(key === 'max' ? 'max' : Number(key) === 10 ? 10 : 1))
  }
  function toggleMute() {
    muted = !muted
    saveMuted(storage, muted)
    renderSoundButton()
    if (!muted) sound.play('click')
  }
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const tag = (event.target as HTMLElement | null)?.tagName
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
    if (event.key === '1') setBulk(1)
    else if (event.key === '2') setBulk(10)
    else if (event.key === '3') setBulk('max')
    else if (event.key === 'm' || event.key === 'M') toggleMute()
  })
  element('victory-prestige').addEventListener('click', () => {
    dialogs.closeAll()
    dialogs.showPrestige(career)
  })

  function updateVisibility() {
    clock.suspend()
    if (document.hidden) {
      persist()
      // Le chrono d'un défi s'arrête avec l'onglet, comme la production de carrière.
      if (run) run.pausedAt = performance.now()
    } else {
      if (run?.pausedAt !== undefined) {
        run.startedAt += performance.now() - run.pausedAt
        run.pausedAt = undefined
      }
      clock.update(performance.now())
    }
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

  if (state.lastSeen !== null) {
    const away = (Date.now() - state.lastSeen) / 1000
    if (away >= 60) {
      const caught = catchUp(state, away)
      career = unlockAchievement(caught.state, 'offline')
      state = career
      if (caught.earned > 0) dialogs.showOffline(caught.seconds, caught.earned)
    }
  }

  if (state.daily?.date !== today()) {
    career = rolloverDaily(state, today())
    state = career
  }
  career = rolloverEvent(career, isoWeek(today()))
  state = career
  function getLocaleValue() {
    return getLocale()
  }
  const localeSelect = element<HTMLSelectElement>('locale-select')
  setLocale(loadLocale(storage))
  applyI18n()
  localeSelect.value = getLocaleValue()
  localeSelect.addEventListener('change', () => {
    setLocale(localeSelect.value === 'en' ? 'en' : 'fr')
    saveLocale(storage, getLocaleValue())
    applyI18n()
    renderSoundButton()
    setBulk(bulk)
    renderView()
  })
  renderSoundButton()
  updatePrestigeEntry()
  showSaveStatus()
  renderView()
  updateVisibility()
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href).catch(() => undefined)
  })
}

if (navigator.locks) {
  void navigator.locks
    .request('racktopia.save', { ifAvailable: true }, async (lock) => {
      startGame(Boolean(lock))
      // Hold ownership for the document lifetime so a second tab cannot overwrite progress.
      if (lock) await new Promise<void>(() => {})
    })
    .catch(() => startGame(true))
} else {
  // shortcut: one writable tab on browsers without Web Locks, revisit if legacy browser support is needed.
  startGame(true)
}
