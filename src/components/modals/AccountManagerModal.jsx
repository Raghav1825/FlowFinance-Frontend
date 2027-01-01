import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, Loader2, Pencil, Plus, X } from "lucide-react";
import accountService from "../../services/accountService";
import { useCurrency } from "../../hooks/useCurrency";
import { useDataRefresh } from "../../context/DataRefreshContext";
import {
  ACCOUNT_TYPES,
  getAccountIcon,
  getAccountTypeLabel,
} from "../../utils/icons";

export default function AccountManagerModal({ isOpen, onClose }) {
  const { formatCurrency } = useCurrency();
  const { refreshKey, triggerRefresh } = useDataRefresh();

  const [accounts, setAccounts] = useState([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(false);

  // Create form state
  const [accountName, setAccountName] = useState("");
  const [type, setType] = useState("bank");
  const [balance, setBalance] = useState("");
  const [creating, setCreating] = useState(false);

  // Inline rename state
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await accountService.getAccounts();
      setAccounts(response?.data?.accounts ?? []);
      setTotalBalance(response?.data?.totalBalance ?? 0);
    } catch (error) {
      toast.error(error?.message || "Failed to load accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchAccounts();
    }
  }, [isOpen, refreshKey, fetchAccounts]);

  if (!isOpen) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    const trimmedName = accountName.trim();
    if (!trimmedName) {
      toast.error("Please enter an account name.");
      return;
    }

    const numericBalance = balance === "" ? 0 : Number(balance);
    if (Number.isNaN(numericBalance)) {
      toast.error("Initial balance must be a valid number.");
      return;
    }

    setCreating(true);
    try {
      const response = await accountService.createAccount({
        accountName: trimmedName,
        type,
        balance: numericBalance,
      });
      toast.success(response?.message || "Account created successfully.");
      setAccountName("");
      setBalance("");
      setType("bank");
      await fetchAccounts();
      triggerRefresh();
    } catch (error) {
      toast.error(error?.message || "Failed to create account.");
    } finally {
      setCreating(false);
    }
  };

  const startEditing = (acc) => {
    setEditingId(acc._id);
    setEditingName(acc.accountName);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingName("");
  };

  const handleRename = async (accId) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      toast.error("Account name cannot be empty.");
      return;
    }

    setSavingEdit(true);
    try {
      const response = await accountService.updateAccount(accId, {
        accountName: trimmed,
      });
      toast.success(response?.message || "Account renamed.");
      setEditingId(null);
      setEditingName("");
      await fetchAccounts();
      triggerRefresh();
    } catch (error) {
      toast.error(error?.message || "Failed to rename account.");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-manager-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-dark-navy/10 bg-white shadow-2xl dark:border-white/10 dark:bg-dark-navy">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-dark-navy/10 px-6 py-4 dark:border-white/10">
          <div>
            <h2
              id="account-manager-title"
              className="text-xl font-bold text-dark-navy dark:text-white"
            >
              Manage Accounts
            </h2>
            <p className="text-xs text-deep-blue/70 dark:text-cream/65">
              Create, rename, and track balances across your accounts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account manager"
            className="rounded-xl p-2 text-dark-navy/60 transition-colors hover:bg-cream/60 hover:text-dark-navy dark:text-white/60 dark:hover:bg-deep-blue/60 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Total Balance Banner */}
          <div className="flex items-center justify-between rounded-2xl bg-primary-blue px-5 py-4 text-white shadow-lg shadow-primary-blue/25">
            <div>
              <p className="text-xs font-medium text-cream/85">Total Balance</p>
              <p className="mt-0.5 text-2xl font-bold tracking-tight">
                {formatCurrency(totalBalance)}
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
            </span>
          </div>

          {/* Account List */}
          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wider text-dark-navy/60 uppercase dark:text-cream/65">
              Your Accounts
            </h3>

            {loading ? (
              <div className="flex items-center justify-center py-8 text-deep-blue dark:text-cream/70">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                <span className="text-sm">Loading accounts...</span>
              </div>
            ) : accounts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-dark-navy/20 bg-cream/35 p-6 text-center text-sm text-dark-navy/65 dark:border-white/15 dark:bg-deep-blue/25 dark:text-cream/65">
                No accounts yet. Add your first bank, cash, card, or wallet
                below.
              </div>
            ) : (
              <div className="space-y-2.5">
                {accounts.map((acc) => {
                  const Icon = getAccountIcon(acc.type);
                  const isEditing = editingId === acc._id;

                  return (
                    <div
                      key={acc._id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-dark-navy/8 bg-cream/35 px-4 py-3 transition-colors dark:border-white/10 dark:bg-deep-blue/40"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-blue/12 text-primary-blue dark:bg-primary-blue/35 dark:text-cream">
                          <Icon className="h-5 w-5" />
                        </div>

                        {isEditing ? (
                          <div className="flex flex-1 items-center gap-2">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleRename(acc._id);
                                if (e.key === "Escape") cancelEditing();
                              }}
                              className="w-full rounded-lg border border-primary-blue/40 bg-white px-2.5 py-1.5 text-sm text-dark-navy focus:border-primary-blue focus:outline-none dark:bg-dark-navy dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleRename(acc._id)}
                              disabled={savingEdit}
                              aria-label="Save account name"
                              className="rounded-lg bg-primary-blue p-1.5 text-white hover:bg-deep-blue disabled:opacity-60"
                            >
                              {savingEdit ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditing}
                              aria-label="Cancel rename"
                              className="rounded-lg p-1.5 text-dark-navy/60 hover:bg-white dark:text-white/60 dark:hover:bg-dark-navy"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-dark-navy dark:text-white">
                              {acc.accountName}
                            </p>
                            <p className="text-xs text-deep-blue/65 dark:text-cream/60">
                              {getAccountTypeLabel(acc.type)}
                            </p>
                          </div>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-dark-navy dark:text-white">
                            {formatCurrency(acc.balance)}
                          </span>
                          <button
                            type="button"
                            onClick={() => startEditing(acc)}
                            aria-label={`Rename ${acc.accountName}`}
                            className="rounded-lg p-1.5 text-dark-navy/50 transition-colors hover:bg-white hover:text-primary-blue dark:text-white/50 dark:hover:bg-dark-navy dark:hover:text-cream"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Create Account Form */}
          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-2xl border border-dark-navy/10 bg-white p-4 dark:border-white/10 dark:bg-deep-blue/30"
          >
            <h3 className="text-xs font-semibold tracking-wider text-dark-navy/60 uppercase dark:text-cream/65">
              Create New Account
            </h3>

            {/* Account Type Selector */}
            <div className="grid grid-cols-4 gap-2">
              {ACCOUNT_TYPES.map(({ value, label, icon: Icon }) => {
                const selected = type === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setType(value)}
                    className={[
                      "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-medium transition-all",
                      selected
                        ? "border-primary-blue bg-primary-blue/10 text-primary-blue ring-1 ring-primary-blue dark:border-cream/60 dark:bg-primary-blue/40 dark:text-white"
                        : "border-dark-navy/10 bg-cream/30 text-dark-navy/70 hover:bg-cream/60 dark:border-white/10 dark:bg-dark-navy/40 dark:text-cream/70 dark:hover:bg-dark-navy/70",
                    ].join(" ")}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-account-name"
                  className="mb-1 block text-xs font-medium text-dark-navy dark:text-cream/90"
                >
                  Account Name
                </label>
                <input
                  id="new-account-name"
                  type="text"
                  placeholder="e.g., HDFC Savings"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  disabled={creating}
                  className="w-full rounded-xl border border-dark-navy/15 bg-white px-3.5 py-2.5 text-sm text-dark-navy placeholder:text-dark-navy/40 focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40"
                />
              </div>

              <div>
                <label
                  htmlFor="new-account-balance"
                  className="mb-1 block text-xs font-medium text-dark-navy dark:text-cream/90"
                >
                  Initial Balance
                </label>
                <input
                  id="new-account-balance"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  disabled={creating}
                  className="w-full rounded-xl border border-dark-navy/15 bg-white px-3.5 py-2.5 text-sm text-dark-navy placeholder:text-dark-navy/40 focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-blue px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-blue/25 transition-all hover:bg-deep-blue disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>{creating ? "Creating..." : "Add Account"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
