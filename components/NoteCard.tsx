import React from 'react';
import { Star, Trash2, Edit3, Calendar } from 'lucide-react';
import { Note } from '../types';

interface NoteCardProps {
  note: Note;
  onToggleFavorite: (id: string) => void;
  onEdit: (note: Note) => void;
  onDelete: (id: string) => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({ note, onToggleFavorite, onEdit, onDelete }) => {
  const dateStr = new Date(note.updatedAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div className="group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col h-[280px] overflow-hidden relative">
      <div className="p-5 flex-1 flex flex-col overflow-hidden">
        <div className="flex items-start justify-between mb-3">
          <h3 className="font-semibold text-slate-900 line-clamp-1 text-lg group-hover:text-indigo-600 transition-colors">
            {note.title || "Sem título"}
          </h3>
          <button
            onClick={(e) => { e.stopPropagation(); onToggleFavorite(note.id); }}
            className={`p-1.5 rounded-full transition-colors ${
              note.isFavorite 
                ? 'text-amber-400 hover:bg-amber-50' 
                : 'text-slate-300 hover:text-amber-400 hover:bg-slate-50'
            }`}
          >
            <Star className={`w-5 h-5 ${note.isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
        
        <p className="text-slate-600 text-sm leading-relaxed line-clamp-6 whitespace-pre-wrap">
          {note.content || "Nenhum conteúdo adicional..."}
        </p>
      </div>

      <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between mt-auto">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Calendar className="w-3.5 h-3.5" />
          <span>{dateStr}</span>
        </div>
        
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(note)}
            className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
            title="Editar"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(note.id)}
            className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Excluir"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};