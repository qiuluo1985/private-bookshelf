import { Button } from '@headlessui/react';
import { BookOpen, Headphones, Pause, Play } from 'lucide-react';
import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { ApiError, type Book, type PrivateBookshelfApi, type Session } from '@/services/privateBookshelf';
import { expandNowPlaying, type NowPlaying } from '@/services/privateBookshelf/playbackNavigation';
import { ShelfBookCover, type ShelfCoverLoader } from './ShelfBookCover';
import s from './Shelf.module.css';

type Props = {
  book: Book;
  api: PrivateBookshelfApi;
  loadCover?: ShelfCoverLoader;
  nowPlaying: NowPlaying | null;
  isCurrent: () => Session | null;
  readerHref: string;
  onOpen: () => void;
  onSessionExpired: () => void;
  onUnavailable: (id: string) => void;
};

type Resume = Awaited<ReturnType<PrivateBookshelfApi['resumeBook']>>;

export function ShelfFeatured({ book, api, loadCover, nowPlaying, readerHref, isCurrent, onOpen, onSessionExpired, onUnavailable }: Props) {
  const request = useMemo(() => ({ api, id: book.id, isCurrent }), [api, book.id, isCurrent]);
  const [result, setResult] = useState<{ request: typeof request; summary: Resume | null }>();
  const reportAccess = useEffectEvent((status: number, id: string) => {
    if (status === 401) onSessionExpired();
    else onUnavailable(id);
  });
  useEffect(() => {
    if (!request.isCurrent()) return;
    const controller = new AbortController();
    const { signal } = controller;
    void request.api.resumeBook(request.id, signal).then((summary) => {
      if (!signal.aborted && request.isCurrent()) setResult({ request, summary });
    }).catch((error: unknown) => {
      if (signal.aborted || !request.isCurrent() || !(error instanceof ApiError) ||
          ![401, 403, 404].includes(error.status)) return;
      setResult({ request, summary: null });
      reportAccess(error.status, request.id);
    });
    return () => controller.abort();
  }, [request]);

  const summary = result?.request === request ? result.summary : undefined;
  if (summary === null) return null;
  const chapter = summary?.chapter == null ? '' : summary.title || `第 ${summary.chapter} 章`;
  const tag = nowPlaying ? (nowPlaying.playing ? '正在听' : '上次听到') : chapter ? '继续阅读' : '最近阅读';
  // Dual progress (无为 2026-12-22): reading position from the resume
  // summary, listening position from the live player. The list-progress
  // backend summary (persisted listening position) has not landed yet, so
  // without a live player the listening row says so instead of inventing a
  // position.
  const readFraction = summary && summary.chapter != null && summary.chapter_count > 0
    ? Math.min(1, summary.chapter / summary.chapter_count) : null;
  const listenFraction = nowPlaying?.chapterOrdinal != null && summary && summary.chapter_count > 0
    ? Math.min(1, nowPlaying.chapterOrdinal / summary.chapter_count) : null;
  return <section className={s['featured']} aria-labelledby='continue-heading'>
    <a className='book-link' href={readerHref} aria-label={book.title} aria-describedby='recent-position' onClick={onOpen}>
      <ShelfBookCover bookId={book.id} title={book.title} loadCover={book.has_cover ? loadCover : undefined} />
      <span className={s['label']}>
        <span className={s['featuredTag']} id='continue-heading'>{tag}</span>
        <strong>{book.title}</strong>
        <span className={s['featuredChapter']} id='recent-position'>
          {nowPlaying?.chapter || chapter || book.author}
        </span>
        <span className={s['progressRow']}>
          <BookOpen size={14} aria-hidden='true' />
          <span className={s['progressTrack']} role='img'
            aria-label={chapter ? `阅读到 ${chapter}` : '尚未开始阅读'}>
            {readFraction != null && <span className={s['progressFill']} style={{ width: `${readFraction * 100}%` }} />}
          </span>
          <span>{chapter ? `读到 ${chapter}` : '未开始读'}</span>
        </span>
        <span className={s['progressRow']}>
          <Headphones size={14} aria-hidden='true' />
          <span className={s['progressTrack']} role='img'
            aria-label={nowPlaying ? `收听到 ${nowPlaying.chapter}` : '收听位置待后端列表进度接口'}>
            {listenFraction != null && <span className={s['progressFill']} style={{ width: `${listenFraction * 100}%` }} />}
          </span>
          <span>{nowPlaying ? `听到 ${nowPlaying.chapter}` : '收听位置待同步'}</span>
        </span>
      </span>
    </a>
    {nowPlaying
      ? <Button className={s['featuredPlay']} data-playing={nowPlaying.playing || undefined}
          aria-label='打开播放器' onClick={expandNowPlaying}>
          {nowPlaying.playing ? <Pause size={22} /> : <Play size={22} />}
        </Button>
      : <a className={s['featuredPlay']} href={readerHref} aria-label={`继续阅读《${book.title}》`} onClick={onOpen}>
          <Play size={24} />
        </a>}
  </section>;
}
