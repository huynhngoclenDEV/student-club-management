import type { KeyboardEvent, MouseEvent } from 'react';
import { assetUrl, cn } from '../../lib/utils';
import type { Club } from '../../lib/types';

export type ClubCardAccent = 'blue' | 'orange';

export interface ClubCardProps {
  club: Club;
  accent?: ClubCardAccent;
  expanded: boolean;
  onToggle: () => void;
}

const accentStyles = {
  blue: {
    ring: 'ring-blue-50',
    facebook: 'bg-blue-600 hover:bg-blue-700',
    hint: 'text-blue-600/80',
    faceEdge: 'border-blue-100/80',
  },
  orange: {
    ring: 'ring-orange-50',
    facebook: 'bg-orange-600 hover:bg-orange-700',
    hint: 'text-orange-600/80',
    faceEdge: 'border-orange-100/80',
  },
} as const;

export default function ClubCard({
  club,
  accent = 'blue',
  expanded,
  onToggle,
}: ClubCardProps) {
  const styles = accentStyles[accent];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle();
    }
  };

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
    if ((e.target as Element).closest('a[href]')) return;
    onToggle();
  };

  const faceClass = cn(
    'club-card-face absolute inset-0 flex flex-col items-center rounded-2xl border bg-white p-8 md:p-10 shadow-md',
    styles.faceEdge
  );

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      aria-label={`${club.name}. ${expanded ? 'Lật lại mặt trước' : 'Lật để đọc giới thiệu'}`}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className="club-card group mx-auto w-full min-w-[18rem] max-w-lg cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500"
    >
      <div
        className={cn(
          'club-card-inner relative h-[360px] w-full md:h-[400px]',
          expanded && 'is-flipped'
        )}
      >
        {/* Front */}
        <div
          aria-hidden={expanded}
          className={cn(faceClass, 'club-card-front text-center justify-between')}
        >
          <div className="flex w-full flex-col items-center">
            <div
              className={cn(
                'relative mb-6 h-28 w-28 shrink-0 overflow-hidden rounded-full ring-4 md:h-32 md:w-32',
                styles.ring
              )}
            >
              {club.image ? (
                <img
                  src={assetUrl(club.image)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gray-100 text-2xl font-bold text-gray-400">
                  {club.name.charAt(0)}
                </div>
              )}
            </div>

            {accent === 'orange' && club.faculty ? (
              <div className="mb-2 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-600">
                {club.faculty}
              </div>
            ) : null}

            <h3 className="line-clamp-2 min-h-[3.5rem] px-1 text-xl font-semibold text-gray-900 md:min-h-[4rem] md:text-2xl">
              {club.name}
            </h3>
          </div>

          <p
            className={cn(
              'mt-auto pt-4 text-xs font-medium tracking-[0.14em] uppercase',
              styles.hint
            )}
          >
            Chạm để đọc
          </p>
        </div>

        {/* Back */}
        <div
          aria-hidden={!expanded}
          inert={!expanded || undefined}
          className={cn(faceClass, 'club-card-back text-left')}
        >
          <div className="mb-4 w-full shrink-0 border-b border-gray-100 pb-3 text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-gray-400">
              Giới thiệu
            </p>
            <h3 className="mt-1 line-clamp-2 text-lg font-semibold text-gray-900">
              {club.name}
            </h3>
          </div>

          <div className="min-h-0 w-full flex-1 overflow-y-auto pr-1">
            <div
              className="prose prose-sm max-w-none text-base leading-relaxed text-gray-700"
              dangerouslySetInnerHTML={{ __html: club.description }}
            />
          </div>

          <div className="mt-4 flex w-full shrink-0 flex-col items-center gap-3">
            {club.facebookUrl ? (
              <a
                href={club.facebookUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                className={cn(
                  'inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold text-white shadow-md transition',
                  styles.facebook
                )}
              >
                Trang Facebook CLB
              </a>
            ) : null}
            <p
              className={cn(
                'text-xs font-medium tracking-[0.14em] uppercase',
                styles.hint
              )}
            >
              Chạm để lật lại
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
