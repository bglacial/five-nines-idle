import { t } from '../content/i18n.ts'
import type { MessageKey } from '../content/i18n.ts'

// Applique le catalogue aux éléments statiques marqués data-i18n.
export function applyI18n(scope: ParentNode = document): void {
  for (const node of scope.querySelectorAll('[data-i18n]')) {
    const key = node.getAttribute('data-i18n') as MessageKey | null
    if (key) node.textContent = t(key)
  }
}
