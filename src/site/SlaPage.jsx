import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { useData } from '../lib/useData.js';
import { api } from '../data/api.js';
import { SLA } from '../content/sla.js';
import { SLA_SLUG, pathFor } from '../seo/config.js';
import Seo from '../seo/Seo.jsx';
import { useFontsReady } from '../lib/useFontsReady.js';
import Loader from '../components/Loader.jsx';
import Nav from './Nav.jsx';
import Faq from './Faq.jsx';
import Footer from './Footer.jsx';
import { deadlines } from '../lib/sla.js';
import Stage from './sla/Stage.jsx';
import Planner, { useNow } from './sla/Planner.jsx';
import TicketDesk from './sla/TicketDesk.jsx';
import Agreement from './sla/Agreement.jsx';
import './site.css';
import './service.css';
import './sla/sla.css';

export default function SlaPage({ lang }) {
  const { t, setLang, isRTL } = useI18n();
  const { hash } = useLocation();
  const [params] = useSearchParams();
  const p = SLA[lang];
  const number = params.get('ticket') || ''; // from the link in a ticket e-mail
  const [priority, setPriority] = useState('urgent');
  const [mode, setMode] = useState(number ? 'track' : 'new');
  const { data } = useData(() => api.tickets.calendar(), []);
  const now = useNow();
  const fontsReady = useFontsReady();
  const [introDone, setIntroDone] = useState(false);
  const onLoaderDone = useCallback(() => setIntroDone(true), []);
  const holidays = data?.holidays || [];
  const Crumb = isRTL ? ChevronLeft : ChevronRight;

  useEffect(() => {
    setLang(lang);
  }, [lang, setLang]);

  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash, lang]);

  return (
    <div className={`sla ${introDone ? 'is-in' : ''}`}>
      <Seo lang={lang} slug={SLA_SLUG} />
      <Loader ready={fontsReady} onDone={onLoaderDone} />
      <Nav />
      <main id="main">
        <section className="sla__hero" aria-labelledby="sla-title">
          <div className="hero__pattern" aria-hidden="true" />
          <div className="container">
            <div className="sla__head">
              <div className="sla__copy">
                <nav className="crumbs" aria-label="Breadcrumb">
                  <ol>
                    <li>
                      <Link to={pathFor(lang)}>Codixa</Link>
                      <Crumb size={14} aria-hidden="true" />
                    </li>
                    <li aria-current="page">{p.crumb}</li>
                  </ol>
                </nav>
                <h1 id="sla-title">{p.h1}</h1>
                <p className="sla__lead">{p.lead}</p>
                <div className="sla__actions">
                  <a className="btn" href="#ticket" onClick={() => setMode('new')}>
                    {t('support.register')}
                  </a>
                  <a className="btn btn--ghost" href="#ticket" onClick={() => setMode('track')}>
                    {t('support.track')}
                  </a>
                </div>
              </div>
              <Stage priority={priority} onPriority={setPriority} />
            </div>
            <Planner priority={priority} onPriority={setPriority} holidays={holidays} now={now} />
          </div>
        </section>
        <TicketDesk mode={mode} onMode={setMode} number={number} priority={priority} onPriority={setPriority} due={deadlines(now, priority, holidays)} />
        <Agreement />
        <Faq title={p.faqTitle} items={p.faq} />
      </main>
      <Footer />
    </div>
  );
}
