'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { API_URL } from '@/lib/api';
import styles from './widgets.module.css';

interface InsightTabsProps {
  summary: string | null;
  bullCase: string | null;
  bearCase: string | null;
  whatToWatch: string | null;
  ticker: string;
}

const TABS = [
  { key: 'summary', label: 'Summary'       },
  { key: 'bull',    label: 'Bull case'     },
  { key: 'bear',    label: 'Bear case'     },
  { key: 'watch',   label: 'What to watch' },
] as const;

type TabKey = typeof TABS[number]['key'];

function TypewriterText({ text, animate, onDone }: { text: string; animate: boolean; onDone?: () => void }) {
  const [displayed, setDisplayed] = useState(animate ? '' : text);
  // Keep the latest onDone without restarting the animation when the parent
  // passes a new inline callback on each render.
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!animate) {
      setDisplayed(text);
      return;
    }
    setDisplayed('');
    let i = 0;
    const timer = setInterval(() => {
      i += 3;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        setDisplayed(text);
        clearInterval(timer);
        onDoneRef.current?.();
      }
    }, 18);
    return () => clearInterval(timer);
  }, [text, animate]);

  const done = !animate || displayed.length >= text.length;
  return (
    <>
      {displayed}
      {!done && (
        <span style={{ display: 'inline-block', width: 2, height: '1em', background: 'var(--blue)', marginLeft: 2, verticalAlign: 'text-bottom', animation: 'pip 0.8s ease-in-out infinite' }} />
      )}
    </>
  );
}

function parseBold(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

export default function InsightTabs({
  summary,
  bullCase,
  bearCase,
  whatToWatch,
  ticker,
}: InsightTabsProps) {
  const [active, setActive] = useState<TabKey>('summary');
  const [deepContent, setDeepContent] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [animated, setAnimated] = useState<Record<string, boolean>>({});

  const content: Record<TabKey, string | null> = {
    summary,
    bull: bullCase,
    bear: bearCase,
    watch: whatToWatch,
  };

  async function handleDeepAnalysis(key: TabKey) {
    if (deepContent[key] || loading[key]) return;
    setLoading(prev => ({ ...prev, [key]: true }));
    try {
      // The backend rebuilds the signal payload server-side from the ticker.
      const res = await fetch(`${API_URL}/api/deep-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker, tab: key }),
      });
      const data = await res.json();
      setDeepContent(prev => ({ ...prev, [key]: data.content }));
    } catch {
      setDeepContent(prev => ({ ...prev, [key]: 'Deep analysis temporarily unavailable.' }));
    } finally {
      setLoading(prev => ({ ...prev, [key]: false }));
    }
  }

  return (
    <>
      <div className={styles.insightTabs}>
        {TABS.map(tab => (
          <button
            key={tab.key}
            className={`${styles.insightTab} ${active === tab.key ? styles.insightTabActive : ''}`}
            onClick={() => setActive(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={styles.insightBody}>
        <AnimatePresence mode="wait">
          <motion.p
            key={active}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={styles.insightText}
          >
            {content[active] ? parseBold(content[active]!) : '—'}
          </motion.p>
        </AnimatePresence>

        {/* Divider */}
        <div style={{ height: 1, background: 'var(--line)', margin: '28px 0 20px' }} />

        {/* Deep content if loaded */}
        {deepContent[active] && (
          <div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--tx3)', marginBottom: 12 }}>
              AI Deep Analysis
            </div>
            <p style={{ fontSize: 15, fontWeight: 300, color: 'var(--tx2)', lineHeight: 1.75 }}>
              <TypewriterText
                text={deepContent[active]}
                animate={!animated[active]}
                onDone={() => setAnimated(prev => ({ ...prev, [active]: true }))}
              />
            </p>
          </div>
        )}

        {/* Go deeper button or loading state */}
        {!deepContent[active] && (
          loading[active] ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--tx3)' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--blue)', boxShadow: '0 0 6px var(--blue)', animation: 'pip 2.5s ease-in-out infinite' }} />
              Generating deep analysis...
            </div>
          ) : (
            <button
              onClick={() => handleDeepAnalysis(active)}
              style={{
                background: 'none', border: '1px solid var(--blue-br)', borderRadius: 6,
                color: 'var(--blue)', fontFamily: 'var(--mono)', fontSize: 13,
                padding: '6px 14px', cursor: 'pointer', letterSpacing: '0.3px',
                transition: 'all .15s',
              }}
            >
              Go deeper →
            </button>
          )
        )}
      </div>
    </>
  );
}
