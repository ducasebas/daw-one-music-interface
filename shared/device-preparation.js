export const preparationSteps=Object.freeze([
  ['checking','Checking this TuneBox…'],['audio','Preparing local audio…'],
  ['queue','Saving your place…'],['dimming','Dimming the display…'],['ready','Ready to continue…'],
]);
export const preparationTiming=Object.freeze({noticeMs:900,stepMs:450,dimMs:750,readyMs:700,ackTimeoutMs:5000});
export const preparationLabel=step=>preparationSteps.find(([key])=>key===step)?.[1]||'Preparing TuneBox…';
