import type { ListColor } from '../../types/todo';

export const LIST_COLORS: Record<ListColor, { label: string; dot: string; soft: string }> = {
  blue: { label: 'Blue', dot: '#0067c0', soft: 'rgba(0, 103, 192, 0.14)' },
  purple: { label: 'Purple', dot: '#7c3aed', soft: 'rgba(124, 58, 237, 0.14)' },
  emerald: { label: 'Green', dot: '#059669', soft: 'rgba(5, 150, 105, 0.14)' },
  amber: { label: 'Amber', dot: '#d97706', soft: 'rgba(217, 119, 6, 0.14)' },
  rose: { label: 'Rose', dot: '#e11d48', soft: 'rgba(225, 29, 72, 0.14)' },
  slate: { label: 'Slate', dot: '#64748b', soft: 'rgba(100, 116, 139, 0.14)' },
};

export const LIST_COLOR_KEYS: ListColor[] = ['blue', 'purple', 'emerald', 'amber', 'rose', 'slate'];
