import { Briefcase, Clapperboard, Code2, Languages, Megaphone, Music, Palette, PenLine } from 'lucide-react';

export const CATEGORIES = ['Programming', 'Design', 'Video', 'Marketing', 'Writing', 'Languages', 'Music', 'Business'];
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export const CATEGORY_ICONS = {
  Programming: Code2,
  Design: Palette,
  Video: Clapperboard,
  Marketing: Megaphone,
  Writing: PenLine,
  Languages: Languages,
  Music: Music,
  Business: Briefcase,
};

export const CATEGORY_STYLES = {
  Programming: 'bg-indigo-50 text-indigo-700',
  Design: 'bg-pink-50 text-pink-700',
  Video: 'bg-rose-50 text-rose-700',
  Marketing: 'bg-amber-50 text-amber-700',
  Writing: 'bg-emerald-50 text-emerald-700',
  Languages: 'bg-sky-50 text-sky-700',
  Music: 'bg-fuchsia-50 text-fuchsia-700',
  Business: 'bg-slate-100 text-slate-700',
};

export const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  accepted: 'bg-primary-soft text-primary ring-1 ring-primary/20',
  rejected: 'bg-red-50 text-red-600 ring-1 ring-red-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
};
