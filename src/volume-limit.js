import {controlVolumeLimit} from '../shared/volume.js';
import {ampPercent} from '../shared/volume-curve.js';
/** 3.28.3: the saved ceiling counts amplifier steps (the device manager enforces it that way); the local master
 * volume shows the natural scale, so the ceiling is shown on that scale too. 100 stays 100. */
export function localVolumeLimit(snapshot){
  const limit=controlVolumeLimit(snapshot);
  return snapshot?.outputVolume?.supported?ampPercent(limit):limit;
}
