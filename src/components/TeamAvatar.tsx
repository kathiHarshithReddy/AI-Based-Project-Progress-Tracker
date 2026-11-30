import { useState } from 'react';
import { TeamMember } from '../types/project';

interface TeamAvatarProps {
  member: TeamMember;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
};

export function TeamAvatar({ member, size = 'md' }: TeamAvatarProps) {
  const [imgError, setImgError] = useState(false);

  if (imgError || !member.avatarUrl) {
    return (
      <span
        aria-hidden="true"
        className={`${SIZE_CLASSES[size]} inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/70 font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 select-none`}
      >
        {member.initials}
      </span>
    );
  }

  return (
    <img
      src={member.avatarUrl}
      alt={member.name}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${SIZE_CLASSES[size]} shrink-0 rounded-full object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800`}
    />
  );
}
