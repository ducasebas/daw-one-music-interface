/** The switch is independent of its RGB lamp and the separate halt-wake circuit. */
export const buttonShortActions = Object.freeze([
  ['screen-rest', 'Screen rest, music continues'],
  ['local-standby', 'Local audio standby (mute)'],
]);
export const buttonLongActions = Object.freeze([
  ['power-off', 'Power off TuneBox'],
  ...buttonShortActions,
  ['none', 'Do nothing'],
]);
export function buttonSettings(value = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => key !== 'longPress')) throw Error('Invalid power button settings');
  const longPress = value.longPress ?? 'power-off';
  if (!buttonLongActions.some(([id]) => id === longPress)) throw Error('Invalid long press action');
  return {longPress};
}
export function physicalButtonAction(type, preferences, awake) {
  if (!['short', 'long'].includes(type)) throw Error('Unsupported button event');
  // Wake must always work, even with a PIN or when the short action mutes audio.
  if (type === 'short' && awake === false) return 'wake';
  return type === 'long' ? buttonSettings(preferences.prefs?.button).longPress : preferences.buttonAction;
}
