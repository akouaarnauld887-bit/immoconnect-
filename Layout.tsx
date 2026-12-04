import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  Menu,
  X,
  LogOut,
  User,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Accueil' },
  { to: '/recherche?type=apartment&listing=sale', label: 'Acheter', match: '/recherche' },
  { to: '/recherche?listing=rent', label: 'Louer' },
  { to: '/recherche?type=land', label: 'Terrains' },
  { to: '/a-propos', label: 'À propos' },
];

export function Header() {
  const { session, profile, isStaff, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardLabel =
    profile?.role === 'client'
      ? 'Mon espace'
      : profile?.role === 'owner' || profile?.role === 'agency'
        ? 'Tableau de bord'
        : 'Administration';

  const dashboardLink =
    isStaff ? '/admin' : profile?.role === 'client' ? '/compte' : '/dashboard';

  async function handleSignOut() {
    await signOut();
    setOpen(false);
    navigate('/');
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 text-sm font-medium transition hover:text-gold-500 ${
      isActive ? 'text-gold-400' : 'text-gray-100'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-navy-950/95 backdrop-blur supports-[backdrop-filter]:bg-navy-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
            <Building2 className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            IMMO<span className="text-gold-400"> CONNECT</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <NavLink key={l.label} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          <NavLink
            to="/publier"
            className="ml-2 rounded-xl bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 transition hover:bg-gold-400"
          >
            Publier une annonce
          </NavLink>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {session && profile ? (
            <>
              <Link
                to={dashboardLink}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-gray-100 transition hover:bg-white/10"
              >
                {isStaff ? (
                  <ShieldCheck className="h-4 w-4 text-gold-400" />
                ) : (
                  <LayoutDashboard className="h-4 w-4 text-gold-400" />
                )}
                {dashboardLabel}
              </Link>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Quitter
              </button>
            </>
          ) : (
            <>
              <Link
                to="/connexion"
                className="rounded-xl px-4 py-2 text-sm font-medium text-gray-100 transition hover:bg-white/10"
              >
                Connexion
              </Link>
              <Link
                to="/inscription"
                className="rounded-xl border border-gold-500 px-4 py-2 text-sm font-semibold text-gold-400 transition hover:bg-gold-500 hover:text-navy-950"
              >
                Inscription
              </Link>
            </>
          )}
        </div>

        <button
          className="rounded-lg p-2 text-white lg:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-navy-950 px-4 pb-4 lg:hidden">
          <nav className="flex flex-col">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.label}
                to={l.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-medium text-gray-100 hover:bg-white/10"
              >
                {l.label}
              </Link>
            ))}
            <Link
              to="/publier"
              onClick={() => setOpen(false)}
              className="mt-2 rounded-xl bg-gold-500 px-4 py-3 text-center text-sm font-semibold text-navy-950"
            >
              Publier une annonce
            </Link>
            {session && profile ? (
              <>
                <Link
                  to={dashboardLink}
                  onClick={() => setOpen(false)}
                  className="mt-2 flex items-center gap-2 rounded-lg px-3 py-3 text-sm text-gray-100 hover:bg-white/10"
                >
                  <LayoutDashboard className="h-4 w-4 text-gold-400" />
                  {dashboardLabel}
                </Link>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm text-gray-300 hover:bg-white/10"
                >
                  <LogOut className="h-4 w-4" /> Déconnexion
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link
                  to="/connexion"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-xl border border-white/20 px-4 py-3 text-center text-sm font-medium text-white"
                >
                  Connexion
                </Link>
                <Link
                  to="/inscription"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-xl bg-gold-500 px-4 py-3 text-center text-sm font-semibold text-navy-950"
                >
                  Inscription
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="bg-navy-950 text-gray-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-bold text-white">
              IMMO<span className="text-gold-400"> CONNECT</span>
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            La plateforme immobilière qui connecte propriétaires, agences et
            chercheurs de biens au Congo-Brazzaville.
          </p>
        </div>
        <div>
          <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-gold-400">
            Navigation
          </h4>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link to="/recherche" className="hover:text-white">Rechercher un bien</Link></li>
            <li><Link to="/publier" className="hover:text-white">Publier une annonce</Link></li>
            <li><Link to="/a-propos" className="hover:text-white">À propos</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-gold-400">
            Compte
          </h4>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link to="/connexion" className="hover:text-white">Connexion</Link></li>
            <li><Link to="/inscription" className="hover:text-white">Créer un compte</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} IMMO CONNECT — Congo-Brazzaville. Tous droits réservés.
      </div>
    </footer>
  );
}
