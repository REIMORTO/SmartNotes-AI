import React, { useState, useEffect, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { NoteCard } from './components/NoteCard';
import { EditorModal } from './components/EditorModal';
import { AuthPage } from './components/AuthPage';
import { Note, ViewMode } from './types';
import { 
  supabase, 
  fetchNotes, 
  createNote, 
  updateNote, 
  deleteNote, 
  signOut 
} from './services/storageService';
import { Plus, Search, Menu, X, Star, Loader2, AlertTriangle, RefreshCw, Database, Copy, Check } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Check auth state and fetch notes
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) loadNotes();
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        loadNotes();
      } else {
        setNotes([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadNotes = async () => {
    setIsLoadingNotes(true);
    setNotesError(null);
    try {
      const data = await fetchNotes();
      setNotes(data);
    } catch (error: any) {
      // Se for erro de setup, não logamos como erro no console, pois é esperado
      if (error.message === 'SETUP_REQUIRED') {
        setNotesError('SETUP_REQUIRED');
      } else {
        console.error("Error loading notes:", error.message || error);
        setNotesError(error.message || "Erro ao carregar suas notas. Verifique sua conexão.");
      }
    } finally {
      setIsLoadingNotes(false);
    }
  };

  // Auth Handlers
  const handleAuth = async (email: string, password: string, isLogin: boolean, name?: string) => {
    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name, // Salva o nome nos metadados do usuário
          }
        }
      });
      if (error) throw error;
      // Success feedback is handled by AuthPage
    }
  };

  const handleResendConfirmation = async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: window.location.origin
      }
    });
    if (error) throw error;
  };

  const handleLogout = async () => {
    await signOut();
    setSession(null);
  };

  // Note Handlers
  const handleSaveNote = async (noteData: any) => {
    try {
      if (noteData.id) {
        // Update
        const updated = await updateNote(noteData.id, {
          title: noteData.title,
          content: noteData.content,
          isFavorite: noteData.isFavorite
        });
        setNotes(prev => prev.map(n => n.id === updated.id ? updated : n));
      } else {
        // Create
        const newNote = await createNote({
          title: noteData.title,
          content: noteData.content,
          isFavorite: noteData.isFavorite
        });
        setNotes(prev => [newNote, ...prev]);
      }
      setEditingNote(null);
    } catch (error: any) {
      // Se a tabela sumir durante o uso
      if (error.message === 'SETUP_REQUIRED') {
        setNotesError('SETUP_REQUIRED');
        setIsEditorOpen(false); // Fecha o editor para mostrar a tela de setup
      } else {
        console.error("Failed to save note", error);
        alert(error.message || "Erro ao salvar nota.");
      }
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir esta nota?')) {
      try {
        await deleteNote(id);
        setNotes(prev => prev.filter(n => n.id !== id));
      } catch (error: any) {
        if (error.message === 'SETUP_REQUIRED') {
          setNotesError('SETUP_REQUIRED');
        } else {
          console.error("Failed to delete note", error);
          alert(error.message || "Erro ao excluir nota.");
        }
      }
    }
  };

  const handleToggleFavorite = async (id: string) => {
    const note = notes.find(n => n.id === id);
    if (!note) return;

    // Optimistic update
    const newStatus = !note.isFavorite;
    setNotes(prev => prev.map(n => n.id === id ? { ...n, isFavorite: newStatus } : n));

    try {
      await updateNote(id, { isFavorite: newStatus });
    } catch (error: any) {
      // Revert if failed
      setNotes(prev => prev.map(n => n.id === id ? { ...n, isFavorite: !newStatus } : n));
      
      if (error.message === 'SETUP_REQUIRED') {
        setNotesError('SETUP_REQUIRED');
      } else {
        console.error("Failed to update favorite", error);
      }
    }
  };

  // Filter notes logic
  const filteredNotes = useMemo(() => {
    let filtered = notes;
    
    if (view === 'favorites') {
      filtered = filtered.filter(n => n.isFavorite);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(n => 
        n.title.toLowerCase().includes(q) || 
        n.content.toLowerCase().includes(q)
      );
    }

    return filtered; // Already sorted by fetchNotes query
  }, [notes, view, searchQuery]);

  const stats = useMemo(() => ({
    all: notes.length,
    fav: notes.filter(n => n.isFavorite).length
  }), [notes]);

  const openNewNote = () => {
    setEditingNote(null);
    setIsEditorOpen(true);
  };

  const openEditNote = (note: Note) => {
    setEditingNote(note);
    setIsEditorOpen(true);
  };

  const handleCopySql = () => {
    const sql = `
create table public.notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text,
  content text,
  is_favorite boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.notes enable row level security;
create policy "Users can crud their own notes" on public.notes for all using (auth.uid() = user_id);
    `.trim();
    navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  // If not logged in, show AuthPage
  if (!session) {
    return <AuthPage onAuth={handleAuth} onResend={handleResendConfirmation} />;
  }

  // Handle Setup Required Error specifically
  if (notesError === 'SETUP_REQUIRED') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 animate-in fade-in">
        <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-amber-500 p-6 flex items-center justify-center">
            <Database className="w-12 h-12 text-white" />
          </div>
          <div className="p-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-4 text-center">Configuração Necessária</h2>
            <p className="text-slate-600 mb-6 text-center">
              A tabela de notas não foi encontrada no seu banco de dados Supabase. 
              Para corrigir isso, execute o seguinte SQL no <strong>SQL Editor</strong> do seu painel Supabase:
            </p>
            
            <div className="bg-slate-900 rounded-xl p-4 relative group">
              <pre className="text-indigo-300 text-sm overflow-x-auto font-mono leading-relaxed p-2">
{`create table public.notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text,
  content text,
  is_favorite boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.notes enable row level security;

create policy "Users can crud their own notes" 
  on public.notes for all 
  using (auth.uid() = user_id);`}
              </pre>
              <button 
                onClick={handleCopySql}
                className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors"
                title="Copiar SQL"
              >
                {copiedSql ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <div className="mt-8 flex justify-center gap-4">
               <button 
                 onClick={handleLogout}
                 className="px-6 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-medium transition-colors"
               >
                 Sair
               </button>
               <button 
                 onClick={loadNotes}
                 className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium shadow-lg shadow-indigo-200 flex items-center gap-2 transition-colors"
               >
                 <RefreshCw className="w-4 h-4" />
                 Verificar Novamente
               </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar for Desktop */}
      <Sidebar 
        currentView={view} 
        onChangeView={setView} 
        noteCount={stats.all}
        favCount={stats.fav}
        onLogout={handleLogout}
      />

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-20 bg-slate-900/50 backdrop-blur-sm md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="w-64 h-full bg-white shadow-xl animate-in slide-in-from-left duration-200 flex flex-col" onClick={e => e.stopPropagation()}>
             <div className="p-4 flex justify-between items-center border-b border-slate-100">
                <span className="font-bold text-slate-800">Menu</span>
                <button onClick={() => setIsMobileMenuOpen(false)}><X className="w-5 h-5" /></button>
             </div>
             <Sidebar 
              currentView={view} 
              onChangeView={(v) => { setView(v); setIsMobileMenuOpen(false); }} 
              noteCount={stats.all}
              favCount={stats.fav}
              onLogout={() => { setIsMobileMenuOpen(false); handleLogout(); }}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 md:ml-64 flex flex-col h-screen">
        {/* Topbar */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-10 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
             <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 -ml-2 text-slate-600">
               <Menu className="w-6 h-6" />
             </button>
             
             <div className="relative max-w-md w-full hidden sm:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Pesquisar notas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all outline-none"
                />
             </div>
             <h1 className="text-xl font-bold text-slate-800 sm:hidden">
               {view === 'all' ? 'Notas' : 'Favoritos'}
             </h1>
          </div>

          <button 
            onClick={openNewNote}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium shadow-lg shadow-indigo-200 flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Criar Nota</span>
          </button>
        </header>

        {/* Mobile Search Bar (visible only on small screens) */}
        <div className="sm:hidden px-6 py-3 bg-white border-b border-slate-200">
           <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text"
                placeholder="Pesquisar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
           </div>
        </div>

        {/* Note Grid */}
        <div className="flex-1 overflow-y-auto p-6">
           {isLoadingNotes ? (
             <div className="flex items-center justify-center h-full text-slate-400">
               <Loader2 className="w-8 h-8 animate-spin" />
             </div>
           ) : notesError ? (
             <div className="h-full flex flex-col items-center justify-center p-8 text-center animate-in fade-in">
               <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
                 <AlertTriangle className="w-8 h-8 text-red-500" />
               </div>
               <h3 className="text-lg font-semibold text-slate-800 mb-2">Erro ao carregar notas</h3>
               <p className="text-slate-500 max-w-sm mb-6">{notesError}</p>
               <button 
                 onClick={loadNotes}
                 className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium rounded-lg transition-colors shadow-sm"
               >
                 <RefreshCw className="w-4 h-4" />
                 Tentar novamente
               </button>
             </div>
           ) : filteredNotes.length > 0 ? (
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredNotes.map(note => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onToggleFavorite={handleToggleFavorite}
                    onEdit={openEditNote}
                    onDelete={handleDeleteNote}
                  />
                ))}
             </div>
           ) : (
             <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center">
               <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                 {view === 'favorites' ? <Star className="w-10 h-10 text-slate-300" /> : <Plus className="w-10 h-10 text-slate-300" />}
               </div>
               <h3 className="text-lg font-semibold text-slate-600 mb-2">
                 {searchQuery ? 'Nenhuma nota encontrada' : (view === 'favorites' ? 'Sem favoritos ainda' : 'Crie sua primeira nota')}
               </h3>
               <p className="max-w-xs mx-auto">
                 {searchQuery 
                   ? 'Tente buscar por outro termo.' 
                   : (view === 'favorites' 
                       ? 'Marque suas notas importantes com a estrela para vê-las aqui.' 
                       : 'Clique no botão "Criar Nota" para começar a escrever suas ideias.')}
               </p>
               {!searchQuery && view === 'all' && (
                  <button 
                    onClick={openNewNote}
                    className="mt-6 text-indigo-600 font-medium hover:underline"
                  >
                    Começar agora
                  </button>
               )}
             </div>
           )}
        </div>
      </main>

      <EditorModal 
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        onSave={handleSaveNote}
        initialNote={editingNote}
      />
    </div>
  );
}