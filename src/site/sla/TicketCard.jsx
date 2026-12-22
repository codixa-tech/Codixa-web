import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { SLA } from '../../content/sla.js';
import { cairo } from '../../lib/sla.js';
import PriorityIcon from './PriorityIcon.jsx';

const FULL = { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' };

/** A registered ticket: its number, status and the deadlines it is held to. */
export default function TicketCard({ ticket: k }) {
  const { t, lang, locale } = useI18n();
  const [copied, setCopied] = useState(false);
  const c = k.clock;
  const at = (iso) => cairo(Date.parse(iso), locale, FULL);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(k.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the number is on screen to copy by hand */
    }
  };
  const steps = [
    { label: c.respondedAt ? t('support.responded') : t('support.responseBy'), at: c.respondedAt || c.responseDue, state: c.responseState },
    { label: c.fixedAt ? t(k.status === 'workaround' ? 'support.workaroundAt' : 'support.fixedAt') : t('support.resolveBy'), at: c.fixedAt || c.resolveDue, state: c.resolveState },
  ];

  return (
    <article className="tcard" aria-label={`${t('support.number')} ${k.number}`}>
      <header className="tcard__head">
        <p>{t('support.number')}</p>
        <p className="tcard__number">
          <bdi className="num">{k.number}</bdi>
          <button type="button" onClick={copy} aria-label={copied ? t('support.copied') : t('support.copy')} title={copied ? t('support.copied') : t('support.copy')}>
            {copied ? <Check size={20} /> : <Copy size={20} />}
          </button>
        </p>
        <p className="tcard__meta">
          <span>
            <PriorityIcon priority={k.priority} /> {SLA[lang].levels.rows[k.priority].name}
          </span>
          <span>{t(`support.statuses.${k.status}`)}</span>
        </p>
      </header>
      <div className="tcard__body">
        <h3 dir="auto">{k.subject}</h3>
        <dl>
          {steps.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd className="num">{s.state === 'paused' ? t('support.paused') : at(s.at)}</dd>
              {['late', 'overdue'].includes(s.state) && <dd className="tcard__late">{t(`support.states.${s.state}`)}</dd>}
            </div>
          ))}
          {k.finalFixDate && !['resolved', 'closed'].includes(k.status) && (
            <div>
              <dt>{t('support.finalFix')}</dt>
              <dd className="num">{cairo(Date.parse(`${k.finalFixDate}T10:00:00Z`), locale, { weekday: 'long', day: 'numeric', month: 'long' })}</dd>
            </div>
          )}
        </dl>
        {k.note && (
          <div className="tcard__note">
            <p>{t('support.note')}</p>
            <p dir="auto">{k.note}</p>
          </div>
        )}
      </div>
    </article>
  );
}
