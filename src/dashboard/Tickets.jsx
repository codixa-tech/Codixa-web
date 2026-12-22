import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, MessageCircle, Phone, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { useToast } from '../components/Toast.jsx';
import PriorityMark from '../components/PriorityMark.jsx';
import { useData } from '../lib/useData.js';
import { api } from '../data/api.js';
import { date } from '../lib/format.js';
import { PRIORITIES, cairo } from '../lib/sla.js';
import { telLink, waLink } from '../lib/useSettings.js';
import { Empty, Field, Modal, Switch, useConfirm } from './ui.jsx';
import './tickets.css';

const STATES = ['open', 'done'];
const STATUSES = ['in_progress', 'waiting', 'workaround', 'resolved', 'closed'];
const SHORT = { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' };

/** Egyptian local mobiles (01xxxxxxxxx) become +20…; anything else is used as typed. */
const waNumber = (phone) => {
  const d = phone.replace(/\D/g, '');
  return d.length === 11 && d.startsWith('01') ? `2${d}` : d.replace(/^00/, '');
};

function Deadline({ label, state, due, done }) {
  const { t, locale } = useI18n();
  const at = state === 'met' || state === 'late' ? done : due;
  return (
    <div className={`tk__due is-${state}`}>
      <dt>{label}</dt>
      <dd>
        {t(`dash.tickets.clock.${state}`)} {state !== 'paused' && <span className="num">{cairo(Date.parse(at), locale, SHORT)}</span>}
      </dd>
    </div>
  );
}

function Editor({ ticket, onClose }) {
  const { t } = useI18n();
  const toast = useToast();
  const [f, setF] = useState({
    status: ticket.status,
    priority: ticket.priority,
    note: ticket.note,
    internalNote: ticket.internalNote,
    finalFixDate: ticket.finalFixDate || '',
    notify: false,
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async () => {
    setBusy(true);
    const { status, ...rest } = f;
    try {
      await api.tickets.update(ticket.id, { ...rest, finalFixDate: f.finalFixDate || null, ...(status !== 'new' ? { status } : {}) });
      toast(t('dash.tickets.saved'));
      onClose();
    } catch {
      toast(t('dash.tickets.failed'));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={ticket.number}
      footer={
        <>
          <button className="btn btn--ghost btn--sm dark-ghost" onClick={onClose}>
            {t('dash.common.cancel')}
          </button>
          <button className="btn btn--sm" onClick={save} disabled={busy}>
            {t('dash.tickets.save')}
          </button>
        </>
      }
    >
      <div className="stack dash-form">
        <Field label={t('dash.tickets.status')} hint={ticket.status === 'new' ? t('dash.tickets.statusHint') : undefined}>
          {(id) => (
            <select id={id} value={f.status} onChange={set('status')}>
              {[...(ticket.status === 'new' ? ['new'] : []), ...STATUSES].map((s) => (
                <option key={s} value={s}>
                  {t(`dash.tickets.statuses.${s}`)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={t('dash.tickets.priority')}>
          {(id) => (
            <select id={id} value={f.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`dash.tickets.priorities.${p}`)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={t('dash.tickets.note')} hint={t('dash.tickets.noteHint')}>
          {(id) => <textarea id={id} rows={4} maxLength={3000} value={f.note} onChange={set('note')} />}
        </Field>
        <Field label={t('dash.tickets.finalFix')}>{(id) => <input id={id} type="date" value={f.finalFixDate} onChange={set('finalFixDate')} />}</Field>
        <Field label={t('dash.tickets.internal')}>
          {(id) => <textarea id={id} rows={2} maxLength={3000} value={f.internalNote} onChange={set('internalNote')} />}
        </Field>
        <Switch id="tk-notify" checked={f.notify} onChange={(v) => setF((x) => ({ ...x, notify: v }))} label={t('dash.tickets.notify')} />
      </div>
    </Modal>
  );
}

function Holidays() {
  const { t, locale } = useI18n();
  const toast = useToast();
  const { data: rows = [] } = useData(() => api.tickets.holidays.list(), []);
  const [f, setF] = useState({ date: '', name: '' });
  const add = async (e) => {
    e.preventDefault();
    try {
      await api.tickets.holidays.add(f);
      setF({ date: '', name: '' });
    } catch {
      toast(t('dash.tickets.holidayExists'));
    }
  };
  return (
    <section className="panel">
      <h2 className="panel__title">{t('dash.tickets.holidays')}</h2>
      <p className="muted small">{t('dash.tickets.holidaysHint')}</p>
      <form className="tk__holiday" onSubmit={add}>
        <Field label={t('dash.tickets.holidayDate')}>{(id) => <input id={id} type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />}</Field>
        <Field label={t('dash.tickets.holidayName')}>{(id) => <input id={id} maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
        <button className="btn btn--sm">{t('dash.tickets.holidayAdd')}</button>
      </form>
      {rows.length > 0 && (
        <ul className="tk__holidays">
          {rows.map((h) => (
            <li key={h.id}>
              <span className="num">{date(h.date, locale, { dateStyle: 'full' })}</span>
              <span className="muted">{h.name}</span>
              <button className="iconbtn danger" aria-label={t('dash.tickets.holidayRemove', { d: h.date })} onClick={() => api.tickets.holidays.remove(h.id)}>
                <Trash2 size={17} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Tickets() {
  const { t, locale } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const [params] = useSearchParams();
  const openId = params.get('open'); // from the notification e-mail
  const [state, setState] = useState('open');
  const [editing, setEditing] = useState(null);
  const { data: rows = [], loading } = useData(() => api.tickets.list({ state }), [state]);

  useEffect(() => {
    if (openId && rows.length) document.getElementById(`tk-${openId}`)?.scrollIntoView({ block: 'center' });
  }, [openId, rows]);

  return (
    <div className="stack">
      <div className="pagehead">
        <h1>{t('dash.tickets.title')}</h1>
        <div className="seg seg--sm" role="group" aria-label={t('dash.tickets.state')}>
          {STATES.map((s) => (
            <button key={s} className={state === s ? 'is-on' : ''} aria-pressed={state === s} onClick={() => setState(s)}>
              {t(`dash.tickets.states.${s}`)}
            </button>
          ))}
        </div>
      </div>

      {rows.length ? (
        <ul className="msgs">
          {rows.map((k) => {
            const late = k.clock.responseState === 'overdue' || k.clock.resolveState === 'overdue';
            return (
              <li key={k.id} id={`tk-${k.id}`} className={`msg panel tk ${late ? 'is-late' : ''} ${openId === String(k.id) ? 'is-flash' : ''}`}>
                <div className="msg__head">
                  <div>
                    <p className="msg__name">
                      <bdi className="num">{k.number}</bdi>
                      <span className="tk__priority">
                        <PriorityMark priority={k.priority} /> {t(`dash.tickets.priorities.${k.priority}`)}
                      </span>
                      <span className="pill pill--in_progress">{t(`dash.tickets.statuses.${k.status}`)}</span>
                      {k.clock.escalated && <span className="pill tk__escalated">{t('dash.tickets.escalated')}</span>}
                    </p>
                    <p className="muted small">
                      {[k.company, k.name, k.systemName].filter(Boolean).join(locale.startsWith('ar') ? '، ' : ', ')}
                      {k.requestedPriority !== k.priority && `. ${t('dash.tickets.asked', { p: t(`dash.tickets.priorities.${k.requestedPriority}`) })}`}
                    </p>
                  </div>
                  <p className="muted small num">{cairo(Date.parse(k.createdAt), locale, SHORT)}</p>
                </div>
                <h2 className="tk__subject" dir="auto">
                  {k.subject}
                </h2>
                <p className="msg__body" dir="auto">
                  {k.description}
                </p>
                <dl className="tk__clock">
                  <Deadline label={t('dash.tickets.response')} state={k.clock.responseState} due={k.clock.responseDue} done={k.clock.respondedAt} />
                  <Deadline label={t('dash.tickets.resolve')} state={k.clock.resolveState} due={k.clock.resolveDue} done={k.clock.fixedAt} />
                </dl>
                <div className="msg__tools">
                  <button className="btn btn--sm" onClick={() => setEditing(k)}>
                    {t('dash.tickets.manage')}
                  </button>
                  <a className="btn btn--sm btn--ghost dark-ghost" href={`mailto:${k.email}?subject=${encodeURIComponent(`${k.number}: ${k.subject}`)}`}>
                    <Mail size={16} /> {t('dash.messages.reply')}
                  </a>
                  {k.phone && (
                    <>
                      <a className="btn btn--sm btn--wa" href={waLink(waNumber(k.phone))} target="_blank" rel="noopener noreferrer">
                        <MessageCircle size={16} /> {t('dash.messages.whatsapp')}
                      </a>
                      <a className="btn btn--sm btn--ghost dark-ghost" href={telLink(k.phone)}>
                        <Phone size={16} /> {t('dash.messages.call')}
                      </a>
                    </>
                  )}
                  <button
                    className="iconbtn danger"
                    aria-label={`${t('dash.tickets.remove')} ${k.number}`}
                    onClick={async () => {
                      if (await confirm(t('dash.tickets.removeAsk', { n: k.number }), { okLabel: t('dash.tickets.remove') })) await api.tickets.remove(k.id).catch(() => toast(t('dash.tickets.failed')));
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        !loading && <Empty>{t(state === 'open' ? 'dash.tickets.empty' : 'dash.tickets.emptyDone')}</Empty>
      )}

      <Holidays />
      {editing && <Editor key={editing.id} ticket={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
