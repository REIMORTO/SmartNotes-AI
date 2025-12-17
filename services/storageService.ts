import { createClient } from '@supabase/supabase-js';
import { Note } from '../types';

const SUPABASE_URL = 'https://katefdtyaiuwfgshmpwn.supabase.co';
const SUPABASE_KEY = 'sb_publishable_6w0XpN3FNbOqkNrnwWfYZQ_irJ0w4fJ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Helper para tratar erros do Supabase de forma centralizada e traduzida
const handleSupabaseError = (error: any, context: string) => {
  const msg = (error.message || '').toLowerCase();
  const code = error.code || '';
  
  // Tratamento específico para tabela inexistente (erro comum de setup)
  // Verificamos isso ANTES de logar o erro no console para evitar ruído
  if (msg.includes('relation "public.notes" does not exist') || 
      msg.includes('could not find the table') ||
      code === '42P01') { // 42P01 é o código PostgreSQL para undefined_table
    // Não logamos erro aqui, pois é um estado esperado de "primeiro uso"
    console.warn(`Setup required: Table 'notes' missing in ${context}`);
    throw new Error("SETUP_REQUIRED");
  }

  // Se não for erro de setup, logamos o erro real
  console.error(`Error ${context}:`, error.message || error);
  
  if (msg.includes('email not confirmed')) {
    throw new Error("Email não confirmado. Por favor, verifique sua caixa de entrada.");
  }

  if (msg.includes('jwt expired')) {
    throw new Error("Sua sessão expirou. Por favor, faça login novamente.");
  }

  throw new Error(error.message || "Ocorreu um erro inesperado.");
};

// Auth Helpers
export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
};

// Database Helpers

// Converter snake_case do BD para camelCase do Frontend
const mapFromDb = (dbNote: any): Note => ({
  id: dbNote.id,
  title: dbNote.title || '',
  content: dbNote.content || '',
  isFavorite: dbNote.is_favorite,
  createdAt: new Date(dbNote.created_at).getTime(),
  updatedAt: new Date(dbNote.updated_at).getTime(),
});

export const fetchNotes = async (): Promise<Note[]> => {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    handleSupabaseError(error, 'fetching notes');
  }

  return (data || []).map(mapFromDb);
};

export const createNote = async (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Usuário não autenticado');

  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: user.id,
      title: note.title,
      content: note.content,
      is_favorite: note.isFavorite,
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) handleSupabaseError(error, 'creating note');
  return mapFromDb(data);
};

export const updateNote = async (id: string, updates: Partial<Note>) => {
  const dbUpdates: any = {
    updated_at: new Date().toISOString()
  };
  
  if (updates.title !== undefined) dbUpdates.title = updates.title;
  if (updates.content !== undefined) dbUpdates.content = updates.content;
  if (updates.isFavorite !== undefined) dbUpdates.is_favorite = updates.isFavorite;

  const { data, error } = await supabase
    .from('notes')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();

  if (error) handleSupabaseError(error, 'updating note');
  return mapFromDb(data);
};

export const deleteNote = async (id: string) => {
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', id);

  if (error) handleSupabaseError(error, 'deleting note');
};