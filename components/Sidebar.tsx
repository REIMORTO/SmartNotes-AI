import React from 'react';
import { LayoutDashboard, Star, FileText, LogOut } from 'lucide-react';
import { ViewMode } from '../types';

interface SidebarProps {
  currentView: ViewMode;
  onChangeView: (view: ViewMode) => void;
  noteCount: number;
  favCount: number;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, noteCount, favCount, onLogout }) => {
  const navItemClass = (view: ViewMode) => `
    flex items-center justify-between w-full px-4 py-3 rounded-lg text-sm font-medium transition-colors
    ${currentView === view 
      ? 'bg-indigo-50 text-indigo-700' 
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}
  `;

  return (
    <div className="w-64 bg-white h-screen border-r border-slate-200 flex flex-col fixed left-0 top-0 z-10 hidden md:flex">
      <div className="p-6">
        <div className="flex items-center gap-2 text-indigo-600 mb-8">
          <FileText className="w-8 h-8" />
          <span className="text-xl font-bold tracking-tight">SmartNotes</span>
        </div>

        <nav className="space-y-1">
          <button 
            onClick={() => onChangeView('all')}
            className={navItemClass('all')}
          >
            <div className="flex items-center gap-3">
              <LayoutDashboard className="w-5 h-5" />
              <span>Todas as Notas</span>
            </div>
            <span className="text-xs font-semibold bg-white/50 px-2 py-0.5 rounded-full border border-slate-200">
              {noteCount}
            </span>
          </button>

          <button 
            onClick={() => onChangeView('favorites')}
            className={navItemClass('favorites')}
          >
            <div className="flex items-center gap-3">
              <Star className="w-5 h-5" />
              <span>Favoritos</span>
            </div>
            {favCount > 0 && (
              <span className="text-xs font-semibold bg-white/50 px-2 py-0.5 rounded-full border border-slate-200">
                {favCount}
              </span>
            )}
          </button>
        </nav>
      </div>

      <div className="mt-auto p-6 border-t border-slate-100 flex flex-col gap-4">
        <button 
          onClick={onLogout}
          className="flex items-center gap-3 w-full px-4 py-2 text-sm font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Sair da conta</span>
        </button>
        
        <p className="text-xs text-slate-400 text-center">
          Powered by Gemini AI
        </p>
      </div>
    </div>
  );
};