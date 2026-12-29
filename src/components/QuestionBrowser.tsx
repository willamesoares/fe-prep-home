import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import TitleText from '@/components/TitleText';
import { DIFFICULTIES, REVIEW_STATUSES, tagLabel, type Difficulty, type ReviewStatus } from '@/lib/constants';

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

function primaryTopic(q: QuestionMeta): string {
  return q.slug.split('/')[0]!;
}

export default function QuestionBrowser({ questions, allTags }: Props) {
  const [active, setActive] = useState<Set<string>>(new Set());
  const [activeDiff, setActiveDiff] = useState<Set<Difficulty>>(new Set());
  const [activeReview, setActiveReview] = useState<ReviewStatus | null>(null);
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  const groups = useMemo(() => {
    const byTopic = new Map<string, QuestionMeta[]>();
    for (const it of filtered) {
      const topic = primaryTopic(it);
      byTopic.set(topic, [...(byTopic.get(topic) ?? []), it]);
    }
    return Array.from(byTopic).sort(([a], [b]) => allTags.indexOf(a) - allTags.indexOf(b));
  }, [filtered, allTags]);

  const filterCount = active.size + activeDiff.size + (activeReview ? 1 : 0);

  function clearFilters() {
    setActive(new Set());
    setActiveDiff(new Set());
    setActiveReview(null);
    setQuery('');
  }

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
    <div class="browser">
      <div class="browser-filters">
        <input
          class="search-input"
          type="search"
          placeholder="Search questions"
          value={query}
          onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
          aria-label="Search questions"
        />
        <button
          type="button"
          class="btn filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls="question-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          {filtersOpen ? 'Hide filters' : filterCount > 0 ? `Filters (${filterCount} on)` : 'Filters'}
        </button>
        <div id="question-filters" class={`filter-groups ${filtersOpen ? 'open' : ''}`}>
          <FilterGroup label="Review status">
            {REVIEW_STATUSES.map((s) => (
              <FilterOption
                key={s}
                label={s}
                count={questions.filter((q) => q.review === s).length}
                on={activeReview === s}
                onToggle={() => setActiveReview(activeReview === s ? null : s)}
              />
            ))}
          </FilterGroup>
          <FilterGroup label="Difficulty">
            {DIFFICULTIES.map((d) => (
              <FilterOption
                key={d}
                label={d}
                count={questions.filter((q) => q.difficulty === d).length}
                on={activeDiff.has(d)}
                onToggle={() => toggleDifficulty(d)}
              />
            ))}
          </FilterGroup>
          <FilterGroup label="Topic">
            {allTags.map((tag) => (
              <FilterOption
                key={tag}
                label={tagLabel(tag)}
                count={questions.filter((q) => q.tags.includes(tag)).length}
                on={active.has(tag)}
                onToggle={() => toggleTag(tag)}
              />
            ))}
          </FilterGroup>
        </div>
      </div>
      <div class="browser-results">
        <p class="result-count" role="status">
          {filtered.length === questions.length
            ? `All ${questions.length} questions`
            : `${filtered.length} of ${questions.length} questions`}
          {(filterCount > 0 || query) && (
            <button type="button" class="link-button" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </p>
        {filtered.length === 0 && (
          <p class="empty">
            Nothing matches. If you were asked this in an interview, <a href="/propose">propose it</a>.
          </p>
        )}
        {groups.map(([topic, items]) => (
          <section key={topic} class="topic">
            <h2>{tagLabel(topic)}</h2>
            <ul class="q-list">
              {items.map((it) => {
                const otherTags = it.tags.filter((t) => t !== topic);
                return (
                  <li key={it.slug} class="q-row">
                    <div>
                      <a href={`/q/${it.slug}/`}>
                        <TitleText title={it.title} />
                      </a>
                      <div class="q-row-meta">
                        <span class="difficulty">{it.difficulty}</span>
                        {otherTags.length > 0 && `, also ${otherTags.map(tagLabel).join(', ')}`}
                      </div>
                    </div>
                    <span class={`review-status ${it.review}`}>{it.review}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <div class="filter-group" role="group" aria-label={`Filter by ${label.toLowerCase()}`}>
      <div class="filter-group-label">{label}</div>
      <div class="filter-options">{children}</div>
    </div>
  );
}

function FilterOption({
  label,
  count,
  on,
  onToggle,
}: {
  label: string;
  count: number;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button type="button" class="filter-option" aria-pressed={on} onClick={onToggle}>
      <span class="filter-option-label">{label}</span> <span class="filter-option-count">{count}</span>
    </button>
  );
}
