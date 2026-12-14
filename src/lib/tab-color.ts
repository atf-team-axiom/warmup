const TABS = ['coral', 'sky', 'mint', 'grape']

/** A stable colour per list, so each one is recognisable across devices. */
export function tabColor(id: string) {
  const sum = [...id].reduce((total, char) => total + char.charCodeAt(0), 0)
  return `var(--color-tab-${TABS[sum % TABS.length]})`
}
