import { useEffect, useState, type ChangeEvent } from 'react';
import { backupFileName, parseBackup } from '../app/backup';
import { DIFFICULTY_PREFS, type DifficultyPref } from '../app/difficulty';
import { href } from '../app/router';
import type { SessionService } from '../app/sessionService';
import { TRACKS, type Track } from '../app/track';
import type { Lang } from '../core/types';
import { useLang } from '../i18n/LangProvider';
import type { UiKey } from '../i18n/strings';
import type { Snapshot } from '../storage/repo';
import { Button } from '../ui/components';
import { downloadJson } from '../ui/download';
import { THEME_PREFS } from '../ui/theme';
import { useTheme } from '../ui/ThemeProvider';

const LANGS: Lang[] = ['vi', 'en'];

export function SettingsScreen({ service, persistent }: { service: SessionService; persistent: boolean }) {
  const { lang, setLang, t } = useLang();
  const { pref, setPref } = useTheme();
  const [pending, setPending] = useState<Snapshot>();
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [busy, setBusy] = useState(false);
  // the safety copy is its own click, so the browser treats it as a user download and it finishes before any reload
  const [savedCurrent, setSavedCurrent] = useState(false);
  const [difficulty, setDifficulty] = useState<DifficultyPref>();
  const [difficultyFailed, setDifficultyFailed] = useState(false);
  const [track, setTrack] = useState<Track>();
  const [trackFailed, setTrackFailed] = useState(false);

  useEffect(() => {
    let live = true;
    service.getDifficulty().then(
      (d) => {
        if (live) setDifficulty(d);
      },
      () => {
        if (live) setDifficulty('auto');
      },
    );
    return () => {
      live = false;
    };
  }, [service]);

  useEffect(() => {
    let live = true;
    service.getTrack().then(
      (v) => {
        if (live) setTrack(v);
      },
      () => {
        if (live) setTrack('all');
      },
    );
    return () => {
      live = false;
    };
  }, [service]);

  function chooseTrack(next: Track) {
    const before = track;
    setTrack(next);
    setTrackFailed(false);
    service.setTrack(next).catch(() => {
      setTrack(before);
      setTrackFailed(true);
    });
  }

  function chooseDifficulty(next: DifficultyPref) {
    const before = difficulty;
    setDifficulty(next);
    setDifficultyFailed(false);
    service.setDifficulty(next).catch(() => {
      setDifficulty(before);
      setDifficultyFailed(true);
    });
  }

  async function downloadBackup() {
    const backup = await service.exportBackup(Date.now());
    downloadJson(backupFileName(backup.exportedAt), backup);
  }

  async function exportNow() {
    setMessage(undefined);
    try {
      await downloadBackup();
      setMessage({ ok: true, text: t('exported') });
    } catch {
      setMessage({ ok: false, text: t('saveFailed') });
    }
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setMessage(undefined);
    try {
      setPending(parseBackup(await file.text()));
      setSavedCurrent(false);
    } catch (e) {
      setPending(undefined);
      setMessage({ ok: false, text: t('importFailed', { reason: e instanceof Error ? e.message : String(e) }) });
    }
  }

  async function saveCurrent() {
    setMessage(undefined);
    try {
      await downloadBackup();
      setSavedCurrent(true);
    } catch {
      setMessage({ ok: false, text: t('saveFailed') });
    }
  }

  async function confirmImport() {
    if (!pending || !savedCurrent) return;
    setBusy(true);
    try {
      await service.importBackup(pending);
      // restart so language, theme and every screen read the restored data
      window.location.hash = href({ name: 'today' });
      window.location.reload();
    } catch {
      setMessage({ ok: false, text: t('saveFailed') });
      setBusy(false);
    }
  }

  return (
    <main className="page narrow stack" style={{ gap: 'var(--space-5)' }}>
      <h1 className="display">{t('settingsTitle')}</h1>

      <section className="stack">
        <h2 className="title">{t('themeTitle')}</h2>
        <div role="radiogroup" aria-label={t('themeTitle')} className="row" style={{ gap: 'var(--space-2)' }}>
          {THEME_PREFS.map((p) => (
            <button key={p} type="button" role="radio" aria-checked={pref === p} className="pill" onClick={() => setPref(p)}>
              {t(`theme_${p}` as UiKey)}
            </button>
          ))}
        </div>
      </section>

      <section className="stack">
        <h2 className="title">{t('languageTitle')}</h2>
        <div role="radiogroup" aria-label={t('languageTitle')} className="row" style={{ gap: 'var(--space-2)' }}>
          {LANGS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={lang === l} className="pill" onClick={() => setLang(l)}>
              {t(`lang_${l}` as UiKey)}
            </button>
          ))}
        </div>
      </section>

      <section className="stack">
        <h2 className="title">{t('trackTitle')}</h2>
        <p className="lead">{t('trackHelp')}</p>
        <div role="radiogroup" aria-label={t('trackTitle')} className="row" style={{ gap: 'var(--space-2)' }}>
          {TRACKS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={track === p}
              className="pill"
              disabled={track === undefined}
              onClick={() => chooseTrack(p)}
            >
              {t(`track_${p}` as UiKey)}
            </button>
          ))}
        </div>
        {trackFailed ? <p role="alert" className="muted down">{t('saveFailed')}</p> : null}
      </section>

      <section className="stack">
        <h2 className="title">{t('difficultyTitle')}</h2>
        <p className="lead">{t('difficultyHelp')}</p>
        <div role="radiogroup" aria-label={t('difficultyTitle')} className="row" style={{ gap: 'var(--space-2)' }}>
          {DIFFICULTY_PREFS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={difficulty === p}
              className="pill"
              disabled={difficulty === undefined}
              onClick={() => chooseDifficulty(p)}
            >
              {t(`difficulty_${p}` as UiKey)}
            </button>
          ))}
        </div>
        {difficulty !== undefined ? <p className="muted">{t(`difficultyHint_${difficulty}` as UiKey)}</p> : null}
        {difficultyFailed ? <p role="alert" className="muted down">{t('saveFailed')}</p> : null}
      </section>

      <section className="stack">
        <h2 className="title">{t('backupTitle')}</h2>
        <p className="lead">{t('backupHelp')}</p>
        <div className="row">
          <Button onClick={() => void exportNow()}>{t('exportButton')}</Button>
        </div>
        <label className="stack" style={{ gap: 'var(--space-2)' }} htmlFor="backup-file">
          <span className="muted">{t('importLabel')}</span>
          <input
            id="backup-file"
            type="file"
            accept="application/json,.json"
            className="file-input"
            disabled={!persistent}
            onChange={(e) => void onFile(e)}
          />
        </label>
        {!persistent ? <p className="muted">{t('importNeedsStorage')}</p> : null}
        {pending ? (
          <div className="panel stack" style={{ gap: 'var(--space-3)' }}>
            <p style={{ margin: 0 }}>{t('importConfirm', { s: pending.sessions.length, a: pending.attempts.length })}</p>
            <div className="row">
              <Button disabled={busy || savedCurrent} onClick={() => void saveCurrent()}>
                {savedCurrent ? t('currentSaved') : t('saveCurrentFirst')}
              </Button>
              <Button variant="primary" disabled={busy || !savedCurrent} onClick={() => void confirmImport()}>{t('importRun')}</Button>
              <Button disabled={busy} onClick={() => setPending(undefined)}>{t('cancel')}</Button>
            </div>
          </div>
        ) : null}
        {message ? (
          <p role={message.ok ? 'status' : 'alert'} className={message.ok ? 'muted up' : 'muted down'}>{message.text}</p>
        ) : null}
      </section>
    </main>
  );
}
