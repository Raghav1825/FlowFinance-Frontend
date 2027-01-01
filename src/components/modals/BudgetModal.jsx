import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Loader2, X } from "lucide-react";
import budgetService from "../../services/budgetService";
import categoryService from "../../services/categoryService";

const PERIOD_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "weekly", label: "Weekly" },
  { value: "yearly", label: "Yearly" },
];

export default function BudgetModal({ isOpen, onClose, budget = null, onSaved }) {
  const isEditing = Boolean(budget?._id);

  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [period, setPeriod] = useState("monthly");
  const [amountLimit, setAmountLimit] = useState("");
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setCategoryId(budget?.category_id?._id || budget?.category_id || "");
    setPeriod(budget?.period || "monthly");
    setAmountLimit(budget?.amountLimit ? String(budget.amountLimit) : "");

    setLoadingCategories(true);
    categoryService
      .getCategories({ type: "expense" })
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        setCategories(list);
      })
      .catch(() => {
        setCategories([]);
      })
      .finally(() => {
        setLoadingCategories(false);
      });
  }, [isOpen, budget]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericLimit = Number(amountLimit);

    if (!categoryId) {
      toast.error("Please select an expense category.");
      return;
    }

    if (!amountLimit || Number.isNaN(numericLimit) || numericLimit <= 0) {
      toast.error("Please enter a valid positive budget limit.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category_id: categoryId,
        period,
        amountLimit: numericLimit,
      };

      const response = isEditing
        ? await budgetService.updateBudget(budget._id, payload)
        : await budgetService.createBudget(payload);

      toast.success(
        response?.message ||
          (isEditing ? "Budget updated!" : "Budget created!")
      );
      onSaved?.();
      onClose();
    } catch (error) {
      toast.error(error?.message || "Failed to save budget.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-dark-navy/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-dark-navy">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2
              id="budget-modal-title"
              className="text-xl font-bold text-dark-navy dark:text-white"
            >
              {isEditing ? "Edit Budget" : "Set Budget"}
            </h2>
            <p className="text-xs text-deep-blue/70 dark:text-cream/65">
              Set a spending limit per category
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close budget modal"
            className="rounded-xl p-1.5 text-dark-navy/60 hover:bg-cream/60 dark:text-white/60 dark:hover:bg-deep-blue/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category */}
          <div>
            <label
              htmlFor="budget-category"
              className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
            >
              Category
            </label>
            <select
              id="budget-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={loadingCategories || submitting}
              className="w-full rounded-xl border border-dark-navy/15 bg-white px-3.5 py-2.5 text-sm text-dark-navy focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-deep-blue/40 dark:text-white"
            >
              <option value="">
                {loadingCategories ? "Loading..." : "Select expense category"}
              </option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.categoryName}
                </option>
              ))}
            </select>
          </div>

          {/* Period Pills */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90">
              Period
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPeriod(opt.value)}
                  className={[
                    "rounded-xl py-2 text-xs font-semibold transition-all",
                    period === opt.value
                      ? "bg-primary-blue text-white shadow-md shadow-primary-blue/25"
                      : "bg-cream/70 text-dark-navy/75 hover:bg-cream dark:bg-deep-blue/40 dark:text-cream/75 dark:hover:bg-deep-blue/70",
                  ].join(" ")}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Amount Limit */}
          <div>
            <label
              htmlFor="budget-limit"
              className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
            >
              Amount Limit
            </label>
            <input
              id="budget-limit"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="500.00"
              value={amountLimit}
              onChange={(e) => setAmountLimit(e.target.value)}
              disabled={submitting}
              className="w-full rounded-xl border border-dark-navy/15 bg-white px-4 py-2.5 text-sm text-dark-navy placeholder:text-dark-navy/40 focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none dark:border-white/15 dark:bg-deep-blue/40 dark:text-white dark:placeholder:text-white/40"
            />
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-primary-blue/40 px-4 py-2.5 text-sm font-semibold text-primary-blue hover:bg-cream/50 dark:border-white/25 dark:text-cream dark:hover:bg-deep-blue/50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary-blue px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-blue/25 hover:bg-deep-blue disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {submitting
                  ? "Saving..."
                  : isEditing
                    ? "Save Changes"
                    : "Save Budget"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
