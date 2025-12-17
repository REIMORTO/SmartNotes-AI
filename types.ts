export interface Note {
  id: string;
  title: string;
  content: string;
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export type ViewMode = 'all' | 'favorites';

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}