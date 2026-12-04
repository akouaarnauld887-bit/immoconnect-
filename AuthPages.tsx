import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Building2, Loader2, LogIn, UserPlus } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError(
        error.message === 'Invalid login credentials'
          ? 'Email ou mot de passe incorrect.'
          : 'Connexion impossible. Vérifiez votre connexion internet.'
      );
    } else {
      navigate(from, { replace: true });
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="mb-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
          <Building2 className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">Connexion</h1>
        <p className="mt-1 text-sm text-gray-500">Accédez à votre espace IMMO CONNECT</p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div>
          <label className="label">Adresse email</label>
          <input
            type="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.cg"
          />
        </div>
        <div>
          <label className="label">Mot de passe</label>
          <input
            type="password"
            required
            minLength={6}
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Se connecter
        </button>
        <p className="text-center text-sm text-gray-500">
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="font-semibold text-navy-800 hover:text-gold-600">
            Inscrivez-vous
          </Link>
        </p>
      </form>
    </div>
  );
}

export function SignupPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'client' as 'client' | 'owner' | 'agency',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: { full_name: form.fullName },
      },
    });

    if (error) {
      setLoading(false);
      setError(
        error.message.includes('already registered')
          ? 'Un compte existe déjà avec cet email.'
          : 'Inscription impossible. Vérifiez les informations saisies.'
      );
      return;
    }

    if (data.user) {
      // Update role chosen at signup (trigger already created the profile row)
      await supabase
        .from('profiles')
        .update({ role: form.role, full_name: form.fullName })
        .eq('id', data.user.id);
    }

    setLoading(false);
    navigate(form.role === 'client' ? '/compte' : '/dashboard');
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="mb-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
          <Building2 className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">Créer un compte</h1>
        <p className="mt-1 text-sm text-gray-500">Gratuit et sans engagement</p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <div>
          <label className="label">Nom complet</label>
          <input
            required
            className="input"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Jean Mboussa"
          />
        </div>
        <div>
          <label className="label">Adresse email</label>
          <input
            type="email"
            required
            className="input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="vous@exemple.cg"
          />
        </div>
        <div>
          <label className="label">Mot de passe (6 caractères minimum)</label>
          <input
            type="password"
            required
            minLength={6}
            className="input"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
          />
        </div>
        <div>
          <label className="label">Je suis…</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: 'client', label: 'Chercheur', desc: 'Je cherche un bien' },
                { value: 'owner', label: 'Propriétaire', desc: 'Je vends / loue' },
                { value: 'agency', label: 'Agence', desc: 'Professionnel' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm({ ...form, role: opt.value })}
                className={`rounded-xl border p-3 text-center transition ${
                  form.role === opt.value
                    ? 'border-gold-500 bg-gold-50 ring-1 ring-gold-500'
                    : 'border-gray-200 hover:border-navy-300'
                }`}
              >
                <UserPlus className="mx-auto h-4 w-4 text-navy-600" />
                <span className="mt-1 block text-sm font-semibold text-navy-900">{opt.label}</span>
                <span className="block text-[11px] text-gray-500">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-gold w-full">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Créer mon compte'}
        </button>
        <p className="text-center text-sm text-gray-500">
          Déjà inscrit ?{' '}
          <Link to="/connexion" className="font-semibold text-navy-800 hover:text-gold-600">
            Connectez-vous
          </Link>
        </p>
      </form>
    </div>
  );
}
