import React, { useState, useEffect } from 'react';
import { X, Save, Wand2, Loader2, Sparkles } from 'lucide-react';
import { Note } from '../types';
import { enhanceText, generateTitle } from '../services/geminiService';

interface EditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  initialNote?: Note | null;
}

export const EditorModal: React.FC<EditorModalProps> = ({ isOpen, onClose, onSave, initialNote }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isGeneratingTitle, setIsGeneratingTitle] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialNote?.title || '');
      setContent(initialNote?.content || '');
      setIsFavorite(initialNote?.isFavorite || false);
    }
  }, [isOpen, initialNote]);

  const handleSave = () => {
    if (!title.trim() && !content.trim()) return;
    
    onSave({
      id: initialNote?.id,
      title: title.trim() || 'Sem título',
      content,
      isFavorite,
    });
    onClose();
  };

  const handleAIImprove = async () => {
    if (!content.trim()) return;
    setIsEnhancing(true);
    try {
      const improved = await enhanceText(content);
      setContent(improved);
    } catch (error) {
      alert("Não foi possível melhorar o texto. Verifique sua chave de API.");
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleGenerateTitle = async () => {
    if (!content.trim()) return;
    setIsGeneratingTitle(true);
    try {
      const newTitle = await generateTitle(content);
      setTitle(newTitle);
    } catch (error) {
      // Fail silently or show toast
    } finally {
      setIsGeneratingTitle(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm transition-all">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-800">
            {initialNote ? 'Editar Nota' : 'Nova Nota'}
          </h2>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex-1 overflow-y-auto flex flex-col gap-4">
          <div className="space-y-1">
            <div className="flex gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título da nota"
                className="w-full text-2xl font-bold text-slate-900 placeholder:text-slate-300 border-none outline-none focus:ring-0 bg-transparent"
              />
              <button
                onClick={handleGenerateTitle}
                disabled={isGeneratingTitle || !content.trim()}
                className="text-xs flex items-center gap-1 text-indigo-600 hover:bg-indigo-50 px-2 rounded-md h-8 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
                title="Gerar título com IA"
              >
                {isGeneratingTitle ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                IA Título
              </button>
            </div>
          </div>
          
          <div className="relative flex-1 min-h-[300px]">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Digite suas ideias aqui..."
              className="w-full h-full resize-none text-slate-600 leading-relaxed placeholder:text-slate-300 border-none outline-none focus:ring-0 bg-transparent text-lg"
            />
            
            {/* AI Tools Overlay - Only visible if there is content */}
            {content.length > 10 && (
              <div className="absolute bottom-2 right-2 flex gap-2">
                <button
                  onClick={handleAIImprove}
                  disabled={isEnhancing}
                  className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-sm font-medium rounded-lg transition-colors border border-indigo-100 shadow-sm"
                >
                  {isEnhancing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Melhorando...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Refinar com IA
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex items-center justify-between">
          <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none hover:text-slate-900">
            <input 
              type="checkbox" 
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm font-medium">Marcar como favorito</span>
          </label>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg shadow-lg shadow-indigo-200 flex items-center gap-2 transition-all hover:scale-105"
            >
              <Save className="w-4 h-4" />
              Salvar Nota
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};