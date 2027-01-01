import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import PagePlaceholder from "./pages/PagePlaceholder";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import VerifyOtpPage from "./pages/auth/VerifyOtpPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

function PublicOnlyRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />;
}

export default function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <ThemeProvider>
          <BrowserRouter>
            <Routes>
              {/* Public auth routes */}
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/verify-email" element={<VerifyOtpPage />} />
                <Route
                  path="/forgot-password"
                  element={<ForgotPasswordPage />}
                />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              {/* Protected app shell */}
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route
                    index
                    element={
                      <PagePlaceholder
                        title="Dashboard"
                        description="Welcome back! Here's your financial overview."
                        endpointHint="transactionService.getDashboardStats()"
                      />
                    }
                  />
                  <Route
                    path="analytics"
                    element={
                      <PagePlaceholder
                        title="Analytics"
                        description="Spending trends, category insights, and AI recommendations."
                        endpointHint="budgetService / insightService"
                      />
                    }
                  />
                  <Route
                    path="transactions"
                    element={
                      <PagePlaceholder
                        title="Transactions"
                        description="View, filter, and manage all your income, expenses, and transfers."
                        endpointHint="transactionService / accountService / categoryService"
                      />
                    }
                  />
                  <Route
                    path="goals"
                    element={
                      <PagePlaceholder
                        title="Goals"
                        description="Set savings targets and track your contributions."
                        endpointHint="goalService"
                      />
                    }
                  />
                  <Route
                    path="shared-expenses"
                    element={
                      <PagePlaceholder
                        title="Shared Expenses"
                        description="Split bills, track balances, and settle up easily."
                        endpointHint="tripService"
                      />
                    }
                  />
                  <Route
                    path="trips"
                    element={
                      <PagePlaceholder
                        title="Trips & Events"
                        description="Manage group trips, budgets, and shared transactions."
                        endpointHint="tripService"
                      />
                    }
                  />
                  <Route
                    path="settings"
                    element={
                      <PagePlaceholder
                        title="Settings"
                        description="Manage your profile, preferences, accounts, and notifications."
                        endpointHint="userService / accountService"
                      />
                    }
                  />
                </Route>
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>

          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                borderRadius: "14px",
                background: "#0C0950",
                color: "#FFFFFF",
              },
            }}
          />
        </ThemeProvider>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}
