import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { SLA } from '../../content/sla.js';
import { PRIORITIES, addWork, cairo, clockNow, days, deadlines } from '../../lib/sla.js';
import PriorityIcon from './PriorityIcon.jsx';

const LONG = { weekday: 'long', day: 'numeric', month: 'long' };
const TIME = { hour: 'numeric', minute: '2-digit' };

/** Current time, refreshed twice a minute while the page is open. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** The part of [from, to] that falls inside a day's opening hours, as fractions of that day. */
function slice(day, from, to) {
  const span = day.close - day.open;
  const a = Math.max(from, day.open);
  const b = Math.min(to, day.close);
  return day.works && b > a ? { '--from': (a - day.open) / span, '--size': (b - a) / span } : null;
}

const inside = (day, at) => day.works && at >= day.open && at <= day.close;

/** "If I register a ticket now, when do I hear back?" answered on a calendar of working hours. */
export default function Planner({ priority, onPriority, holidays, now }) {
  const { t, lang, locale } = useI18n();
  const rows = SLA[lang].levels.rows;
  const due = deadlines(now, priority, holidays);
  const start = addWork(now, 0, holidays);
  const clock = clockNow(now, holidays);
  const ahead = days(now, 40, holidays);
  const last = ahead.findIndex((d) => due.resolve <= d.close && d.works && due.resolve >= d.open);
  const shown = ahead.slice(0, Math.max(3, last + 1));
  // Keyed by its own text, so a changed time rolls into place.
  const when = (ms) => {
    const time = cairo(ms, locale, TIME);
    const day = cairo(ms, locale, LONG);
    return (
      <>
        <span className="plan__time num">
          <span key={time + day}>{time}</span>
        </span>{' '}
        <span className="plan__date">{day}</span>
      </>
    );
  };

  return (
    <div className={`plan is-${priority}`}>
      <fieldset className="plan__levels">
        <legend>{t('support.planLegend')}</legend>
        {PRIORITIES.map((p) => (
          <label key={p} className={`lvl-card is-${p} ${priority === p ? 'is-on' : ''}`}>
            <input type="radio" name="plan-priority" value={p} checked={priority === p} onChange={() => onPriority(p)} />
            <PriorityIcon priority={p} />
            <span className="plan__name">{rows[p].name}</span>
            <span className="plan__when">{rows[p].when}</span>
          </label>
        ))}
      </fieldset>

      <div className="plan__board">
        <p className="plan__status">
          <span className={`plan__live ${clock.running ? 'is-on' : ''}`} aria-hidden="true" />
          {clock.running ? t('support.clockOn') : t('support.clockOff', { when: cairo(clock.next, locale, { weekday: 'long', ...TIME }) })}
        </p>
        <dl className="plan__due">
          <div className="is-response">
            <dt>{t('support.responseBy')}</dt>
            <dd>{when(due.response)}</dd>
          </div>
          <div className="is-resolve">
            <dt>{t('support.resolveBy')}</dt>
            <dd>{when(due.resolve)}</dd>
          </div>
        </dl>

        {/* The same answer drawn as days; screen readers already have it in the list above. */}
        <ol className="week" key={priority} aria-hidden="true">
          {shown.map((d, i) => {
            const past = slice(d, d.open, now);
            const response = slice(d, start, due.response);
            const resolve = slice(d, due.response, due.resolve);
            return (
              <li key={d.date} className={`week__day ${d.works ? '' : 'is-off'}`} style={{ '--i': i }}>
                <span className="week__label">
                  <b>{i === 0 ? t('support.today') : cairo(d.open, locale, { weekday: 'short' })}</b>
                  <span className="num">{cairo(d.open, locale, { day: 'numeric' })}</span>
                </span>
                <span className="week__track">
                  {!d.works && <span className="week__off">{t(d.holiday ? 'support.holiday' : 'support.off')}</span>}
                  {past && <i className="week__past" style={past} />}
                  {inside(d, now) && <i className="week__now" style={{ '--at': (now - d.open) / (d.close - d.open) }} />}
                  {response && <i className="week__run is-response" style={response} />}
                  {resolve && <i className="week__run is-resolve" style={resolve} />}
                  {inside(d, due.response) && <i className="week__pin is-response" style={{ '--at': (due.response - d.open) / (d.close - d.open) }} />}
                  {inside(d, due.resolve) && <i className="week__pin is-resolve" style={{ '--at': (due.resolve - d.open) / (d.close - d.open) }} />}
                </span>
                {d.works && (
                  <span className="week__hours num">
                    <span>{cairo(d.open, locale, { hour: 'numeric' })}</span>
                    <span>{cairo(d.close, locale, { hour: 'numeric' })}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
