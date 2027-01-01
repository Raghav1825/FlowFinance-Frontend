import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Loader2,
  Plus,
  TrendingDown,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import categoryService from "../../services/categoryService";
import accountService from "../../services/accountService";
import transactionService from "../../services/transactionService";
import { useCurrency } from "../../hooks/useCurrency";
import { useDataRefresh } from "../../context/DataRefreshContext";
import { getAccountTypeLabel, getCategoryIcon } from "../../utils/icons";

function getTodayDateString() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().split("T")[0];
}

export default function AddTransactionModal({ isOpen, onClose }) {
  const { formatCurrency } = useCurrency();
  const { refreshKey, triggerRefresh, openAccountManager } = useDataRefresh();

  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState("");

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [accounts, setAccounts] = useState([]);

  // Custom category inline form
  const [showCustomCategory, setShowCustomCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const resetForm = useCallback(() => {
    setType("expense");
    setAmount("");
    setCategoryId("");
    setDescription("");
    setDate(getTodayDateString());
    setNotes("");
    setReceiptFile(null);
    setReceiptPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setShowCustomCategory(false);
    setCustomCategoryName("");
  }, []);

  const fetchCategories = useCallback(async (selectedType) => {
    setLoadingCategories(true);
    try {
      const response = await categoryService.getCategories({
        type: selectedType,
      });
      const list = Array.isArray(response?.data) ? response.data : [];
      setCategories(list);
    } catch (error) {
      toast.error(error?.message || "Failed to load categories.");
      setCategories([]);
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  const fetchAccounts = useCallback(async () => {
    try {
      const response = await accountService.getAccounts();
      const list = response?.data?.accounts ?? [];
      setAccounts(list);
      setAccountId((prev) => {
        if (prev && list.some((a) => a._id === prev)) return prev;
        return list[0]?._id || "";
      });
    } catch {
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    fetchAccounts();
  }, [isOpen, refreshKey, fetchAccounts]);

  useEffect(() => {
    if (!isOpen) return;
    setCategoryId("");
    setShowCustomCategory(false);
    fetchCategories(type);
  }, [isOpen, type, fetchCategories]);

  useEffect(() => {
    return () => {
      if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    };
  }, [receiptPreview]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file for the receipt.");
      return;
    }
    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  };

  const clearReceipt = () => {
    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    setReceiptFile(null);
    setReceiptPreview("");
  };

  const handleCreateCustomCategory = async () => {
    const trimmed = customCategoryName.trim();
    if (!trimmed) {
      toast.error("Please enter a category name.");
      return;
    }

    setCreatingCategory(true);
    try {
      const response = await categoryService.createCategory({
        categoryName: trimmed,
        type,
      });
      const created = response?.data;
      toast.success(response?.message || "Category added!");
      setCustomCategoryName("");
      setShowCustomCategory(false);
      await fetchCategories(type);
      if (created?._id) {
        setCategoryId(created._id);
      }
    } catch (error) {
      toast.error(error?.message || "Failed to create category.");
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      toast.error("Please enter a valid positive amount.");
      return;
    }

    if (!categoryId) {
      toast.error("Please select a category.");
      return;
    }

    setSubmitting(true);
    try {
      let payload;
      if (receiptFile) {
        const formData = new FormData();
        formData.append("type", type);
        formData.append("amount", String(numericAmount));
        formData.append("category_id", categoryId);
        if (accountId) formData.append("account_id", accountId);
        if (date) formData.append("date", date);
        if (description.trim())
          formData.append("description", description.trim());
        if (notes.trim()) formData.append("notes", notes.trim());
        formData.append("bill_image", receiptFile);
        payload = formData;
      } else {
        payload = {
          type,
          amount: numericAmount,
          category_id: categoryId,
          ...(accountId ? { account_id: accountId } : {}),
          ...(date ? { date } : {}),
          ...(description.trim() ? { description: description.trim() } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        };
      }

      const response = await transactionService.addTransaction(payload);
      toast.success(
        response?.message ||
          `${type === "expense" ? "Expense" : "Income"} added successfully!`
      );
      triggerRefresh();
      resetForm();
      onClose();
    } catch (error) {
      toast.error(error?.message || "Failed to add transaction.");
    } finally {
      setSubmitting(false);
    }
  };

  const isExpense = type === "expense";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-transaction-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-dark-navy/10 bg-white shadow-2xl dark:border-white/10 dark:bg-dark-navy">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2
            id="add-transaction-title"
            className="text-xl font-bold text-dark-navy dark:text-white"
          >
            Add Transaction
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-dark-navy/60 transition-colors hover:bg-cream/60 hover:text-dark-navy dark:text-white/60 dark:hover:bg-deep-blue/60 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-6 pb-5">
            {/* Expense / Income Toggle Pills */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setType("expense")}
                className={[
                  "flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition-all",
                  isExpense
                    ? "bg-[#e11d2e] text-white shadow-md shadow-[#e11d2e]/30"
                    : "bg-cream/80 text-dark-navy/65 hover:bg-cream dark:bg-deep-blue/50 dark:text-white/65 dark:hover:bg-deep-blue/80",
                ].join(" ")}
              >
                <TrendingDown className="h-4 w-4" />
                <span>Expense</span>
              </button>

              <button
                type="button"
                onClick={() => setType("income")}
                className={[
                  "flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition-all",
                  !isExpense
                    ? "bg-[#16a34a] text-white shadow-md shadow-[#16a34a]/30"
                    : "bg-cream/80 text-dark-navy/65 hover:bg-cream dark:bg-deep-blue/50 dark:text-white/65 dark:hover:bg-deep-blue/80",
                ].join(" ")}
              >
                <TrendingUp className="h-4 w-4" />
                <span>Income</span>
              </button>
            </div>

            {/* Amount + Account */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tx-amount"
                  className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
                >
                  Amount
                </label>
                <input
                  id="tx-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-xl border border-dark-navy/15 bg-white px-4 py-2.5 text-sm text-dark-navy placeholder:text-dark-navy/40 focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-deep-blue/40 dark:text-white dark:placeholder:text-white/40"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="tx-account"
                    className="text-sm font-medium text-dark-navy dark:text-cream/90"
                  >
                    Account
                  </label>
                  <button
                    type="button"
                    onClick={openAccountManager}
                    className="text-xs font-semibold text-primary-blue hover:text-deep-blue dark:text-cream dark:hover:text-white"
                  >
                    Manage
                  </button>
                </div>
                <select
                  id="tx-account"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-xl border border-dark-navy/15 bg-white px-3.5 py-2.5 text-sm text-dark-navy focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
                >
                  <option value="">No account linked</option>
                  {accounts.map((acc) => (
                    <option key={acc._id} value={acc._id}>
                      {acc.accountName} ({getAccountTypeLabel(acc.type)}) —{" "}
                      {formatCurrency(acc.balance)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category Icon Grid */}
            <div>
              <label className="mb-2 block text-sm font-medium text-dark-navy dark:text-cream/90">
                Category
              </label>

              {loadingCategories ? (
                <div className="flex items-center justify-center rounded-2xl bg-cream/40 py-6 text-sm text-deep-blue dark:bg-deep-blue/30 dark:text-cream/70">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading categories...
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {categories.map((cat) => {
                    const Icon = getCategoryIcon(cat.categoryName, cat.icon);
                    const selected = categoryId === cat._id;

                    return (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => setCategoryId(cat._id)}
                        className={[
                          "flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-center transition-all",
                          selected
                            ? "bg-primary-blue/15 text-primary-blue ring-2 ring-primary-blue dark:bg-primary-blue/45 dark:text-white dark:ring-cream"
                            : "bg-cream/80 text-dark-navy hover:bg-cream dark:bg-deep-blue/45 dark:text-white/90 dark:hover:bg-deep-blue/75",
                        ].join(" ")}
                      >
                        <span
                          className={[
                            "flex h-9 w-9 items-center justify-center rounded-full",
                            selected
                              ? "bg-primary-blue text-white"
                              : "bg-white/75 text-dark-navy dark:bg-dark-navy/60 dark:text-cream",
                          ].join(" ")}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <span className="line-clamp-1 text-xs font-medium">
                          {cat.categoryName}
                        </span>
                      </button>
                    );
                  })}

                  {/* Add Custom Category Tile */}
                  <button
                    type="button"
                    onClick={() => setShowCustomCategory((prev) => !prev)}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-primary-blue/45 bg-cream/35 px-2 py-3 text-center text-primary-blue transition-colors hover:bg-cream/70 dark:border-cream/35 dark:bg-deep-blue/25 dark:text-cream dark:hover:bg-deep-blue/50"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-blue/10 dark:bg-white/10">
                      <Plus className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-xs font-medium">Custom</span>
                  </button>
                </div>
              )}

              {/* Inline Custom Category Input */}
              {showCustomCategory && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl border border-dark-navy/10 bg-cream/40 p-2.5 dark:border-white/10 dark:bg-deep-blue/35">
                  <input
                    type="text"
                    placeholder={`New ${type} category name`}
                    value={customCategoryName}
                    onChange={(e) => setCustomCategoryName(e.target.value)}
                    disabled={creatingCategory}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCreateCustomCategory();
                      }
                    }}
                    className="flex-1 rounded-xl border border-dark-navy/15 bg-white px-3 py-2 text-sm text-dark-navy focus:border-primary-blue focus:outline-none dark:border-white/15 dark:bg-dark-navy/70 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleCreateCustomCategory}
                    disabled={creatingCategory}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary-blue px-3.5 py-2 text-xs font-semibold text-white hover:bg-deep-blue disabled:opacity-60"
                  >
                    {creatingCategory && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Add
                  </button>
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="tx-description"
                className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
              >
                Description
              </label>
              <input
                id="tx-description"
                type="text"
                placeholder="What was this for?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={submitting}
                className="w-full rounded-xl border border-dark-navy/15 bg-white px-4 py-2.5 text-sm text-dark-navy placeholder:text-dark-navy/40 focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-deep-blue/40 dark:text-white dark:placeholder:text-white/40"
              />
            </div>

            {/* Date */}
            <div>
              <label
                htmlFor="tx-date"
                className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={submitting}
                className="w-full rounded-xl border border-dark-navy/15 bg-white px-4 py-2.5 text-sm text-dark-navy focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
              />
            </div>

            {/* Notes */}
            <div>
              <label
                htmlFor="tx-notes"
                className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
              >
                Notes (Optional)
              </label>
              <textarea
                id="tx-notes"
                rows={2}
                placeholder="Add any additional notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={submitting}
                className="w-full resize-none rounded-xl border border-dark-navy/15 bg-white px-4 py-2.5 text-sm text-dark-navy placeholder:text-dark-navy/40 focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-deep-blue/40 dark:text-white dark:placeholder:text-white/40"
              />
            </div>

            {/* Receipt Upload (bill_image) */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90">
                Receipt (Optional)
              </label>
              {receiptPreview ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-dark-navy/10 bg-cream/40 p-2.5 dark:border-white/10 dark:bg-deep-blue/35">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={receiptPreview}
                      alt="Receipt preview"
                      className="h-12 w-12 rounded-xl object-cover"
                    />
                    <span className="truncate text-xs font-medium text-dark-navy dark:text-cream">
                      {receiptFile?.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearReceipt}
                    aria-label="Remove receipt"
                    className="rounded-lg p-1.5 text-dark-navy/60 hover:bg-white dark:text-white/60 dark:hover:bg-dark-navy"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-dark-navy/20 bg-cream/30 px-4 py-3 text-sm font-medium text-deep-blue transition-colors hover:bg-cream/60 dark:border-white/20 dark:bg-deep-blue/25 dark:text-cream/80 dark:hover:bg-deep-blue/45">
                  <Upload className="h-4 w-4" />
                  <span>Upload receipt image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Sticky Footer Buttons */}
          <div className="grid grid-cols-2 gap-3 border-t border-dark-navy/10 bg-white px-6 py-4 dark:border-white/10 dark:bg-dark-navy">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-2xl border border-primary-blue/50 px-4 py-2.5 text-sm font-semibold text-primary-blue transition-colors hover:bg-cream/50 disabled:opacity-60 dark:border-white/25 dark:text-cream dark:hover:bg-deep-blue/50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-2xl bg-primary-blue px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-blue/30 transition-all hover:bg-deep-blue disabled:opacity-65"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {submitting
                  ? "Saving..."
                  : isExpense
                    ? "Add Expense"
                    : "Add Income"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
