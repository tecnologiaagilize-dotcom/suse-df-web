import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, User, Video } from 'lucide-react';
import FaceLogin from '../../components/face-auth/FaceLogin';
import AuthPortalShell from '../../components/auth/AuthPortalShell';

export default function PassengerLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [useFaceLogin, setUseFaceLogin] = useState(false);
  const { signIn, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (user && !authLoading) navigate('/passenger/dashboard');
  }, [user, authLoading, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      const { user: authenticatedUser } = await signIn(email, password);
      if (authenticatedUser?.user_metadata?.end_token) localStorage.setItem('end_token', authenticatedUser.user_metadata.end_token);
      else localStorage.removeItem('end_token');
      navigate('/passenger/dashboard');
    } catch (loginError) {
      setError('Não foi possível iniciar a sessão: ' + loginError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFaceVerified = (verified) => {
    if (verified) navigate('/passenger/dashboard');
  };

  React.useEffect(() => {
    if (localStorage.getItem('bio_enabled_passenger') === 'true') setUseFaceLogin(true);
  }, []);

  return (
    <AuthPortalShell role="passenger" title="Entrar no portal" subtitle="Conecte-se ao seu espaço de protecção e assistência SUSE." onBack={() => navigate('/')}>
      {error && <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /><span>{error}</span></div>}

      {!useFaceLogin ? (
        <form className="space-y-5" onSubmit={handleLogin}>
          <label className="block text-sm font-semibold text-slate-700">
            Email de acesso
            <div className="relative mt-2"><User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" /><input type="email" required autoComplete="email" placeholder="nome@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-100" /></div>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Palavra-passe
            <div className="relative mt-2"><Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" /><input type="password" required autoComplete="current-password" placeholder="Introduza a sua palavra-passe" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-100" /></div>
          </label>
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c9232d] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-900/20 transition hover:bg-[#aa1e27] focus:outline-none focus:ring-4 focus:ring-red-200 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'A validar acesso...' : 'Entrar no portal'}{!loading && <ArrowRight className="h-4 w-4" />}</button>
          <button type="button" onClick={() => setUseFaceLogin(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"><Video className="h-4 w-4" /> Usar reconhecimento facial</button>
          <div className="flex items-center justify-between border-t border-slate-100 pt-5 text-sm"><Link to="/passenger/register" className="font-bold text-slate-700 hover:text-red-600">Criar conta</Link><Link to="/forgot-password" className="font-semibold text-red-600 hover:text-red-700">Recuperar acesso</Link></div>
        </form>
      ) : (
        <div className="space-y-5"><FaceLogin onFaceVerified={handleFaceVerified} /><button onClick={() => setUseFaceLogin(false)} className="w-full text-center text-sm font-semibold text-slate-500 hover:text-slate-900">Voltar para acesso com palavra-passe</button></div>
      )}
    </AuthPortalShell>
  );
}
