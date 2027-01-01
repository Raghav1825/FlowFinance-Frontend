import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import PagePlaceholder from "./pages/PagePlaceholder";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

function AuthPlaceholder({ title, subtitle }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-6 dark:bg-dark-navy">
      <div className="w-full max-w-md rounded-3xl border border-dark-navy/5 bg-white p-8 shadow-lg dark:border-white/10 dark:bg-deep-blue/40">
        <h1 className="text-2xl font-bold text-dark-navy dark:text-white">
          {title}
        </h1>
        <p className="mt-2 text-sm text-deep-blue/75 dark:text-cream/75">
          {subtitle}
        </p>
        <p className="mt-6 text-xs text-dark-navy/60 dark:text-white/60">
          Auth placeholder ready to connect to <code className="rounded bg-cream/60 px-1.5 py-0.5 text-deep-blue dark:bg-dark-navy/60 dark:text-cream">authService</code>.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <ThemeProvider>
          <BrowserRouter>
            <Routes>
              {/* Public auth routes */}
              <Route
                path="/login"
                element={
                  <AuthPlaceholder
                    title="Sign in to FlowFinance"
                    subtitle="Welcome back! Sign in with email or Google to continue."
                  />
                }
              />
              <Route
                path="/register"
                element={
                  <AuthPlaceholder
                    title="Create your account"
                    subtitle="Track smarter with ExpenseFlow."
                  />
                }
              />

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
