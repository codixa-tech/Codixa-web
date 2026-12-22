import { useEffect, useState } from 'react';
import { Check, Printer, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { SLA, SLA_UPDATED } from '../../content/sla.js';
import { PRIORITIES } from '../../lib/sla.js';
import { date } from '../../lib/format.js';
import PriorityIcon from './PriorityIcon.jsx';

const PARTS = ['levels', 'clock', 'scope', 'plans', 'changes', 'hosting'];

const Part = ({ id, p, children }) => (
  <section className="agr__part" id={id} aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{p.title}</h2>
    {p.text && <p className="agr__text">{p.text}</p>}
    {children}
  </section>
);

const Terms = ({ items }) => (
  <dl className="agr__terms">
    {items.map((x) => (
      <div key={x.t}>
        <dt>{x.t}</dt>
        <dd>{x.d}</dd>
      </div>
    ))}
  </dl>
);

/** The agreement itself, laid out to be read, linked to by section, and printed. */
export default function Agreement() {
  const { t, lang, locale } = useI18n();
  const p = SLA[lang];
  const { levels, clock, scope, plans, changes, hosting } = p;
  const [current, setCurrent] = useState(PARTS[0]);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)), { rootMargin: '-25% 0px -65% 0px' });
    PARTS.forEach((id) => io.observe(document.getElementById(id)));
    return () => io.disconnect();
  }, []);

  return (
    <div className="agr">
      <div className="container agr__grid">
        <aside className="agr__side">
          <nav aria-label={p.toc}>
            <p>{p.toc}</p>
            <ul>
              {PARTS.map((id) => (
                <li key={id}>
                  <a href={`#${id}`} aria-current={current === id ? 'location' : undefined}>
                    {p[id].title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <p className="agr__date">
            {t('support.updated')} <span className="num">{date(SLA_UPDATED, locale, { dateStyle: 'long' })}</span>
          </p>
          <button type="button" className="agr__print" onClick={() => window.print()}>
            <Printer size={18} aria-hidden="true" /> {t('support.print')}
          </button>
        </aside>

        <div className="agr__body">
          <Part id="levels" p={levels}>
            <table className="lvl">
              <thead>
                <tr>
                  {Object.entries(levels.cols).map(([k, v]) => (
                    <th key={k} scope="col">
                      {v}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PRIORITIES.map((k) => {
                  const r = levels.rows[k];
                  return (
                    <tr key={k}>
                      <th scope="row">
                        <span className="lvl__name">
                          <PriorityIcon priority={k} /> {r.name}
                        </span>
                        <span className="lvl__when">{r.when}</span>
                        <ul>
                          {r.cases.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </th>
                      {['response', 'resolve', 'escalate'].map((c) => (
                        <td key={c} className={`lvl__${c}`} data-label={levels.cols[c]}>
                          {r[c]}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Part>

          <Part id="clock" p={clock}>
            <Terms items={clock.items} />
          </Part>

          <Part id="scope" p={scope}>
            <div className="scope">
              <div>
                <h3>{scope.inTitle}</h3>
                <ul className="scope__in">
                  {scope.in.map((x) => (
                    <li key={x}>
                      <Check size={20} aria-hidden="true" /> {x}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>{scope.outTitle}</h3>
                <ul className="scope__out">
                  {scope.out.map((x) => (
                    <li key={x}>
                      <X size={20} aria-hidden="true" /> {x}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="agr__def">{scope.bug}</p>
          </Part>

          <Part id="plans" p={plans}>
            <table className="plans">
              <thead>
                <tr>
                  {plans.cols.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {plans.rows.map((r) => (
                  <tr key={r.t}>
                    <th scope="row">{r.t}</th>
                    <td>{r.v}</td>
                    <td>{r.d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="agr__def">{plans.note}</p>
          </Part>

          <Part id="changes" p={changes}>
            <ol className="steps">
              {changes.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </Part>

          <Part id="hosting" p={hosting}>
            <Terms items={hosting.items} />
          </Part>
        </div>
      </div>
    </div>
  );
}
