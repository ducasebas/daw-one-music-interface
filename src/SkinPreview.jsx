import React from 'react';
import {tr} from '../shared/i18n.js';
/**
 * 3.17.6: a large, drawn preview of Now Playing in a skin's own colours (no screenshot), so a skin can be judged
 * before choosing it. `look` shows the clean default or the look with the widget strip.
 */
export function SkinPreview({tokens,look='clean'}){
 const t=tokens||{};
 const style={'--sp-bg':t.background,'--sp-surface':t.surface,'--sp-text':t.text,'--sp-muted':t.muted,'--sp-accent':t.accent,'--sp-line':t.borderColor||t.muted,'--sp-radius':(Number.isFinite(t.radius)?Math.min(t.radius,14):8)+'px',fontFamily:t.font==='serif'?'Georgia,serif':undefined};
 return <span className="skin-preview" data-look={look} style={style} aria-hidden="true">
  <span className="sp-header"><i/><i/><i/><i/><b/></span>
  <span className="sp-main"><span className="sp-cover"/><span className="sp-track"><strong>Weightless</strong><small>Marconi Union</small><span className="sp-seek"><span/></span></span></span>
  {look==='widgets'&&<span className="sp-widgets"><span><i/>16:48</span><span><i/>{tr('Up next')}</span><span><i/>{tr('Source')}</span></span>}
  <span className="sp-footer"><i/><b/><i/><span className="sp-volume"><span/></span></span>
 </span>;
}
