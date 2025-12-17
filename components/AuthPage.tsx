import React, { useState } from 'react';
import { FileText, Mail, Lock, ArrowRight, Loader2, AlertCircle, User, CheckCircle, RefreshCw } from 'lucide-react';

interface AuthPageProps {
  onAuth: (email: string, password: string, isLogin: boolean, name?: string) => Promise<void>;
  onResend: (email: string) => Promise<void>;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuth, onResend }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setShowResend(false);

    // Sanitização agressiva
    const cleanEmail = email
      .replace(/[\s"'`\u200B-\u200D\uFEFF]+/g, '') 
      .trim()
      .toLowerCase();
      
    const cleanName = name.trim();
    const cleanPassword = password; 

    // Validações básicas
    if (!cleanEmail) {
      setError("O email é obrigatório.");
      return;
    }

    if (!cleanPassword) {
      setError("A senha é obrigatória.");
      return;
    }

    if (!isLogin && !cleanName) {
      setError("O nome é obrigatório para cadastro.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setError("Email inválido. Verifique o formato (ex: nome@exemplo.com).");
      return;
    }

    if (cleanPassword.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setIsLoading(true);
    
    try {
      await onAuth(cleanEmail, cleanPassword, isLogin, cleanName);
      
      if (!isLogin) {
        setSuccessMessage("Conta criada com sucesso! Verifique seu email para confirmar o cadastro antes de entrar.");
        setIsLogin(true);
        setPassword('');
      }
    } catch (err: any) {
      console.error(err);
      
      // Tentativa robusta de extrair a mensagem de erro
      let msg = "Ocorreu um erro na autenticação.";
      
      if (typeof err === 'string') {
        msg = err;
      } else if (err?.message) {
        msg = err.message;
      } else if (err?.error_description) {
        msg = err.error_description;
      } else if (err?.msg) {
        msg = err.msg;
      }

      const lowerMsg = msg.toLowerCase();
      
      // Mapeamento de Erros
      if (lowerMsg.includes("invalid login credentials")) {
        msg = "Email ou senha incorretos. Verifique suas credenciais.";
      } else if (lowerMsg.includes("user already registered")) {
        msg = "Este email já está cadastrado. Tente fazer login.";
      } else if (lowerMsg.includes("email not confirmed")) {
        msg = "Seu email ainda não foi confirmado. Verifique sua caixa de entrada e spam.";
        setShowResend(true);
      } else if (lowerMsg.includes("email address") && lowerMsg.includes("invalid")) {
        msg = "O formato do email é inválido ou contém caracteres não aceitos.";
      } else if (lowerMsg.includes("signups not allowed")) {
        msg = "O cadastro de novos usuários está desativado neste sistema. Por favor, faça login com uma conta existente.";
      } else if (lowerMsg.includes("rate limit") || lowerMsg.includes("security purposes") || lowerMsg.includes("too many requests")) {
        const seconds = msg.match(/after (\d+) seconds/)?.[1] || msg.match(/after (\d+)s/)?.[1];
        msg = seconds 
           ? `Por segurança, aguarde ${seconds} segundos antes de tentar novamente.` 
           : "Muitas tentativas. Aguarde alguns instantes antes de tentar novamente.";
      }
      
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendClick = async () => {
    if (!email) return;
    setIsResending(true);
    setError(null);
    setSuccessMessage(null);
    
    try {
      await onResend(email);
      setSuccessMessage("Email de confirmação reenviado! Verifique sua caixa de entrada e spam.");
      setShowResend(false);
    } catch (err: any) {
      console.error(err);
      let msg = "Erro ao reenviar email.";
      
      if (typeof err === 'string') {
        msg = err;
      } else if (err?.message) {
        msg = err.message;
      } else if (err?.error_description) {
        msg = err.error_description;
      }

      const lowerMsg = msg.toLowerCase();

      if (lowerMsg.includes("rate limit") || lowerMsg.includes("security purposes") || lowerMsg.includes("too many requests")) {
         const seconds = msg.match(/after (\d+) seconds/)?.[1] || msg.match(/after (\d+)s/)?.[1];
         msg = seconds 
            ? `Aguarde ${seconds} segundos para reenviar o email.` 
            : "Muitas tentativas. Aguarde um momento antes de tentar reenviar.";
      }
      
      setError(msg);
      // Mantém o botão visível caso tenha falhado, para o usuário tentar depois
      setShowResend(true);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in duration-300">
        
        {/* Header */}
        <div className="bg-indigo-600 p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
          <div className="relative z-10 flex flex-col items-center">
            <div className="bg-white/20 p-3 rounded-xl mb-4 backdrop-blur-sm">
              <FileText className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">SmartNotes AI</h1>
            <p className="text-indigo-100 text-sm">Organize suas ideias com o poder da IA</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-100">
          <button
            className={`flex-1 py-4 text-sm font-semibold transition-colors relative outline-none ${
              isLogin ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
            }`}
            onClick={() => { setIsLogin(true); setError(null); setSuccessMessage(null); setShowResend(false); }}
          >
            Entrar
            {isLogin && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600" />}
          </button>
          <button
            className={`flex-1 py-4 text-sm font-semibold transition-colors relative outline-none ${
              !isLogin ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
            }`}
            onClick={() => { setIsLogin(false); setError(null); setSuccessMessage(null); setShowResend(false); }}
          >
            Cadastrar
            {!isLogin && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600" />}
          </button>
        </div>

        {/* Form */}
        <div className="p-8 pt-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-6 text-center">
            {isLogin ? 'Bem-vindo de volta!' : 'Crie sua conta gratuitamente'}
          </h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg flex flex-col gap-2 animate-in slide-in-from-top-1 border border-red-100">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-tight">{error}</span>
              </div>
              {showResend && (
                <button 
                  onClick={handleResendClick}
                  disabled={isResending}
                  className="ml-6 text-xs font-bold text-red-800 hover:text-red-950 flex items-center gap-1 w-fit transition-colors bg-red-100/50 px-2 py-1 rounded"
                >
                  {isResending ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  Clique aqui para reenviar email de confirmação
                </button>
              )}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 bg-green-50 text-green-700 text-sm rounded-lg flex items-start gap-2 animate-in slide-in-from-top-1 border border-green-100">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-tight">{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1 animate-in slide-in-from-top-2 duration-200">
                <label className="text-xs font-medium text-slate-500 ml-1">Nome Completo</label>
                <div className="relative">
                  <User className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-500 ml-1">Email</label>
              <div className="relative">
                <Mail className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-500 ml-1">Senha</label>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || isResending}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  {isLogin ? 'Entrar' : 'Cadastrar'}
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};