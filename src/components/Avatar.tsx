import React from 'react';
import { Member } from '../types';

interface AvatarProps {
  member?: Member;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  ring?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-4 h-4 text-[8px]',
  sm: 'w-5 h-5 text-[9px]',
  md: 'w-7 h-7 text-[11px]',
  lg: 'w-9 h-9 text-xs',
};

export const Avatar: React.FC<AvatarProps> = ({
  member,
  size = 'md',
  ring = false,
  className = '',
}) => {
  if (!member) return null;

  return (
    <span
      title={member.name}
      style={{ backgroundColor: member.color }}
      className={`inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 select-none tracking-tight ${SIZE_MAP[size]} ${
        ring ? 'ring-2 ring-white dark:ring-[#0b0e14]' : ''
      } ${className}`}
    >
      {member.initials}
    </span>
  );
};
