import { useRef } from 'react';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { SLA } from '../../content/sla.js';
import { cairo } from '../../lib/sla.js';
import PriorityIcon from './PriorityIcon.jsx';

const SHORT = { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' };

/** The ticket taking shape while the form is filled in. Decorative: everything on it is already in the form. */
export default function TicketPreview({ draft, priority, due }) {
  const { t, lang, locale } = useI18n();
  const card = useRef(null);
  const tilt = (e) => {
    const r = card.current.getBoundingClientRect();
    card.current.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 16}deg`);
    card.current.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -12}deg`);
  };
  const rest = () => ['--rx', '--ry'].forEach((v) => card.current.style.removeProperty(v));

  return (
    <div className="tprev" onPointerMove={tilt} onPointerLeave={rest} aria-hidden="true">
      <div className={`tprev__card is-${priority}`} ref={card}>
        <PriorityIcon key={priority} priority={priority} className="tprev__icon" />
        <p className="tprev__level">{SLA[lang].levels.rows[priority].name}</p>
        <p className={`tprev__subject ${draft.subject ? '' : 'is-empty'}`} dir="auto">
          {draft.subject || t('support.subject')}
        </p>
        <p className="tprev__who" dir="auto">
          {[draft.company, draft.name].filter(Boolean).join(lang === 'ar' ? '، ' : ', ') || t('support.company')}
        </p>
        <dl>
          <div>
            <dt>{t('support.responseBy')}</dt>
            <dd className="num">{cairo(due.response, locale, SHORT)}</dd>
          </div>
          <div>
            <dt>{t('support.resolveBy')}</dt>
            <dd className="num">{cairo(due.resolve, locale, SHORT)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
