import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutGrid,
  TrendingUp,
  Wallet,
  Target,
  Users,
  Plane,
  Moon,
  Sun,
  Settings,
  Plus,
  Menu,
  X,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useDataRefresh } from "../context/DataRefreshContext";
import AddTransactionModal from "../components/modals/AddTransactionModal";
import AccountManagerModal from "../components/modals/AccountManagerModal";
import ffMainLogo from "../assets/ff_main.png";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutGrid, end: true },
  { to: "/analytics", label: "Analytics", icon: TrendingUp },
  { to: "/transactions", label: "Transactions", icon: Wallet },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/shared-expenses", label: "Shared Expenses", icon: Users },
  { to: "/trips", label: "Trips & Events", icon: Plane },
];

function navLinkClasses({ isActive }) {
  return [
    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-150",
    isActive
      ? "bg-primary-blue text-white shadow-lg shadow-primary-blue/30"
      : "text-dark-navy/80 hover:bg-cream/60 hover:text-dark-navy dark:text-white/80 dark:hover:bg-deep-blue/60 dark:hover:text-white",
  ].join(" ");
}

export default function DashboardLayout() {
  const { isDark, toggleTheme } = useTheme();
  const {
    isAddTransactionOpen,
    openAddTransaction,
    closeAddTransaction,
    isAccountManagerOpen,
    closeAccountManager,
  } = useDataRefresh();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleQuickAdd = () => {
    openAddTransaction();
  };

  const closeMobileSidebar = () => setSidebarOpen(false);

  return (
    <div className="flex min-h-screen bg-cream text-dark-navy transition-colors duration-200 dark:bg-dark-navy dark:text-white">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-30 bg-dark-navy/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-dark-navy/5 bg-white px-4 pt-2 pb-6 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          "dark:border-white/10 dark:bg-dark-navy",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="relative flex flex-col items-center px-2 text-center">
            <img
              src={ffMainLogo}
              alt="FlowFinance logo"
              className="-my-3 h-32 w-auto object-contain"
            />
            <p className="text-base font-bold leading-tight text-dark-navy dark:text-white">
              FlowFinance
            </p>
            <p className="text-xs text-deep-blue/70 dark:text-cream/65">
              Track smarter
            </p>

            <button
              type="button"
              onClick={closeMobileSidebar}
              className="absolute top-0 right-0 rounded-lg p-1.5 text-dark-navy/70 hover:bg-cream/60 lg:hidden dark:text-white/70 dark:hover:bg-deep-blue/60"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Main Navigation */}
          <nav className="space-y-1.5" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={closeMobileSidebar}
                className={navLinkClasses}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Controls */}
        <div className="space-y-1.5 border-t border-dark-navy/10 pt-4 dark:border-white/10">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-dark-navy/80 transition-colors hover:bg-cream/60 hover:text-dark-navy dark:text-white/80 dark:hover:bg-deep-blue/60 dark:hover:text-white"
          >
            {isDark ? (
              <>
                <Sun className="h-5 w-5 shrink-0" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-5 w-5 shrink-0" />
                <span>Dark Mode</span>
              </>
            )}
          </button>

          <NavLink
            to="/settings"
            onClick={closeMobileSidebar}
            className={navLinkClasses}
          >
            <Settings className="h-5 w-5 shrink-0" />
            <span>Settings</span>
          </NavLink>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-dark-navy/5 bg-white/90 px-4 py-3 backdrop-blur-sm lg:hidden dark:border-white/10 dark:bg-dark-navy/90">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-dark-navy hover:bg-cream/60 dark:text-white dark:hover:bg-deep-blue/60"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-dark-navy dark:text-white">
            FlowFinance
          </span>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-6 pb-24 sm:p-8 lg:p-10">
          <Outlet />
        </main>
      </div>

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={handleQuickAdd}
        aria-label="Add transaction"
        className="fixed right-6 bottom-6 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-blue text-white shadow-xl shadow-primary-blue/40 transition-all hover:scale-105 hover:bg-deep-blue active:scale-95"
      >
        <Plus className="h-7 w-7" strokeWidth={2.5} />
      </button>

      {/* Global Modals */}
      <AddTransactionModal
        isOpen={isAddTransactionOpen}
        onClose={closeAddTransaction}
      />
      <AccountManagerModal
        isOpen={isAccountManagerOpen}
        onClose={closeAccountManager}
      />
    </div>
  );
}
