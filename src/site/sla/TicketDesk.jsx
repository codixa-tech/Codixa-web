import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { api } from '../../data/api.js';
import { SLA } from '../../content/sla.js';
import { PRIORITIES } from '../../lib/sla.js';
import { useSettings, waLink, telLink } from '../../lib/useSettings.js';
import PriorityIcon from './PriorityIcon.jsx';
import TicketCard from './TicketCard.jsx';
import TicketPreview from './TicketPreview.jsx';

const EMPTY = { name: '', company: '', email: '', phone: '', systemName: '', subject: '', description: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REQUIRED = ['subject', 'description', 'name', 'company', 'email']; // in the order they appear
const MODES = ['new', 'track'];

function Field({ id, label, error, hint, as: Tag = 'input', wide, ...props }) {
  const { t } = useI18n();
  const describe = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`sf ${wide ? 'sf--wide' : ''} ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>
        {label} {!props.required && <span className="sf__opt">{t('support.optional')}</span>}
      </label>
      <Tag id={id} aria-invalid={!!error} aria-describedby={describe} {...props} />
      {error ? (
        <p className="sf__error" id={`${id}-err`}>
          {error}
        </p>
      ) : (
        hint && (
          <p className="sf__hint" id={`${id}-hint`}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function failure(e, t, site) {
  if (e?.status === 429) return t('support.tooMany');
  return t('support.error', { email: site.email });
}

function NewTicket({ priority, onPriority, onDraft }) {
  const { t, lang } = useI18n();
  const site = useSettings();
  const rows = SLA[lang].levels.rows;
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle'); // idle | sending
  const [failed, setFailed] = useState('');
  const [ticket, setTicket] = useState(null);
  const done = useRef(null);

  useEffect(() => {
    if (ticket) done.current?.focus();
  }, [ticket]);

  useEffect(() => {
    onDraft(ticket ? null : form);
  }, [form, ticket, onDraft]);

  const bind = (k) => ({
    id: `tk-${k}`,
    value: form[k],
    error: errors[k],
    onChange: (e) => {
      setForm((f) => ({ ...f, [k]: e.target.value }));
      if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
    },
  });

  const submit = async (e) => {
    e.preventDefault();
    if (state === 'sending') return;
    const er = {};
    REQUIRED.forEach((k) => {
      if (!form[k].trim()) er[k] = t('support.required');
    });
    if (!er.email && !EMAIL_RE.test(form.email.trim())) er.email = t('support.invalidEmail');
    setErrors(er);
    const first = REQUIRED.find((k) => er[k]);
    if (first) {
      document.getElementById(`tk-${first}`)?.focus();
      return;
    }
    setState('sending');
    setFailed('');
    try {
      const saved = await api.tickets.create({ ...form, email: form.email.trim(), priority, lang });
      setTicket(saved);
      setForm((f) => ({ ...f, subject: '', description: '' }));
    } catch (err) {
      setFailed(failure(err, t, site));
    } finally {
      setState('idle');
    }
  };

  if (ticket) {
    return (
      <div className="desk__done" role="status">
        <h3 tabIndex={-1} ref={done}>
          {t('support.registered')}
        </h3>
        <p>{t('support.registeredText')}</p>
        <TicketCard ticket={ticket} />
        <button type="button" className="btn btn--ghost" onClick={() => setTicket(null)}>
          {t('support.another')}
        </button>
      </div>
    );
  }

  return (
    <form className="sform" onSubmit={submit} noValidate>
      <fieldset className="sform__levels">
        <legend>{t('support.priority')}</legend>
        {PRIORITIES.map((p) => (
          <label key={p} className={`is-${p} ${priority === p ? 'is-on' : ''}`}>
            <input type="radio" name="tk-priority" value={p} checked={priority === p} onChange={() => onPriority(p)} />
            <PriorityIcon priority={p} />
            <span>{rows[p].name}</span>
          </label>
        ))}
        <p>
          {rows[priority].when}. {t('support.examples')} {rows[priority].cases.join(lang === 'ar' ? '، ' : '; ')}.
        </p>
      </fieldset>
      <Field label={t('support.subject')} {...bind('subject')} required wide maxLength={160} />
      <Field label={t('support.description')} hint={t('support.descriptionHint')} {...bind('description')} as="textarea" rows={5} required wide maxLength={5000} />
      <Field label={t('support.name')} {...bind('name')} required autoComplete="name" maxLength={150} />
      <Field label={t('support.company')} {...bind('company')} required autoComplete="organization" maxLength={150} />
      <Field label={t('support.email')} {...bind('email')} required type="email" autoComplete="email" dir="ltr" maxLength={254} />
      <Field label={t('support.phone')} {...bind('phone')} type="tel" autoComplete="tel" dir="ltr" maxLength={40} />
      <Field label={t('support.system')} {...bind('systemName')} wide maxLength={150} />
      {failed && (
        <p className="sform__fail" role="alert">
          {failed}
        </p>
      )}
      <button className="btn" type="submit" aria-disabled={state === 'sending'}>
        {state === 'sending' ? t('support.sending') : t('support.register')}
      </button>
    </form>
  );
}

function TrackTicket({ initial }) {
  const { t } = useI18n();
  const site = useSettings();
  const [number, setNumber] = useState(initial);
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const [ticket, setTicket] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!number.trim() || !contact.trim()) {
      setFailed(t('support.trackBoth'));
      return;
    }
    setBusy(true);
    setFailed('');
    setTicket(null);
    try {
      setTicket(await api.tickets.track(number.trim(), contact.trim()));
    } catch (err) {
      setFailed(err?.status === 404 ? t('support.notFound') : failure(err, t, site));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form className="sform" onSubmit={submit} noValidate>
        <Field id="tr-number" label={t('support.number')} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="SLA-2026-0001" dir="ltr" required autoComplete="off" />
        <Field id="tr-contact" label={t('support.contact')} value={contact} onChange={(e) => setContact(e.target.value)} dir="ltr" required autoComplete="email" />
        {failed && (
          <p className="sform__fail" role="alert">
            {failed}
          </p>
        )}
        <button className="btn" type="submit" aria-disabled={busy}>
          {busy ? t('support.searching') : t('support.showTicket')}
        </button>
      </form>
      <div role="status">{ticket && <TicketCard ticket={ticket} />}</div>
    </>
  );
}

export default function TicketDesk({ mode, onMode, number, priority, onPriority, due }) {
  const { t, isRTL } = useI18n();
  const [draft, setDraft] = useState(EMPTY); // null once the ticket is registered
  const site = useSettings();
  const onKey = (e) => {
    const next = { ArrowRight: isRTL ? 'new' : 'track', ArrowLeft: isRTL ? 'track' : 'new', Home: 'new', End: 'track' }[e.key];
    if (!next) return;
    e.preventDefault();
    onMode(next);
    document.getElementById(`desk-tab-${next}`)?.focus();
  };

  return (
    <section className="section desk" id="ticket" aria-labelledby="desk-title">
      <div className="container desk__grid">
        <div className="desk__intro">
          <h2 id="desk-title" className="h2">
            {t('support.deskTitle')}
          </h2>
          <p className="lead">{t('support.deskText')}</p>
          <ul className="desk__direct">
            {site.phone && (
              <li>
                <a href={telLink(site.phone)}>
                  <Phone size={20} aria-hidden="true" /> <span dir="ltr">{site.phone}</span>
                </a>
              </li>
            )}
            {site.whatsapp && (
              <li>
                <a href={waLink(site.whatsapp)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={20} aria-hidden="true" /> {t('contact.whatsapp')}
                </a>
              </li>
            )}
          </ul>
          {mode === 'new' && draft && <TicketPreview draft={draft} priority={priority} due={due} />}
        </div>
        <div className="desk__main">
          <div className="desk__tabs" role="tablist" aria-label={t('support.deskTitle')}>
            {MODES.map((m) => (
              <button key={m} id={`desk-tab-${m}`} type="button" role="tab" aria-selected={mode === m} aria-controls={`desk-${m}`} tabIndex={mode === m ? 0 : -1} onClick={() => onMode(m)} onKeyDown={onKey}>
                {t(m === 'new' ? 'support.register' : 'support.track')}
              </button>
            ))}
          </div>
          {/* Both panels stay mounted so switching tabs never loses what was typed. */}
          <div id="desk-new" role="tabpanel" aria-labelledby="desk-tab-new" hidden={mode !== 'new'}>
            <NewTicket priority={priority} onPriority={onPriority} onDraft={setDraft} />
          </div>
          <div id="desk-track" role="tabpanel" aria-labelledby="desk-tab-track" hidden={mode !== 'track'}>
            <TrackTicket initial={number} />
          </div>
        </div>
      </div>
    </section>
  );
}
