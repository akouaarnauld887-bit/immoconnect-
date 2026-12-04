import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Header, Footer } from '@/components/Layout';
import { ScrollToTop } from '@/components/ScrollToTop';
import { HomePage } from '@/pages/HomePage';
import { SearchPage } from '@/pages/SearchPage';
import { PropertyDetailPage } from '@/pages/PropertyDetailPage';
import { LoginPage, SignupPage } from '@/pages/AuthPages';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ClientAccountPage } from '@/pages/ClientAccountPage';
import { MessagesPage } from '@/pages/MessagesPage';
import { PublishPage } from '@/pages/PublishPage';
import { EditPropertyPage } from '@/pages/EditPropertyPage';
import { OwnerDashboardPage } from '@/pages/OwnerDashboardPage';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { AboutPage } from '@/pages/AboutPage';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="font-display text-6xl font-bold text-gold-500">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">Page introuvable</h1>
      <p className="mt-2 text-gray-600">Cette page n'existe pas ou a été déplacée.</p>
      <Link to="/" className="btn-primary mt-6">Retour à l'accueil</Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/recherche" element={<SearchPage />} />
              <Route path="/biens/:id" element={<PropertyDetailPage />} />
              <Route path="/a-propos" element={<AboutPage />} />
              <Route path="/connexion" element={<LoginPage />} />
              <Route path="/inscription" element={<SignupPage />} />
              <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />

              <Route
                path="/compte"
                element={
                  <ProtectedRoute>
                    <ClientAccountPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/messages"
                element={
                  <ProtectedRoute>
                    <MessagesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/publier"
                element={
                  <ProtectedRoute roles={['owner', 'agency', 'admin']}>
                    <PublishPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute roles={['owner', 'agency', 'admin']}>
                    <OwnerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/modifier/:id"
                element={
                  <ProtectedRoute roles={['owner', 'agency', 'admin']}>
                    <EditPropertyPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin', 'moderator']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
