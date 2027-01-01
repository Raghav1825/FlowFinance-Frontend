import { useEffect, useState } from "react";
import { Plus, Wallet } from "lucide-react";
import accountService from "../../services/accountService";
import { useCurrency } from "../../hooks/useCurrency";
import { useDataRefresh } from "../../context/DataRefreshContext";
import { getAccountIcon, getAccountTypeLabel } from "../../utils/icons";

export default function AccountsOverviewCard({ title = "Accounts & Balances" }) {
  const { formatCurrency } = useCurrency();
  const { refreshKey, openAccountManager } = useDataRefresh();

  const [accounts, setAccounts] = useState([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    accountService
      .getAccounts()
      .then((res) => {
        if (!active) return;
        setAccounts(res?.data?.accounts ?? []);
        setTotalBalance(res?.data?.totalBalance ?? 0);
      })
      .catch(() => {
        if (!active) return;
        setAccounts([]);
        setTotalBalance(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <div className="space-y-4">
      {/* Total Balance Summary Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-deep-blue/40">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-blue text-white shadow-md shadow-primary-blue/30">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-deep-blue/70 dark:text-cream/70">
              Total Balance
            </p>
            <p className="text-2xl font-bold tracking-tight text-dark-navy sm:text-3xl dark:text-white">
              {loading ? "—" : formatCurrency(totalBalance)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAccountManager}
          className="inline-flex items-center gap-2 rounded-xl bg-primary-blue px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-blue/25 transition-all hover:bg-deep-blue"
        >
          <Plus className="h-4 w-4" />
          <span>Manage Accounts</span>
        </button>
      </div>

      {/* Individual Account Balance Cards */}
      {accounts.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold text-dark-navy/80 dark:text-cream/85">
            {title}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {accounts.map((acc) => {
              const Icon = getAccountIcon(acc.type);
              return (
                <button
                  key={acc._id}
                  type="button"
                  onClick={openAccountManager}
                  className="flex items-center gap-3 rounded-2xl border border-dark-navy/5 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-deep-blue/40 dark:hover:bg-deep-blue/60"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-primary-blue dark:bg-dark-navy/70 dark:text-cream">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-dark-navy dark:text-white">
                      {acc.accountName}
                    </p>
                    <p className="text-xs text-deep-blue/65 dark:text-cream/60">
                      {getAccountTypeLabel(acc.type)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-dark-navy dark:text-white">
                    {formatCurrency(acc.balance)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
