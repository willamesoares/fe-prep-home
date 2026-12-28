import { useMemo, useState } from 'preact/hooks';
import { DIFFICULTIES, REVIEW_STATUSES, type Difficulty, type ReviewStatus } from '@/lib/constants';

export interface QuestionMeta {
  slug: string;
  title: string;
  tags: string[];
  difficulty: Difficulty;
  review: ReviewStatus;
}

interface Props {
  questions: QuestionMeta[];
  allTags: string[];
}

export default function QuestionBrowser({ questions, allTags }: Props) {
  const [active, setActive] = useState<Set<string>>(new Set());
  const [activeDiff, setActiveDiff] = useState<Set<Difficulty>>(new Set());
  const [activeReview, setActiveReview] = useState<ReviewStatus | null>(null);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return questions.filter((it) => {
      if (active.size > 0 && !it.tags.some((t) => active.has(t))) return false;
      if (activeDiff.size > 0 && !activeDiff.has(it.difficulty)) return false;
      if (activeReview && it.review !== activeReview) return false;
      if (q && !it.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [questions, active, activeDiff, activeReview, query]);

  function toggleTag(tag: string) {
    const next = new Set(active);
    if (next.has(tag)) next.delete(tag);
    else next.add(tag);
    setActive(next);
  }

  function toggleDifficulty(d: Difficulty) {
    const next = new Set(activeDiff);
    if (next.has(d)) next.delete(d);
    else next.add(d);
    setActiveDiff(next);
  }

  return (
    <div>
      <input
        class="search-input"
        type="search"
        placeholder="Search questions…"
        value={query}
        onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
        aria-label="Search questions"
      />
      <div class="filters" role="group" aria-label="Filter by review status">
        <span class="filters-label">Status:</span>
        {REVIEW_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            class={`tag-chip ${activeReview === s ? 'active' : ''}`}
            data-clickable
            onClick={() => setActiveReview(activeReview === s ? null : s)}
            aria-pressed={activeReview === s}
          >
            {s}
          </button>
        ))}
      </div>
      <div class="filters" role="group" aria-label="Filter by tag">
        <span class="filters-label">Tags:</span>
        {allTags.map((tag) => (
          <button
            key={tag}
            type="button"
            class={`tag-chip ${active.has(tag) ? 'active' : ''}`}
            data-clickable
            onClick={() => toggleTag(tag)}
            aria-pressed={active.has(tag)}
          >
            {tag}
          </button>
        ))}
        {active.size > 0 && (
          <button type="button" class="tag-chip" data-clickable onClick={() => setActive(new Set())}>
            clear
          </button>
        )}
      </div>
      <div class="filters" role="group" aria-label="Filter by difficulty">
        <span class="filters-label">Difficulty:</span>
        {DIFFICULTIES.map((d) => (
          <button
            key={d}
            type="button"
            class={`tag-chip ${activeDiff.has(d) ? 'active' : ''}`}
            data-clickable
            onClick={() => toggleDifficulty(d)}
            aria-pressed={activeDiff.has(d)}
          >
            <span class={`difficulty ${d}`} aria-hidden="true">●</span> {d}
          </button>
        ))}
        {activeDiff.size > 0 && (
          <button type="button" class="tag-chip" data-clickable onClick={() => setActiveDiff(new Set())}>
            clear
          </button>
        )}
      </div>
      {filtered.length === 0 ? (
        <div class="empty">No questions match these filters.</div>
      ) : (
        <div>
          {filtered.map((it) => (
            <a key={it.slug} class="q-card" href={`/q/${it.slug}/`}>
              <div class="q-card-header">
                <div class="q-card-title">{it.title}</div>
                <span class={`review-status ${it.review}`}>{it.review}</span>
              </div>
              <div class="q-card-meta">
                <span class={`difficulty ${it.difficulty}`}>{it.difficulty}</span>
                {it.tags.map((t) => (
                  <span key={t} class="tag-chip">
                    {t}
                  </span>
                ))}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
