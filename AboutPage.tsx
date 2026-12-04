import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  MessageSquare,
  MapPinned,
  Users,
  Building2,
  BadgeCheck,
} from 'lucide-react';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-navy-900 sm:text-4xl">
        À propos d'IMMO CONNECT
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-gray-600">
        IMMO CONNECT est la plateforme immobilière qui met directement en relation
        les propriétaires, les agences immobilières et les personnes à la recherche
        d'un terrain, d'une maison ou d'un appartement au Congo-Brazzaville.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        {[
          {
            icon: <MapPinned className="h-6 w-6" />,
            title: 'Couverture locale',
            text: "Présents à Pointe-Noire, Brazzaville, Dolisie et Nkayi, avec une architecture prête à s'étendre à d'autres villes et pays africains.",
          },
          {
            icon: <ShieldCheck className="h-6 w-6" />,
            title: 'Confiance et vérification',
            text: "Les propriétaires peuvent soumettre leurs pièces d'identité et justificatifs de propriété. Seuls les comptes validés par notre équipe affichent le badge « Propriétaire vérifié ».",
          },
          {
            icon: <MessageSquare className="h-6 w-6" />,
            title: 'Contact direct',
            text: "Messagerie intégrée, WhatsApp et demandes de visite : vous échangez sans intermédiaire et sans frais cachés.",
          },
          {
            icon: <BadgeCheck className="h-6 w-6" />,
            title: 'Annonces contrôlées',
            text: "Chaque annonce est examinée par notre équipe avant publication, et toute personne peut signaler une annonce suspecte en un clic.",
          },
          {
            icon: <Users className="h-6 w-6" />,
            title: 'Pour les particuliers et agences',
            text: "Particuliers, propriétaires et agences disposent d'outils dédiés : tableaux de bord, statistiques de vues, gestion des visites.",
          },
          {
            icon: <Building2 className="h-6 w-6" />,
            title: 'Simple et mobile',
            text: "Une plateforme pensée d'abord pour le smartphone, rapide même avec une connexion limitée.",
          },
        ].map((f) => (
          <div key={f.title} className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-100 text-navy-700">
              {f.icon}
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-navy-900">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">{f.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-3xl bg-navy-950 p-8 text-center sm:p-12">
        <h2 className="font-display text-2xl font-bold text-white">
          Prêt à trouver ou publier votre bien ?
        </h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/recherche" className="btn-gold">Rechercher un bien</Link>
          <Link to="/publier" className="btn-outline border-white/20 bg-transparent text-white hover:bg-white/10">
            Publier une annonce
          </Link>
        </div>
      </div>
    </div>
  );
}
