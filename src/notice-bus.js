/**
 * 3.28.13 (owner, 9 December 2026: "De pop-up melding om bij de groep te komen en alle andere soort meldingen moeten
 * natuurlijk wel via notificatie centrum gaan"): on the wall, prompts and messages no longer pop up in the middle of
 * the screen. They are posted here and appear as entries in the notification tray, where the bell (or the bell that
 * drops in over a collapsed menu) leads to them.
 *
 * A notice: {id, icon, title, detail, params?, attention?, actions?: [{label, run}]}.
 */
const items = new Map(), listeners = new Set();
const emit = () => { const list = [...items.values()]; for (const fn of listeners) fn(list); };
export function postNotice(notice) {
  if (!notice?.id) return;
  const old = items.get(notice.id);
  if (old && JSON.stringify({...old, actions: old.actions?.map(a => a.label)}) === JSON.stringify({...notice, actions: notice.actions?.map(a => a.label)})) { items.set(notice.id, notice); return; }
  items.set(notice.id, notice); emit();
}
export function clearNotice(id) { if (items.delete(id)) emit(); }
export function subscribeNotices(fn) { listeners.add(fn); fn([...items.values()]); return () => listeners.delete(fn); }
