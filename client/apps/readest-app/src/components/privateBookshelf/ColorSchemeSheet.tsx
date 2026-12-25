import { Button } from '@headlessui/react';
import { Check, X } from 'lucide-react';
import { useEffect } from 'react';
import { useThemeStore } from '@/store/themeStore';
import { activeScheme, COLOR_SCHEMES, type ColorScheme } from './colorSchemes';
import s from './Shelf.module.css';

/**
 * Unified 配色 bottom sheet (prototype): sits above the Dock, three-column
 * grid of serif preview cards, selecting applies immediately to the whole
 * app and the sheet stays open for comparison. Settings and in-book entry
 * points open this same sheet over the same themeStore state.
 */
export function ColorSchemeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { themeColor, themeMode, isDarkMode, setThemeColor, setThemeMode } = useThemeStore();
  const current = activeScheme(themeColor, themeMode, isDarkMode);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const pick = (scheme: ColorScheme) => {
    setThemeColor(scheme.themeColor);
    setThemeMode(scheme.mode);
  };

  return (
    <div className={s['sheetWrap']} data-testid='color-scheme-sheet'>
      <Button className={s['sheetMask']} aria-label='关闭配色' onClick={onClose} />
      <section className={s['sheet']} role='dialog' aria-modal='true' aria-labelledby='color-scheme-heading'>
        <div className={s['sheetHandle']} aria-hidden='true' />
        <div className={s['sheetHead']}>
          <div>
            <h2 id='color-scheme-heading'>配色</h2>
            <p>当前「{current?.label ?? '自定义'}」· 点选即时预览</p>
          </div>
          <Button className={s['sheetClose']} aria-label='关闭' onClick={onClose}><X size={20} /></Button>
        </div>
        <div className={s['schemeGrid']} role='listbox' aria-label='配色方案'>
          {COLOR_SCHEMES.map((scheme) => {
            const t = scheme.tokens;
            const selected = current?.id === scheme.id;
            return (
              <Button
                key={scheme.id}
                role='option'
                aria-selected={selected}
                data-scheme={scheme.id}
                className={`${s['schemeCard']} ${selected ? s['schemeCardOn'] : ''}`}
                style={{ borderColor: selected ? t.accent : undefined }}
                onClick={() => pick(scheme)}
              >
                <span className={s['schemePreview']} style={{ background: t.readerBg, color: t.ink }} aria-hidden='true'>
                  <strong>退潮之后</strong>
                  <span>台风过后的第三天清晨，<mark style={{ background: t.hl, color: 'inherit' }}>海面</mark>平得像一张纸。</span>
                </span>
                <span className={s['schemeName']} style={{ background: t.surface, color: t.ink }}>
                  {scheme.label}
                  <span className={s['schemeDot']} style={{ background: t.accent }} aria-hidden='true' />
                </span>
                {selected && (
                  <span className={s['schemeCheck']} style={{ background: t.accent, color: t.onAccent }} aria-label='当前配色'>
                    <Check size={14} />
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/** Current scheme label + colour dot, for entry rows in Settings / detail. */
export function useCurrentScheme() {
  const { themeColor, themeMode, isDarkMode } = useThemeStore();
  const scheme = activeScheme(themeColor, themeMode, isDarkMode);
  return {
    scheme,
    label: scheme?.label ?? '自定义',
    dot: scheme?.tokens.accent,
  };
}
