import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DateLike } from '../components/DateLike';
import { DateImage, DateVideo } from '../components/DateMedia';
import { NotFoundState } from '../components/NotFoundState';
import { ErrorState } from '../components/ResourceState';
import { IS_PAGES } from '../deployment';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatApproach, formatDistance } from '../lib/format';
import { loadAsteroidFeedDate } from '../store/asteroidDatesThunks';
import { useAppDispatch, useAppSelector } from '../store/store';

export function FeedPage() {
  useDocumentTitle('Лента');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const route = useParams();
  const [params] = useSearchParams();
  const rawId = params.get('id') ?? route.id;
  const id = rawId === undefined ? undefined : Number(rawId);
  const invalidId = id !== undefined && (!Number.isSafeInteger(id) || id < 1 || !/^\d+$/.test(rawId ?? ''));
  const next = params.get('next') === 'true';
  const sessionPosition = id === undefined && !IS_PAGES ? Number(params.get('position') ?? 1) : undefined;
  const invalidPosition = sessionPosition !== undefined && (!Number.isInteger(sessionPosition) || sessionPosition < 1 || sessionPosition > 1000000);
  const { data: date, status, error, position, nextPosition } = useAppSelector(state => state.dates.feed);
  const auth = useAppSelector(state => state.auth.status);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    if (invalidId || invalidPosition) return;
    const request = dispatch(loadAsteroidFeedDate({ id, sessionPosition, ...(next ? { next } : {}) }));
    return () => request.abort();
  }, [dispatch, id, invalidId, invalidPosition, next, sessionPosition, auth, revision]);

  const moveToPosition = (value: number) => navigate(`/dates/feed?position=${value}`);
  if (invalidId || invalidPosition) return <NotFoundState />;
  if (status === 'succeeded' && !date) {
    return nextPosition && sessionPosition && sessionPosition % 100 !== 1 && nextPosition <= 1000000
      ? <main id="main-content"><p>Оставшиеся карточки подборки больше недоступны.</p>
        <button type="button" onClick={() => moveToPosition(nextPosition)}>Следующая подборка</button></main>
      : <NotFoundState />;
  }
  return <main className="feed-page" id="main-content" tabIndex={-1} data-date-id={date?.id}>
    {status === 'failed' && error && <ErrorState message={error} onRetry={() => refresh(previous => previous + 1)} />}
    {status === 'succeeded' && date && <>
      <div className="feed-media">{IS_PAGES ? <DateImage src={date.imageUrl} alt="" loading="eager" />
        : <DateVideo src={date.videoUrl} poster={date.imageUrl} designation={date.designation} ambient />}</div>
      <div className="feed-shade" />
      <div className="feed-layout">
        <section className="feed-content">
          {position !== undefined && <p>Карточка №{position}</p>}
          <p className="feed-designation">{date.designation}</p>
          <h1>МИНИМАЛЬНОЕ РАССТОЯНИЕ ДО ЗЕМЛИ</h1>
          {date.shortDescription && <details className="feed-description" key={date.id}><summary><span>{date.shortDescription}</span></summary></details>}
        </section>
        <aside className="feed-side" aria-label="Дата и расстояние сближения">
          <div className="feed-params"><span>Дата</span><strong>{formatApproach(date.approachDay, date.approachMonth)}</strong><span>Расстояние</span><strong>{formatDistance(date.minimumDistanceAu)}</strong></div>
          <DateLike date={date} inFeed />
          <button type="button" className="next-icon-button" aria-label="Следующая дата" disabled={nextPosition !== undefined && nextPosition > 1000000} onClick={() => {
            if (nextPosition) moveToPosition(nextPosition);
            else if (id === date.id && next) refresh(previous => previous + 1);
            else navigate(`/dates/feed?id=${date.id}&next=true`);
          }}><span aria-hidden="true">→</span></button>
        </aside>
      </div>
    </>}
  </main>;
}
