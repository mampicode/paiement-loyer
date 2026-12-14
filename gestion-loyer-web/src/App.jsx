import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { NotificationProvider } from "./context/NotificationContext";
import Login from "./pages/auth/Login";
import DashboardLocataire from "./pages/locataire/DashboardLocataire";
import AdminLayout from "./components/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import "./index.css";
import "./responsive.css";
import "./dark-theme.css";
import "./action-buttons.css";
import "./notification.css";
import "./admin-payment-review.css";
import Register from "./pages/auth/Register";
import ResetPassword from "./pages/auth/ResetPassword";
import ForgotPassword from "./pages/auth/ForgotPassword";
import Foyers from "./pages/admin/Foyers";
import FoyerForm from "./pages/admin/FoyerForm";
import LocataireLayout from "./components/LocataireLayout";
import Paiements from "./pages/admin/Paiements";
import Impayes from "./pages/admin/Impayes";
import Contrats from "./pages/admin/Contrats";
import Reclamations from "./pages/admin/Reclamations";
import Rapports from "./pages/admin/Rapports";
import Parametres from "./pages/admin/Parametres";
import FoyerDetail from "./pages/admin/FoyerDetail";
import Lots from "./pages/admin/Lots";
import PaiementsLocataire from "./pages/locataire/PaiementsLocataire";
import DeclarerPaiementLocataire from "./pages/locataire/DeclarerPaiementLocataire";
import ContratLocataire from "./pages/locataire/ContratLocataire";
import ReclamationsLocataire from "./pages/locataire/ReclamationsLocataire";
import NotificationsCenter from "./pages/NotificationsCenter";
import NewPassword from "./pages/auth/NewPassword";
import VerifyQuittance from "./pages/VerifyQuittance";

function PrivateRoute({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;

  const userRole = String(user.role || user.roleUtilisateur || "").toUpperCase();
  const normalizedRole = userRole.includes("LOC") ? "LOCATAIRE" : userRole.includes("ADMIN") ? "ADMIN" : "";

  if (role && normalizedRole !== role) return <Navigate to="/login" />;
  return children;
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/new-password" element={<NewPassword />} />
                <Route path="/verify-quittance" element={<VerifyQuittance />} />
                <Route path="/verify/:numero" element={<VerifyQuittance />} />

                {/* Pages Locataire protégées */}
                <Route
                  path="/locataire"
                  element={
                    <PrivateRoute role="LOCATAIRE">
                      <LocataireLayout />
                    </PrivateRoute>
                  }
                >
                  <Route index element={<DashboardLocataire />} />
                  <Route path="paiements" element={<PaiementsLocataire />} />
                  <Route path="paiements/declarer" element={<DeclarerPaiementLocataire />} />
                  <Route path="contrat" element={<ContratLocataire />} />
                  <Route path="reclamations" element={<ReclamationsLocataire />} />
                  <Route path="notifications" element={<NotificationsCenter />} />
                </Route>

                {/* Pages Admin protégées */}
                <Route
                  path="/admin"
                  element={
                    <PrivateRoute role="ADMIN">
                      <AdminLayout />
                    </PrivateRoute>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="foyers" element={<Foyers />} />
                  <Route path="foyers/nouveau" element={<FoyerForm />} />
                  <Route path="foyers/:id/modifier" element={<FoyerForm />} />
                  <Route path="foyers/:id" element={<FoyerDetail />} />
                  <Route path="paiements" element={<Paiements />} />
                  <Route path="impayes" element={<Impayes />} />
                  <Route path="contrats" element={<Contrats />} />
                  <Route path="reclamations" element={<Reclamations />} />
                  <Route path="rapports" element={<Rapports />} />
                  <Route path="parametres" element={<Parametres />} />
                  <Route path="lots" element={<Lots />} />
                  <Route path="notifications" element={<NotificationsCenter />} />
                </Route>

                {/* Redirection par défaut */}
                <Route path="*" element={<Navigate to="/login" />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;