import { contracts, equipment, incidents, tuning, upgrades } from '../content/catalog.ts'
import type { Equipment, Requirement, Upgrade } from '../content/catalog.ts'
import { dailyFor } from '../content/dailies.ts'
import { events } from '../content/events.ts'
import { t } from '../content/i18n.ts'
import {
  aiConditions,
  bulkMax,
  bulkPrice,
  certifiedServices,
  economy,
  getOffer,
  missingRequirement,
  roomConditions,
  scale,
  serviceScale,
  signedShare,
} from '../game/game.ts'
import type { GameState } from '../game/game.ts'

const numbers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const format = (value: number) => numbers.format(value)
const credits = (value: number) => `${format(value)} CR`

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const match = document.getElementById(id)
  if (!match) throw new Error(`Missing element: ${id}`)
  return match as T
}

const fields = Object.fromEntries(
  [
    'room-step',
    'room-title',
    'objective',
    'progress-label',
    'progress-value',
    'room-state-text',
    'capacity',
    'served',
    'demand',
    'profit',
    'balance',
    'click-gain',
    'diagnostic',
    'thermal-status-text',
    'heat-reading',
    'electricity',
    'save-label',
    'save-note',
    'announcement',
    'bandwidth',
    'milestone-text',
    'incident-text',
    'inference-reading-text',
  ].map((id) => [id, element(id)]),
)

function set(id: string, text: string) {
  const field = fields[id]
  if (field && field.textContent !== text) field.textContent = text
}

function requirementLabel(requirement: Requirement) {
  if ('roomReady' in requirement) return 'Se débloque après la certification de la salle serveur'
  if ('datacenterReady' in requirement) return 'Se débloque après la certification Datacenter'
  if ('aiReady' in requirement) return 'Se débloque après la certification de l’Empire de l’IA'
  if ('contract' in requirement) return `Requiert le contrat ${contracts[requirement.contract]!.name}`
  if ('traffic' in requirement) return `Requiert ${format(requirement.traffic)} requêtes servies`
  return `Requiert ${requirement.quantity} ${equipment[requirement.purchase]?.icon === 'pc' ? 'PC' : equipment[requirement.purchase]?.name}`
}

function equipmentEffect(item: Equipment) {
  if (item.bandwidth) return `+${format(item.bandwidth)} req/s réseau · ${credits(item.electricity)}/s`
  const parts = []
  if (item.capacity > 0) parts.push(`+${format(item.capacity)} req/s`)
  if (item.inference) parts.push(`+${format(item.inference)} req/s d’inférence`)
  if (item.heat > 0) parts.push(`+${format(item.heat)} chaleur`)
  if (item.cooling > 0) parts.push(`+${format(item.cooling)} refroidissement`)
  parts.push(`${credits(item.electricity)}/s`)
  return parts.join(' · ')
}

function upgradeEffect({ effect }: Upgrade) {
  if ('manual' in effect) return `+${credits(effect.manual)} par clic`
  if ('capacityMultiplier' in effect) return `+${format((effect.capacityMultiplier - 1) * 100)} % de capacité`
  return `−${format((1 - effect.electricityMultiplier) * 100)} % d’électricité des machines`
}

function row(
  name: string | (() => string),
  id: string,
  effect: string,
  icon: string,
  action: (pointer: boolean) => boolean,
) {
  const nameOf = typeof name === 'function' ? name : () => name
  const item = document.createElement('li')
  item.className = 'offer'
  item.innerHTML = `
    <span class="icon-chip" aria-hidden="true"><i class="icon"></i><span class="offer-flash"></span></span>
    <div class="offer-text"><span class="offer-name"></span><span class="offer-effect"></span><span class="offer-requirement"></span></div>
    <button type="button" class="offer-button"><span class="offer-price"></span></button>`
  const mark = item.querySelector('.icon')!
  const flash = item.querySelector('.offer-flash')!
  const title = item.querySelector('.offer-name')!
  const description = item.querySelector<HTMLElement>('.offer-effect')!
  const requirement = item.querySelector<HTMLElement>('.offer-requirement')!
  const button = item.querySelector('button')!
  const price = item.querySelector<HTMLElement>('.offer-price')!
  mark.classList.add(`icon--${icon}`)
  title.textContent = nameOf()
  description.id = `effect-${id}`
  description.textContent = effect
  requirement.id = `requirement-${id}`
  requirement.hidden = true
  button.setAttribute('aria-describedby', `${description.id} ${requirement.id}`)
  button.addEventListener('click', (event) => {
    if (button.getAttribute('aria-disabled') === 'true') return

    const pointer = event.detail > 0
    if (action(pointer) && pointer && flash.getAnimations().length === 0) {
      flash.animate(
        [
          { opacity: 1, transform: reducedMotion.matches ? 'none' : 'scale(.95)' },
          { opacity: 0, transform: reducedMotion.matches ? 'none' : 'scale(1.2)' },
        ],
        { ...roomAnimation, duration: 200 },
      )
    }
  })

  return {
    item,
    update(
      value: string,
      label: string,
      reason: string,
      enabled: boolean,
      active: boolean,
      owned = 0,
      warning = false,
    ) {
      const titleText = owned > 0 ? `${nameOf()} ×${format(owned)}` : nameOf()
      if (title.textContent !== titleText) title.textContent = titleText
      if (price.textContent !== value) price.textContent = value
      button.setAttribute('aria-label', label)
      button.setAttribute('aria-disabled', String(!enabled))
      item.classList.toggle('is-active', active)
      requirement.classList.toggle('is-warning', warning)
      requirement.hidden = reason === ''
      if (requirement.textContent !== reason) requirement.textContent = reason
    },
  }
}

const scene = element('scene')
const milestone = element('milestone')
const props = element('scene-objects')
const incidentBanner = element('incident-banner')
const incidentChoice = element<HTMLButtonElement>('incident-choice')
const inferenceReading = element('inference-reading')
const inferenceMeter = element<HTMLMeterElement>('inference-meter')
const ribbon = element('era-ribbon')
const ribbonSteps = [...ribbon.children] as HTMLElement[]
const toasts = element('toasts')
const thermalStatus = element('thermal-status')
const roomState = element('room-state')
const progress = element<HTMLProgressElement>('progress-bar')
const meter = element<HTMLMeterElement>('heat-meter')
const networkMeter = element<HTMLMeterElement>('network-meter')
const networkReading = element('network-reading')
const networkSection = element('network-section')
const proSection = element('pro-section')
const requestGain = element('request-gain')
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const roomAnimation = { duration: 260, easing: getComputedStyle(scene).getPropertyValue('--ease-out').trim() }

function eraTitle(step: number): string {
  return [t('era.garage'), t('era.room'), t('era.datacenter'), t('era.ai'), t('era.orbital')][step]!
}

function milestoneTitle(index: number): string {
  return [t('milestone.room'), t('milestone.datacenter'), t('milestone.ai'), t('milestone.orbital')][index]!
}

const stations = [
  { id: 'pc', label: 'PC', icon: 'pc', visible: 3, era: 0 },
  { id: 'rack', label: 'Rack', icon: 'rack', visible: 2, era: 0 },
  { id: 'fan', label: 'Ventilation', icon: 'fan', visible: 2, era: 0 },
  { id: 'gpu-cluster', label: 'Grappe GPU', icon: 'gpu', visible: 2, era: 2 },
  { id: 'orbital-module', label: 'Module orbital', icon: 'orbital', visible: 1, era: 3 },
] as const

function eraStep(state: GameState) {
  return Number(state.roomReady) + Number(state.datacenterReady) + Number(state.aiReady) + Number(state.victory)
}

function artLevel(state: GameState) {
  return state.victory ? 3 : state.aiReady ? 2 : state.roomReady ? 1 : 0
}

function progressTo(label: string, amount: number, total: number, unit = '') {
  set('progress-label', label)
  set('progress-value', `${format(Math.min(amount, total))} / ${format(total)}${unit}`)
  progress.max = total
  progress.value = amount
}

function renderDatacenterObjective(state: GameState, stats: ReturnType<typeof economy>) {
  const next = tuning.datacenterContracts.find((id) => !state.contracts.includes(id))
  const toResume = state.pausedContracts[0]
  if (state.datacenterReady) {
    set('objective', `Datacenter certifié. Prime de ${credits(tuning.datacenterReward)} encaissée.`)
    progressTo('Débit servi', stats.served, stats.demand, ' req/s')
  } else if (toResume || next) {
    const id = toResume ?? next!
    const contract = contracts[id]!
    const signedDemand = state.contracts.reduce((total, signed) => total + (contracts[signed]!.demand ?? 0), 0)
    const target = signedDemand + (toResume ? 0 : (contract.demand ?? 0))
    set(
      'objective',
      stats.limit < target
        ? `Prépare ${format(target)} req/s avant de ${toResume ? 'reprendre' : 'signer'} ${contract.name}.`
        : `${toResume ? 'Reprends' : 'Signe'} ${contract.name}. Ton installation peut absorber son trafic.`,
    )
    progressTo('Débit disponible', stats.limit, target, ' req/s')
  } else {
    set(
      'objective',
      `Sers toute la demande avec un profit positif et respecte les trois engagements sur ${tuning.serviceWindow} s.`,
    )
    progressTo('Contrats conformes', certifiedServices(stats), tuning.datacenterContracts.length)
  }
}

function renderObjective(state: GameState, stats: ReturnType<typeof economy>) {
  if (state.victory) {
    set(
      'objective',
      'Cloud orbital opérationnel. Continue l’optimisation ou relance une carrière en bourse depuis le pied de page.',
    )
    progressTo('Débit servi', stats.served, stats.demand, ' req/s')
    return
  }
  if (state.aiReady) {
    const rule = missingRequirement(state, contracts.deepspace?.requirements)
    set(
      'objective',
      rule
        ? 'Prépare les 480 req/s : capacité, liaison laser et refroidissement.'
        : 'Signe Réseau interplanétaire et sers toute la demande.',
    )
    progressTo('Débit servi', stats.served, stats.demand, ' req/s')
    return
  }
  if (state.datacenterReady) {
    const conditions = aiConditions(state, stats)
    const ready = Object.values(conditions).filter(Boolean).length
    let objective = `Installe ${tuning.aiQuantity} ${equipment[tuning.aiEquipment]!.name}s.`
    if (conditions.clusters) objective = `Signe ${tuning.aiContracts.map((id) => contracts[id]!.name).join(' et ')}.`
    if (conditions.clusters && conditions.contracts) objective = 'Sers toute la demande d’inférence.'
    if (conditions.clusters && conditions.contracts && conditions.served)
      objective = 'Garde un profit positif pour valider l’ère.'
    set('objective', objective)
    progressTo('Conditions de l’ère IA', ready, 4)
    return
  }
  if (state.roomReady) {
    if (!state.contracts.includes('video')) {
      set('objective', `Active le contrat ${contracts.video!.name} pour développer la salle.`)
      progressTo('Contrats actifs', state.contracts.length, tuning.roomContracts.length + 1)
    } else if (state.contracts.length === tuning.roomContracts.length + 1 && stats.served < stats.demand) {
      set('objective', 'Ajuste ton équipement pour servir toute la demande vidéo.')
      progressTo('Débit servi', stats.served, stats.demand, ' req/s')
    } else {
      renderDatacenterObjective(state, stats)
    }
    return
  }
  const room = roomConditions(state, stats)
  if (!state.inventory.pc) {
    set('objective', 'Traite des requêtes pour financer ton premier PC.')
    const price = getOffer(state, 'pc')!.price
    progressTo('Premier PC', Math.floor(state.balance / scale), price, ' CR')
  } else if (!state.contracts.includes('blog')) {
    set('objective', 'Active le blog personnel pour donner du travail à ton PC.')
    progressTo('Contrats actifs', state.contracts.length, 2)
  } else if (!state.contracts.includes('shop')) {
    const rule = missingRequirement(state, contracts.shop?.requirements)
    set(
      'objective',
      rule
        ? 'Sers le trafic du blog pour débloquer la boutique en ligne.'
        : 'Active la boutique en ligne pour augmenter la demande.',
    )
    if (rule && 'traffic' in rule) progressTo('Requêtes servies', Math.floor(state.traffic / scale), rule.traffic)
    else progressTo('Contrats actifs', state.contracts.length, 2)
  } else if (!room.rack) {
    const rule = getOffer(state, 'rack')?.requirement
    set(
      'objective',
      rule ? 'Développe ton trafic pour débloquer ton premier rack.' : 'Installe un rack pour transformer le garage.',
    )
    if (rule && 'traffic' in rule) progressTo('Requêtes servies', Math.floor(state.traffic / scale), rule.traffic)
    else progressTo('Premier rack', Math.floor(state.balance / scale), getOffer(state, 'rack')!.price, ' CR')
  } else {
    set('objective', 'Sers toute la demande et dégage un profit pour certifier ta salle.')
    progressTo('Conditions remplies', Object.values(room).filter(Boolean).length, 4)
  }
}

function renderDiagnostic(state: GameState, stats: ReturnType<typeof economy>) {
  const messages = []
  const incident = state.incident ? incidents[state.incident.id] : undefined
  if (incident) messages.push(`${incident.name} : ${incident.message}`)
  if (stats.inferenceDemand > stats.inferenceServed)
    messages.push('Capacité d’inférence insuffisante. Ajoute une grappe GPU.')
  if (stats.capacity === 0) messages.push('Installe un PC pour automatiser le traitement.')
  if (stats.demand === 0 && stats.capacity > 0) messages.push('Active un contrat pour générer de la demande.')
  if (stats.heat > stats.cooling) {
    messages.push(
      stats.demand > stats.effective && stats.effective <= stats.bandwidth
        ? 'Refroidissement insuffisant. Ajoute de la ventilation.'
        : 'La chaleur réduit la capacité disponible.',
    )
  }
  if (stats.demand > 0 && stats.demand < stats.limit)
    messages.push('Demande insuffisante. Ta capacité dépasse le trafic actif.')
  if (stats.demand > stats.bandwidth && stats.bandwidth <= stats.effective) {
    messages.push('Réseau saturé. Ajoute une liaison pour augmenter le débit.')
  }
  if (
    stats.demand > stats.effective &&
    stats.effective <= stats.bandwidth &&
    stats.capacity > 0 &&
    stats.heat <= stats.cooling
  ) {
    messages.push('Capacité insuffisante. Ajoute du matériel ou améliore le CPU.')
  }
  if (stats.penalties > 0)
    messages.push(
      `Pénalités de service : ${credits(stats.penalties)}/s. Suspends un contrat pro pour réduire la charge.`,
    )
  if (stats.profit < 0 && stats.penalties === 0)
    messages.push('L’électricité coûte plus que les requêtes ne rapportent.')
  set('diagnostic', messages.join(' ') || 'Toute la demande est servie. Ton installation est bien dimensionnée.')
  const hot = stats.heat > stats.cooling
  set('thermal-status-text', hot ? t('status.hot') : t('status.stable'))
  set('room-state-text', hot ? t('status.hot') : stats.capacity > 0 ? t('status.online') : t('status.idle'))
  thermalStatus.classList.toggle('is-warning', hot)
  roomState.classList.toggle('is-warning', hot)
  roomState.classList.toggle('is-online', !hot && stats.capacity > 0)
  set('heat-reading', `${format(stats.heat)} / ${format(stats.cooling)}`)
  meter.max = Math.max(stats.heat, stats.cooling)
  meter.value = stats.heat
  meter.classList.toggle('is-warning', hot)
  set('bandwidth', `${format(stats.served)} / ${format(stats.bandwidth)} req/s`)
  networkMeter.max = stats.bandwidth
  networkMeter.value = stats.served
  networkMeter.classList.toggle('is-warning', stats.demand > stats.bandwidth && stats.served === stats.bandwidth)
}

type OfferAction = (id: string, pointer: boolean) => boolean

export type Bulk = 1 | 10 | 'max'

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function createView(onBuy: OfferAction, onContract: OfferAction, onDaily: OfferAction) {
  const purchases = [
    ...Object.entries(equipment).map(([id, item]) => ({
      id,
      ...item,
      get name() {
        return item.name
      },
      effectText: equipmentEffect(item),
      section: item.bandwidth ? 'network' : 'equipment',
    })),
    ...Object.entries(upgrades).map(([id, item]) => ({
      id,
      ...item,
      get name() {
        return item.name
      },
      effectText: upgradeEffect(item),
      section: 'upgrades',
    })),
  ].map((entry) => {
    const { id, icon, effectText, section, requirements } = entry
    const name = entry.name
    const offer = row(
      () => entry.name,
      id,
      effectText,
      icon,
      (pointer) => onBuy(id, pointer),
    )
    element(section).append(offer.item)
    return { ...offer, id, name, datacenterOffer: requirements?.some((rule) => 'contract' in rule) }
  })
  const dailyOffer = row(
    () => t('daily.row'),
    'daily',
    '',
    'contract',
    (pointer) => onDaily('daily', pointer),
  )
  element('contracts').prepend(dailyOffer.item)

  const clients = Object.entries(contracts).map(([id, contract]) => {
    const { sla, rate } = contract
    const demand = contract.inference ?? contract.demand ?? 0
    const volume = contract.inference
      ? `+${format(contract.inference)} req/s d’inférence`
      : `+${format(contract.demand ?? 0)} req/s de demande`
    const effect = sla
      ? `${volume} · ${credits(rate!)}/req · ≥ ${sla.target} % sur ${tuning.serviceWindow} s · −${credits(sla.penalty)}/s sous le seuil · Prime ${credits(sla.bonus)}`
      : volume
    const offer = row(
      () => contract.name,
      id,
      effect,
      'contract',
      (pointer) => onContract(id, pointer),
    )
    element(sla ? 'pro-contracts' : 'contracts').append(offer.item)
    return { ...offer, id, ...contract, demand, def: contract }
  })

  const stationViews = stations.map((station) => {
    const group = document.createElement('div')
    group.innerHTML = '<dt><i class="icon" aria-hidden="true"></i><span></span></dt><dd>0</dd>'
    group.querySelector('i')!.classList.add(`icon--${station.icon}`)
    group.querySelector('span')!.textContent = station.label
    element('scene-inventory').append(group)
    const count = group.querySelector('dd')!
    const machines = Array.from({ length: station.visible }, (_, index) => {
      const prop = document.createElement('i')
      prop.className = `machine machine--${station.id} machine--${station.id}-${index + 1}`
      prop.hidden = true
      props.append(prop)
      return prop
    })
    return { ...station, count, machines }
  })
  let lastStep: number | undefined
  let earned = 0
  let gainTimeout: number | undefined

  function hideRequestGain() {
    earned = 0
    requestGain.classList.remove('is-visible')
  }

  return {
    render(state: GameState, allowMotion = false, bulk: Bulk = 1) {
      const stats = economy(state)
      renderObjective(state, stats)
      renderDiagnostic(state, stats)
      networkReading.hidden = networkSection.hidden = proSection.hidden = !state.roomReady
      const step = eraStep(state)
      ribbonSteps.forEach((li, index) => {
        li.classList.toggle('is-done', index < step)
        if (index === step) li.setAttribute('aria-current', 'step')
        else li.removeAttribute('aria-current')
      })
      const incident = state.incident ? incidents[state.incident.id] : undefined
      incidentBanner.hidden = !incident
      if (incident && state.incident) {
        set('incident-text', `${incident.name} · ${incident.message} · ${state.incident.left} s`)
      }
      inferenceReading.hidden = stats.inferenceDemand === 0 && !state.aiReady
      set('inference-reading-text', `${format(stats.inferenceServed)} / ${format(stats.inferenceDemand)} req/s`)
      inferenceMeter.max = Math.max(stats.inferenceDemand, 1)
      inferenceMeter.value = stats.inferenceServed
      inferenceMeter.classList.toggle('is-warning', stats.inferenceServed < stats.inferenceDemand)
      const currentEvent = state.event ? events.find((entry) => entry.id === state.event) : undefined
      const banner = document.getElementById('event-banner')
      if (banner) {
        banner.hidden = !currentEvent
        if (currentEvent)
          banner.textContent = `${t('event.label')} : ${currentEvent.name} — ${currentEvent.description}`
      }
      set(
        'milestone-text',
        state.victory
          ? milestoneTitle(3)
          : state.aiReady
            ? milestoneTitle(2)
            : state.datacenterReady
              ? milestoneTitle(1)
              : milestoneTitle(0),
      )
      set('balance', format(Math.floor(state.balance / scale)))
      set('click-gain', `+${credits(stats.manual)}`)
      element('click-gain').setAttribute(
        'aria-label',
        `${format(stats.manual)} crédit${stats.manual === 1 ? '' : 's'} par clic`,
      )
      set('capacity', format(stats.effective))
      set('served', format(stats.served))
      set('demand', format(stats.demand))
      set('profit', stats.profit > 0 ? `+${format(stats.profit)}` : format(stats.profit))
      set('electricity', format(stats.electricity))
      element('profit').dataset.sign = Math.sign(stats.profit).toString()

      for (const { id, name, update, item, datacenterOffer } of purchases) {
        item.hidden = Boolean(datacenterOffer && !state.roomReady)
        const offer = getOffer(state, id)!
        const count = bulk === 'max' ? bulkMax(state, id) : bulk
        const total = bulkPrice(state, id, Math.max(count, 1))
        const gap = Math.ceil((total * scale - state.balance) / scale)
        const reason = offer.sold
          ? ''
          : offer.requirement
            ? requirementLabel(offer.requirement)
            : !offer.affordable || total > state.balance / scale
              ? t('msg.missing', { amount: credits(gap) })
              : ''
        const value = offer.sold ? t('btn.bought') : count > 1 ? `×${count} · ${credits(total)}` : credits(offer.price)
        update(
          value,
          offer.sold ? `${name} acheté` : `Acheter ${name} pour ${value}`,
          reason,
          !offer.sold && reason === '',
          offer.sold,
          offer.sold ? 0 : offer.owned,
        )
      }
      const date = today()
      const pool = dailyFor(date)
      const signed = state.daily?.date === date
      const finished = signed && state.daily?.done === true
      dailyOffer.update(
        !signed ? t('btn.activate') : finished ? t('daily.done') : t('daily.running'),
        !signed
          ? 'Activer le rendez-vous du jour'
          : finished
            ? 'Rendez-vous du jour terminé'
            : 'Rendez-vous du jour en cours',
        !signed
          ? `${pool.name} · +${format(pool.demand)} req/s · ${credits(pool.rate)}/req · prime ${credits(pool.bonus)}`
          : finished
            ? `Prime de ${credits(pool.bonus)} encaissée pour aujourd’hui.`
            : `${format(state.daily!.served)} / ${format(pool.demand)} req/s servis · prime ${credits(pool.bonus)}`,
        !signed,
        finished,
        0,
      )
      const choice = incident?.choice
      const canPay = Boolean(choice) && state.balance >= (choice?.cost ?? 0) * scale
      incidentChoice.hidden = !canPay || !choice
      if (canPay && choice) incidentChoice.textContent = `${choice.label} · ${credits(choice.cost)}`
      for (const { id, name, demand, sla, requirements, update, def } of clients) {
        const signed = state.contracts.includes(id)
        const requirement = missingRequirement(state, requirements)
        if (!sla || (!signed && requirement)) {
          update(
            signed ? t('btn.active') : requirement ? t('btn.locked') : t('btn.activate'),
            signed ? `${name} actif` : requirement ? `Verrouillé : contrat ${name}` : `Activer le contrat ${name}`,
            requirement && !signed ? requirementLabel(requirement) : '',
            !signed && !requirement,
            signed,
          )
        } else {
          const service = stats.services.find((contract) => contract.id === id)
          if (service) {
            const charge = service.penalty ? ` · pénalité −${credits(service.penalty)}/s` : ''
            const measure = `${format(service.delivered)} / ${format(demand)} req/s · ${credits(service.revenue)}/s de recettes`
            const quality = service.history.length
              ? `${format((service.quality * 100) / serviceScale)} % sur ${service.history.length} s`
              : 'Mesure en cours'
            const bonus = state.awardedContracts.includes(id) ? ' · Prime encaissée' : ''
            update(
              'Suspendre',
              `Suspendre ${name}`,
              `${measure} · ${quality}${charge}${bonus}`,
              true,
              true,
              0,
              service.penalty > 0,
            )
          } else {
            // La prévision suit le bassin du contrat : capacité classique + réseau, ou inférence GPU + thermique.
            const share = signedShare(stats, def)
            const risk = Math.floor(share * serviceScale) < sla.target * 100
            const request = `${signed ? 'En pause · ' : ''}Prévision : ${format(demand * share)} / ${format(demand)} req/s`
            const charge = risk ? ` · risque de −${credits(sla.penalty)}/s` : ''
            const action = signed ? t('btn.resume') : t('btn.sign')
            update(action, `${action} ${name}`, `${request}${charge}`, true, false, 0, risk)
          }
        }
      }
      const level = artLevel(state)
      for (const { id, count, machines, era } of stationViews) {
        const quantity = state.inventory[id] ?? 0
        if (count.textContent !== format(quantity)) count.textContent = format(quantity)
        machines.forEach((machine, index) => {
          const visible = index < quantity && (era === 0 ? level === 0 : level >= era)
          if (machine.hidden === !visible) return
          machine.hidden = !visible
          if (visible && allowMotion) {
            machine.animate(
              [
                { opacity: 0, translate: reducedMotion.matches ? 'none' : '0 32%' },
                { opacity: 1, translate: 'none' },
              ],
              roomAnimation,
            )
          }
        })
      }
      scene.classList.toggle('is-certified', state.roomReady)
      scene.classList.toggle('is-ai', state.aiReady)
      scene.classList.toggle('is-orbital', state.victory)
      if (lastStep !== step) {
        const advanced = lastStep !== undefined && step > lastStep
        lastStep = step
        scene.classList.toggle('is-transitioning', advanced && allowMotion)
        milestone.hidden = step === 0
        set('room-title', eraTitle(step))
        set('room-step', eraTitle(step))
        document.title = `Racktopia · ${eraTitle(step)}`
        if (advanced && allowMotion) {
          milestone.animate(
            [
              { opacity: 0, transform: reducedMotion.matches ? 'none' : 'translateY(25%) scale(0.96)' },
              { opacity: 1, transform: 'none' },
            ],
            roomAnimation,
          )
        }
      }
    },
    toast(title: string, message: string) {
      const node = document.createElement('div')
      node.className = 'toast'
      const strong = document.createElement('strong')
      strong.textContent = title
      const body = document.createElement('span')
      body.textContent = message
      node.append(strong, body)
      toasts.append(node)
      if (!reducedMotion.matches) {
        node.animate(
          [
            { opacity: 0, translate: '0 40%' },
            { opacity: 1, translate: 'none' },
          ],
          roomAnimation,
        )
      }
      window.setTimeout(() => node.remove(), 4_600)
      while (toasts.children.length > 4) toasts.firstElementChild?.remove()
    },
    showRequestGain(gain: number) {
      earned += gain
      requestGain.textContent = `+${credits(earned / scale)}`
      requestGain.classList.add('is-visible')
      window.clearTimeout(gainTimeout)
      gainTimeout = window.setTimeout(hideRequestGain, 700)
    },
    clearRequestGain() {
      window.clearTimeout(gainTimeout)
      hideRequestGain()
      requestGain.textContent = ''
    },
    say(message: string) {
      set('announcement', message)
    },
    saveStatus(label: string, note?: string) {
      set('save-label', label)
      set('save-note', note ?? 'La production tourne tant que cette page est visible.')
      element('save-status').classList.toggle('is-warning', Boolean(note))
    },
  }
}
