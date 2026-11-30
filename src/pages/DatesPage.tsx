import { useEffect, useRef, useState } from 'react';
import { Button } from 'react-bootstrap';
import { DateCard } from '../components/DateCard';
import { DatesFilter } from '../components/DatesFilter';
import { ErrorState } from '../components/ResourceState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { DEFAULT_FILTERS } from '../lib/filters';
import { maxMonthChanged } from '../store/asteroidDatesSlice';
import { loadPublishedAsteroidDates } from '../store/asteroidDatesThunks';
import { useAppDispatch, useAppSelector } from '../store/store';

export function DatesPage() {
  useDocumentTitle('Выбор даты');
  const dispatch = useAppDispatch();
  const { filters, list } = useAppSelector(state => state.dates);
  const { observer, status } = useAppSelector(state => state.auth);
  const catalog = useRef<HTMLElement>(null);
  const [page, setPage] = useState(1);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    catalog.current?.scrollTo({ top: 0 });
    const request = dispatch(loadPublishedAsteroidDates(page));
    return () => request.abort();
  }, [dispatch, filters.maxMonth, page, status, revision]);

  return <main ref={catalog} className="dates-page" id="main-content" tabIndex={-1}>
    <header className="dates-header"><h1>ВЫБОР ДАТЫ</h1>
      {observer && <span className="observer-name">{observer.fullName}</span>}
    </header>
    <DatesFilter filters={filters} onApply={values => {
      setPage(1);
      if (values.maxMonth === filters.maxMonth) refresh(previous => previous + 1);
      else dispatch(maxMonthChanged(values.maxMonth));
    }} />
    {list.status === 'succeeded' && (list.data.length > 0 || page > 1) &&
      <nav className="dates-pagination" aria-label="Страницы каталога">
        <Button type="button" variant="outline-primary" aria-label="Предыдущая страница"
          disabled={page === 1} onClick={() => setPage(page - 1)}>←</Button>
        {page > 2 && <>
          <Button type="button" variant="outline-primary" aria-label="Страница 1" onClick={() => setPage(1)}>1</Button>
          {page > 3 && <span aria-hidden="true">…</span>}
        </>}
        {page > 1 && <Button type="button" variant="outline-primary" aria-label={`Страница ${page - 1}`}
          onClick={() => setPage(page - 1)}>{page - 1}</Button>}
        <span className="btn btn-primary dates-pagination-current" aria-current="page" aria-live="polite">
          <span className="visually-hidden">Страница </span>{page}
        </span>
        {list.hasMore && <Button type="button" variant="outline-primary" aria-label={`Страница ${page + 1}`}
          onClick={() => setPage(page + 1)}>{page + 1}</Button>}
        <Button type="button" variant="outline-primary" aria-label="Следующая страница"
          disabled={!list.hasMore} onClick={() => setPage(page + 1)}>→</Button>
      </nav>}
    {list.status === 'failed' && list.error && <ErrorState message={list.error} onRetry={() => refresh(previous => previous + 1)} />}
    {list.status === 'succeeded' && <>
      {list.data.length === 0 ? <div className="empty-list"><p>{page === 1 ? `До месяца ${filters.maxMonth} ничего не найдено.` : `На странице ${page} нет карточек.`}</p>
        {filters.maxMonth !== DEFAULT_FILTERS.maxMonth && <Button className="filter-button" onClick={() => { setPage(1); dispatch(maxMonthChanged(DEFAULT_FILTERS.maxMonth)); }}>Сбросить фильтр</Button>}
      </div> : <section className="dates-grid" aria-label="Список дат">{list.data.map(date => <DateCard key={date.id} date={date} />)}</section>}
    </>}

  </main>;
}
