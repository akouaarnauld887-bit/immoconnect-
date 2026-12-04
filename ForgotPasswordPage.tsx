import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, KeyRound } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/connexion',
    });
    setLoading(false);
    setSent(true);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="mb-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
          <KeyRound className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">
          Mot de passe oublié
        </h1>
      </div>

      {sent ? (
        <div className="card p-6 text-center">
          <p className="text-gray-700">
            Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé.
            Consultez votre boîte de réception.
          </p>
          <Link to="/connexion" className="btn-primary mt-4">Retour à la connexion</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card space-y-4 p-6">
          <p className="text-sm text-gray-500">
            Saisissez votre adresse email pour recevoir un lien de réinitialisation.
          </p>
          <input
            type="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.cg"
          />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Envoyer le lien'}
          </button>
          <p className="text-center text-sm text-gray-500">
            <Link to="/connexion" className="font-semibold text-navy-800 hover:text-gold-600">
              Retour à la connexion
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
