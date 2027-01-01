import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Search,
  TrendingUp,
  TrendingDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Upload,
  X,
  Loader2,
  RotateCcw,
} from "lucide-react";
import transactionService from "../services/transactionService";
import categoryService from "../services/categoryService";
import accountService from "../services/accountService";
import { useCurrency } from "../hooks/useCurrency";
import { useDataRefresh } from "../context/DataRefreshContext";
import { getCategoryIcon } from "../utils/icons";

const PAGE_LIMIT = 20;

export default function TransactionsPage() {
  const { formatCurrency, formatDate } = useCurrency();
  const { refreshKey, triggerRefresh } = useDataRefresh();

  // Filter & search state
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  // Reference data
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);

  // Transactions data
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    totalCount: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [slotSummary, setSlotSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [selectedTx, setSelectedTx] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [deletingTx, setDeletingTx] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [editingTx, setEditingTx] = useState(null);
  const [editForm, setEditForm] = useState({
    type: "expense",
    amount: "",
    category_id: "",
    account_id: "",
    date: "",
    description: "",
    notes: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Debounce search text (~350ms) so API isn't called on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load categories & accounts once (and refresh when accounts change)
  useEffect(() => {
    Promise.allSettled([
      categoryService.getCategories(),
      accountService.getAccounts(),
    ]).then(([catRes, accRes]) => {
      if (catRes.status === "fulfilled") {
        setCategories(Array.isArray(catRes.value?.data) ? catRes.value.data : []);
      }
      if (accRes.status === "fulfilled") {
        setAccounts(accRes.value?.data?.accounts ?? []);
      }
    });
  }, [refreshKey]);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: PAGE_LIMIT,
        sortBy: "date",
        sortOrder: "desc",
      };
      if (typeFilter !== "all") params.type = typeFilter;
      if (categoryFilter !== "all") params.category_id = categoryFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (debouncedSearch) params.search = debouncedSearch;

      const response = await transactionService.getTransactions(params);
      setTransactions(response?.data?.transactions ?? []);
      setPagination(
        response?.data?.pagination ?? {
          page: 1,
          limit: PAGE_LIMIT,
          totalCount: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        }
      );

      // When both startDate and endDate are chosen, fetch slot summary
      if (startDate && endDate && startDate <= endDate) {
        try {
          const slotParams = { startDate, endDate };
          if (typeFilter !== "all") slotParams.type = typeFilter;
          if (categoryFilter !== "all") slotParams.category_id = categoryFilter;
          const slotRes =
            await transactionService.getTransactionsInSlot(slotParams);
          setSlotSummary(slotRes?.data?.summary ?? null);
        } catch {
          setSlotSummary(null);
        }
      } else {
        setSlotSummary(null);
      }
    } catch (error) {
      toast.error(error?.message || "Failed to load transactions.");
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, categoryFilter, startDate, endDate, debouncedSearch]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions, refreshKey]);

  // Client-side account filter (backend getTransactions does not filter by account_id yet)
  const visibleTransactions = useMemo(() => {
    if (accountFilter === "all") return transactions;
    return transactions.filter((tx) => {
      const txAccId =
        typeof tx.account_id === "object" ? tx.account_id?._id : tx.account_id;
      return String(txAccId || "") === accountFilter;
    });
  }, [transactions, accountFilter]);

  // Group transactions by date string for the FlowFinance day-header layout
  const groupedTransactions = useMemo(() => {
    const groups = new Map();
    visibleTransactions.forEach((tx) => {
      const dateKey = tx.date ? new Date(tx.date).toDateString() : "Unknown";
      if (!groups.has(dateKey)) {
        groups.set(dateKey, {
          date: tx.date,
          items: [],
          dayNet: 0,
        });
      }
      const group = groups.get(dateKey);
      group.items.push(tx);
      if (tx.type === "income") group.dayNet += Number(tx.amount) || 0;
      else if (tx.type === "expense") group.dayNet -= Number(tx.amount) || 0;
    });
    return Array.from(groups.values());
  }, [visibleTransactions]);

  const hasActiveFilters =
    Boolean(searchInput) ||
    typeFilter !== "all" ||
    categoryFilter !== "all" ||
    accountFilter !== "all" ||
    Boolean(startDate) ||
    Boolean(endDate);

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setTypeFilter("all");
    setCategoryFilter("all");
    setAccountFilter("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const openDetailsModal = async (tx) => {
    setSelectedTx(tx);
    setLoadingDetail(true);
    try {
      const response = await transactionService.getTransactionById(tx._id);
      if (response?.data) {
        setSelectedTx(response.data);
      }
    } catch {
      // Keep the already-loaded list data visible if detail fetch fails
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleUploadReceipt = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selectedTx) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }

    setReceiptBusy(true);
    try {
      const formData = new FormData();
      formData.append("bill_image", file);
      const response = await transactionService.uploadReceipt(
        selectedTx._id,
        formData
      );
      const updated = response?.data;
      toast.success(response?.message || "Receipt uploaded!");
      setSelectedTx((prev) =>
        prev
          ? {
              ...prev,
              bill_image: updated?.bill_image ?? prev.bill_image,
            }
          : prev
      );
      triggerRefresh();
    } catch (error) {
      toast.error(error?.message || "Failed to upload receipt.");
    } finally {
      setReceiptBusy(false);
    }
  };

  const handleDeleteReceipt = async () => {
    if (!selectedTx) return;
    setReceiptBusy(true);
    try {
      const response = await transactionService.deleteReceipt(selectedTx._id);
      toast.success(response?.message || "Receipt deleted!");
      setSelectedTx((prev) => (prev ? { ...prev, bill_image: undefined } : prev));
      triggerRefresh();
    } catch (error) {
      toast.error(error?.message || "Failed to delete receipt.");
    } finally {
      setReceiptBusy(false);
    }
  };

  const openEditModal = (tx) => {
    const formattedDate = tx.date
      ? new Date(tx.date).toISOString().split("T")[0]
      : "";
    setEditingTx(tx);
    setEditForm({
      type: tx.type || "expense",
      amount: String(tx.amount ?? ""),
      category_id: tx.category_id?._id || tx.category_id || "",
      account_id:
        typeof tx.account_id === "object"
          ? tx.account_id?._id || ""
          : tx.account_id || "",
      date: formattedDate,
      description: tx.description || "",
      notes: tx.notes || "",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingTx) return;
    const numericAmount = Number(editForm.amount);
    if (!editForm.amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      toast.error("Amount must be a positive number.");
      return;
    }

    setSavingEdit(true);
    try {
      const response = await transactionService.updateTransaction(
        editingTx._id,
        {
          type: editForm.type,
          amount: numericAmount,
          category_id: editForm.category_id,
          account_id: editForm.account_id || null,
          date: editForm.date || undefined,
          description: editForm.description,
          notes: editForm.notes,
        }
      );
      toast.success(response?.message || "Transaction updated!");
      setEditingTx(null);
      triggerRefresh();
    } catch (error) {
      toast.error(error?.message || "Failed to update transaction.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setDeleting(true);
    try {
      const response = await transactionService.deleteTransaction(deletingTx._id);
      toast.success(response?.message || "Transaction deleted!");
      setDeletingTx(null);
      triggerRefresh();
    } catch (error) {
      toast.error(error?.message || "Failed to delete transaction.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-dark-navy dark:text-white">
          Transactions
        </h1>
        <p className="mt-1 text-sm text-deep-blue/75 dark:text-cream/70">
          View and manage all your financial activities
        </p>
      </div>

      {/* Search & Filters Card */}
      <div className="space-y-4 rounded-3xl border border-dark-navy/5 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
        {/* Top Row: Search + Type Pills */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-dark-navy/40 dark:text-white/45" />
            <input
              type="text"
              placeholder="Search transactions by description or notes..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full rounded-2xl border border-dark-navy/10 bg-cream/35 py-2.5 pr-4 pl-10 text-sm text-dark-navy placeholder:text-dark-navy/45 focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-dark-navy/55 dark:text-white dark:placeholder:text-white/45"
            />
          </div>

          <div className="flex items-center gap-2">
            {[
              { value: "all", label: "All", icon: null },
              { value: "income", label: "Income", icon: TrendingUp },
              { value: "expense", label: "Expense", icon: TrendingDown },
            ].map(({ value, label, icon: Icon }) => {
              const active = typeFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setTypeFilter(value);
                    setPage(1);
                  }}
                  className={[
                    "inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-sm font-semibold transition-all",
                    active
                      ? "bg-primary-blue text-white shadow-md shadow-primary-blue/25"
                      : "border border-dark-navy/12 bg-white text-dark-navy/75 hover:bg-cream/60 dark:border-white/15 dark:bg-dark-navy/45 dark:text-cream/80 dark:hover:bg-dark-navy/75",
                  ].join(" ")}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Second Row: Category, Account, Start Date, End Date */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-dark-navy/12 bg-white px-3.5 py-2 text-sm text-dark-navy focus:border-primary-blue focus:outline-none dark:border-white/15 dark:bg-dark-navy/55 dark:text-white"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.categoryName} ({cat.type})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by account"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="rounded-xl border border-dark-navy/12 bg-white px-3.5 py-2 text-sm text-dark-navy focus:border-primary-blue focus:outline-none dark:border-white/15 dark:bg-dark-navy/55 dark:text-white"
          >
            <option value="all">All Accounts</option>
            {accounts.map((acc) => (
              <option key={acc._id} value={acc._id}>
                {acc.accountName}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <label
              htmlFor="tx-filter-start"
              className="shrink-0 text-xs font-medium text-dark-navy/60 dark:text-cream/70"
            >
              From
            </label>
            <input
              id="tx-filter-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-dark-navy/12 bg-white px-3 py-2 text-sm text-dark-navy focus:border-primary-blue focus:outline-none dark:border-white/15 dark:bg-dark-navy/55 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="tx-filter-end"
              className="shrink-0 text-xs font-medium text-dark-navy/60 dark:text-cream/70"
            >
              To
            </label>
            <input
              id="tx-filter-end"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-dark-navy/12 bg-white px-3 py-2 text-sm text-dark-navy focus:border-primary-blue focus:outline-none dark:border-white/15 dark:bg-dark-navy/55 dark:text-white"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-dark-navy/60 dark:text-cream/65">
              Showing {visibleTransactions.length} transaction
              {visibleTransactions.length === 1 ? "" : "s"} on this page
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-primary-blue hover:text-deep-blue dark:text-cream dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Period Summary (shown when both From & To dates are selected) */}
      {slotSummary && (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-primary-blue/15 bg-white p-4 shadow-sm sm:grid-cols-3 dark:border-white/10 dark:bg-deep-blue/40">
          <div>
            <p className="text-xs text-dark-navy/60 dark:text-cream/65">
              Period Income
            </p>
            <p className="text-lg font-bold text-[#16a34a]">
              {formatCurrency(slotSummary.totalIncome)}
            </p>
          </div>
          <div>
            <p className="text-xs text-dark-navy/60 dark:text-cream/65">
              Period Expenses
            </p>
            <p className="text-lg font-bold text-[#dc2626]">
              {formatCurrency(slotSummary.totalExpense)}
            </p>
          </div>
          <div>
            <p className="text-xs text-dark-navy/60 dark:text-cream/65">
              Period Net ({slotSummary.totalCount} items)
            </p>
            <p className="text-lg font-bold text-dark-navy dark:text-white">
              {slotSummary.netBalance >= 0 ? "+" : ""}
              {formatCurrency(slotSummary.netBalance)}
            </p>
          </div>
        </div>
      )}

      {/* Transactions List Grouped by Date */}
      {loading ? (
        <div className="flex items-center justify-center rounded-3xl bg-white py-16 text-deep-blue shadow-sm dark:bg-deep-blue/45 dark:text-cream">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          <span className="text-sm font-medium">Loading transactions...</span>
        </div>
      ) : groupedTransactions.length === 0 ? (
        <div className="rounded-3xl border border-dark-navy/5 bg-white p-12 text-center shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <p className="text-sm font-medium text-dark-navy/70 dark:text-cream/80">
            No transactions match your current filters.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedTransactions.map((group) => {
            const netPositive = group.dayNet >= 0;
            return (
              <div key={group.date} className="space-y-2.5">
                {/* Date Header */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-dark-navy dark:text-white">
                    <Calendar className="h-4 w-4 text-deep-blue/70 dark:text-cream/70" />
                    <span>{formatDate(group.date)}</span>
                  </div>
                  <span
                    className={[
                      "rounded-full px-2.5 py-0.5 text-xs font-bold",
                      netPositive
                        ? "bg-[#16a34a]/15 text-[#16a34a]"
                        : "bg-[#dc2626]/15 text-[#dc2626]",
                    ].join(" ")}
                  >
                    {netPositive ? "+" : "-"}
                    {formatCurrency(Math.abs(group.dayNet))}
                  </span>
                </div>

                {/* Transactions for that Day */}
                <div className="space-y-2.5">
                  {group.items.map((tx) => {
                    const isIncome = tx.type === "income";
                    const cat = tx.category_id;
                    const catName = cat?.categoryName || tx.type;
                    const Icon = getCategoryIcon(catName, cat?.icon);

                    return (
                      <div
                        key={tx._id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openDetailsModal(tx)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openDetailsModal(tx);
                          }
                        }}
                        className="flex cursor-pointer flex-wrap items-center justify-between gap-4 rounded-2xl border border-dark-navy/5 bg-white px-5 py-4 shadow-sm transition-all hover:border-primary-blue/25 hover:shadow-md dark:border-white/10 dark:bg-deep-blue/45 dark:hover:border-cream/25"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream/75 text-deep-blue dark:bg-dark-navy/70 dark:text-cream">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-dark-navy dark:text-white">
                              {tx.description || catName}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-cream/70 px-2 py-0.5 text-[11px] font-medium text-deep-blue dark:bg-dark-navy/60 dark:text-cream/85">
                                {catName}
                              </span>
                              {tx.notes && (
                                <span className="truncate text-xs text-dark-navy/55 dark:text-cream/60">
                                  {tx.notes}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={[
                              "text-base font-bold",
                              isIncome ? "text-[#16a34a]" : "text-[#dc2626]",
                            ].join(" ")}
                          >
                            {isIncome ? "+" : "-"}
                            {formatCurrency(tx.amount)}
                          </span>

                          <div className="flex items-center gap-1">
                            {tx.bill_image && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setReceiptUrl(tx.bill_image);
                                }}
                                aria-label="View receipt"
                                title="View receipt"
                                className="rounded-lg p-1.5 text-dark-navy/55 hover:bg-cream/60 hover:text-primary-blue dark:text-white/60 dark:hover:bg-dark-navy"
                              >
                                <ImageIcon className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(tx);
                              }}
                              aria-label="Edit transaction"
                              title="Edit"
                              className="rounded-lg p-1.5 text-dark-navy/55 hover:bg-cream/60 hover:text-primary-blue dark:text-white/60 dark:hover:bg-dark-navy"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingTx(tx);
                              }}
                              aria-label="Delete transaction"
                              title="Delete"
                              className="rounded-lg p-1.5 text-dark-navy/55 hover:bg-red-50 hover:text-[#dc2626] dark:text-white/60 dark:hover:bg-red-500/20"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-dark-navy/5 bg-white px-5 py-3 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <p className="text-xs text-dark-navy/65 dark:text-cream/70">
            Page {pagination.page} of {pagination.totalPages} (
            {pagination.totalCount} total)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-dark-navy/12 px-3 py-1.5 text-xs font-semibold text-dark-navy disabled:opacity-40 dark:border-white/15 dark:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-dark-navy/12 px-3 py-1.5 text-xs font-semibold text-dark-navy disabled:opacity-40 dark:border-white/15 dark:text-white"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Transaction Details Modal */}
      {selectedTx && (() => {
        const isIncome = selectedTx.type === "income";
        const cat = selectedTx.category_id;
        const catName = cat?.categoryName || selectedTx.type;
        const Icon = getCategoryIcon(catName, cat?.icon);
        const accountName =
          typeof selectedTx.account_id === "object"
            ? selectedTx.account_id?.accountName
            : accounts.find((a) => a._id === selectedTx.account_id)?.accountName;
        const toAccountName =
          typeof selectedTx.toAccount_id === "object"
            ? selectedTx.toAccount_id?.accountName
            : null;
        const goalName =
          typeof selectedTx.goal_id === "object"
            ? selectedTx.goal_id?.goalName
            : null;
        const paidByName =
          typeof selectedTx.paidBy === "object"
            ? selectedTx.paidBy?.fullName || selectedTx.paidBy?.email
            : null;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/60 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedTx(null)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-dark-navy/10 bg-white shadow-2xl dark:border-white/10 dark:bg-dark-navy"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-dark-navy/10 px-6 py-5 dark:border-white/10">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cream text-deep-blue dark:bg-deep-blue/60 dark:text-cream">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-dark-navy dark:text-white">
                      {selectedTx.description || catName}
                    </h2>
                    <p className="text-xs capitalize text-dark-navy/60 dark:text-cream/65">
                      {selectedTx.type} • {catName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  aria-label="Close transaction details"
                  className="rounded-xl p-1.5 text-dark-navy/60 hover:bg-cream/60 dark:text-white/60 dark:hover:bg-deep-blue/60"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {/* Amount */}
                <div className="flex items-center justify-between rounded-2xl bg-cream/50 px-5 py-4 dark:bg-deep-blue/45">
                  <span className="text-xs font-medium text-dark-navy/65 dark:text-cream/70">
                    Amount
                  </span>
                  <span
                    className={[
                      "text-2xl font-bold",
                      isIncome ? "text-[#16a34a]" : "text-[#dc2626]",
                    ].join(" ")}
                  >
                    {isIncome ? "+" : "-"}
                    {formatCurrency(selectedTx.amount)}
                  </span>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-dark-navy/8 p-3.5 dark:border-white/10">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                      Date
                    </p>
                    <p className="mt-1 text-sm font-semibold text-dark-navy dark:text-white">
                      {formatDate(selectedTx.date)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-dark-navy/8 p-3.5 dark:border-white/10">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                      Category
                    </p>
                    <p className="mt-1 text-sm font-semibold text-dark-navy dark:text-white">
                      {catName}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-dark-navy/8 p-3.5 dark:border-white/10">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                      Account
                    </p>
                    <p className="mt-1 text-sm font-semibold text-dark-navy dark:text-white">
                      {accountName || (loadingDetail ? "Loading..." : "Not linked")}
                    </p>
                  </div>

                  {toAccountName && (
                    <div className="rounded-2xl border border-dark-navy/8 p-3.5 dark:border-white/10">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                        To Account
                      </p>
                      <p className="mt-1 text-sm font-semibold text-dark-navy dark:text-white">
                        {toAccountName}
                      </p>
                    </div>
                  )}

                  {goalName && (
                    <div className="rounded-2xl border border-dark-navy/8 p-3.5 dark:border-white/10">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                        Linked Goal
                      </p>
                      <p className="mt-1 text-sm font-semibold text-dark-navy dark:text-white">
                        {goalName}
                      </p>
                    </div>
                  )}

                  {paidByName && (
                    <div className="rounded-2xl border border-dark-navy/8 p-3.5 dark:border-white/10">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                        Paid By
                      </p>
                      <p className="mt-1 text-sm font-semibold text-dark-navy dark:text-white">
                        {paidByName}
                      </p>
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div className="rounded-2xl border border-dark-navy/8 p-3.5 dark:border-white/10">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                    Notes
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-dark-navy/85 dark:text-cream/85">
                    {selectedTx.notes || "No notes added."}
                  </p>
                </div>

                {/* Split Breakdown (if shared/trip expense) */}
                {Array.isArray(selectedTx.splits) && selectedTx.splits.length > 0 && (
                  <div className="rounded-2xl border border-dark-navy/8 p-3.5 dark:border-white/10">
                    <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                      Split Details ({selectedTx.splitType || "SPLIT"})
                    </p>
                    <div className="space-y-1.5">
                      {selectedTx.splits.map((s, idx) => (
                        <div
                          key={s._id || idx}
                          className="flex items-center justify-between text-sm"
                        >
                          <span className="text-dark-navy/80 dark:text-cream/80">
                            {s.user_id?.fullName || s.user_id?.email || "Member"}
                          </span>
                          <span className="font-semibold text-dark-navy dark:text-white">
                            {formatCurrency(s.amountOwed)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Receipt Image */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-dark-navy/50 dark:text-cream/55">
                      Receipt Image
                    </p>
                    {selectedTx.bill_image && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setReceiptUrl(selectedTx.bill_image)}
                          className="text-xs font-semibold text-primary-blue hover:text-deep-blue dark:text-cream"
                        >
                          Open full size
                        </button>
                        <button
                          type="button"
                          disabled={receiptBusy}
                          onClick={handleDeleteReceipt}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#dc2626] hover:text-red-700 disabled:opacity-50"
                        >
                          {receiptBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  {selectedTx.bill_image ? (
                    <button
                      type="button"
                      onClick={() => setReceiptUrl(selectedTx.bill_image)}
                      className="block w-full overflow-hidden rounded-2xl border border-dark-navy/10 bg-cream/30 dark:border-white/10 dark:bg-deep-blue/30"
                    >
                      <img
                        src={selectedTx.bill_image}
                        alt="Transaction receipt"
                        className="max-h-64 w-full object-contain"
                      />
                    </button>
                  ) : (
                    <label
                      className={[
                        "flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-primary-blue/35 bg-cream/30 px-4 py-4 text-sm font-semibold text-primary-blue transition-colors hover:bg-cream/60 dark:border-cream/30 dark:bg-deep-blue/30 dark:text-cream dark:hover:bg-deep-blue/55",
                        receiptBusy ? "pointer-events-none opacity-60" : "",
                      ].join(" ")}
                    >
                      {receiptBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Uploading receipt...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4" />
                          <span>Add Receipt Image</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={receiptBusy}
                        onChange={handleUploadReceipt}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="grid grid-cols-2 gap-3 border-t border-dark-navy/10 px-6 py-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    const tx = selectedTx;
                    setSelectedTx(null);
                    openEditModal(tx);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary-blue/40 px-4 py-2.5 text-sm font-semibold text-primary-blue hover:bg-cream/50 dark:border-white/25 dark:text-cream dark:hover:bg-deep-blue/50"
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tx = selectedTx;
                    setSelectedTx(null);
                    setDeletingTx(tx);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#dc2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Receipt Preview Modal */}
      {receiptUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/75 p-4 backdrop-blur-xs"
          onClick={() => setReceiptUrl("")}
        >
          <div
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-3xl bg-white p-3 shadow-2xl dark:bg-dark-navy"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setReceiptUrl("")}
              aria-label="Close receipt preview"
              className="absolute top-3 right-3 rounded-full bg-dark-navy/70 p-2 text-white hover:bg-dark-navy"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={receiptUrl}
              alt="Transaction receipt"
              className="max-h-[82vh] w-auto rounded-2xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {editingTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-dark-navy/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-dark-navy">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-dark-navy dark:text-white">
                Edit Transaction
              </h2>
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="rounded-xl p-1.5 text-dark-navy/60 hover:bg-cream/60 dark:text-white/60 dark:hover:bg-deep-blue/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editForm.type}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, type: e.target.value }))
                  }
                  className="rounded-xl border border-dark-navy/15 bg-white px-3 py-2 text-sm text-dark-navy dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>

                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={editForm.amount}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, amount: e.target.value }))
                  }
                  placeholder="Amount"
                  className="rounded-xl border border-dark-navy/15 bg-white px-3 py-2 text-sm text-dark-navy dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
                />
              </div>

              <select
                value={editForm.category_id}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    category_id: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-dark-navy/15 bg-white px-3 py-2 text-sm text-dark-navy dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
              >
                {categories
                  .filter((c) => c.type === editForm.type)
                  .map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.categoryName}
                    </option>
                  ))}
              </select>

              <select
                value={editForm.account_id}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    account_id: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-dark-navy/15 bg-white px-3 py-2 text-sm text-dark-navy dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
              >
                <option value="">No account linked</option>
                {accounts.map((acc) => (
                  <option key={acc._id} value={acc._id}>
                    {acc.accountName}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Description"
                className="w-full rounded-xl border border-dark-navy/15 bg-white px-3 py-2 text-sm text-dark-navy dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
              />

              <input
                type="date"
                value={editForm.date}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-full rounded-xl border border-dark-navy/15 bg-white px-3 py-2 text-sm text-dark-navy dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
              />

              <textarea
                rows={2}
                value={editForm.notes}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Notes (optional)"
                className="w-full resize-none rounded-xl border border-dark-navy/15 bg-white px-3 py-2 text-sm text-dark-navy dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
              />

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="rounded-xl border border-primary-blue/40 px-4 py-2 text-sm font-semibold text-primary-blue dark:border-white/25 dark:text-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex items-center justify-center gap-2 rounded-xl bg-primary-blue px-4 py-2 text-sm font-semibold text-white hover:bg-deep-blue disabled:opacity-60"
                >
                  {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl border border-dark-navy/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-dark-navy">
            <h2 className="text-lg font-bold text-dark-navy dark:text-white">
              Delete Transaction?
            </h2>
            <p className="mt-2 text-sm text-dark-navy/70 dark:text-cream/75">
              This will permanently remove{" "}
              <span className="font-semibold">
                {deletingTx.description ||
                  deletingTx.category_id?.categoryName ||
                  "this transaction"}
              </span>{" "}
              ({formatCurrency(deletingTx.amount)}) and adjust your linked
              account balance.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeletingTx(null)}
                disabled={deleting}
                className="rounded-xl border border-dark-navy/15 px-4 py-2 text-sm font-semibold text-dark-navy dark:border-white/20 dark:text-cream"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#dc2626] px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
