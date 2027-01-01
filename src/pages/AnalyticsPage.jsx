import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Calendar,
  TrendingDown,
  TrendingUp,
  Plus,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import transactionService from "../services/transactionService";
import budgetService from "../services/budgetService";
import BudgetModal from "../components/modals/BudgetModal";
import { useCurrency } from "../hooks/useCurrency";
import { useDataRefresh } from "../context/DataRefreshContext";
import { useTheme } from "../context/ThemeContext";
import { getCategoryIcon } from "../utils/icons";

const MONTHS_COUNT = 6;

function getLastSixMonthsWindow() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (MONTHS_COUNT - 1), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const toDateStr = (d) => {
    const offset = d.getTimezoneOffset();
    return new Date(d.getTime() - offset * 60 * 1000)
      .toISOString()
      .split("T")[0];
  };

  const buckets = [];
  for (let i = MONTHS_COUNT - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("en-US", { month: "short" });
    buckets.push({ key, label, income: 0, expenses: 0, net: 0 });
  }

  return {
    startDate: toDateStr(start),
    endDate: toDateStr(end),
    buckets,
  };
}

export default function AnalyticsPage() {
  const { formatCurrency } = useCurrency();
  const { refreshKey, triggerRefresh } = useDataRefresh();
  const { isDark } = useTheme();

  const [loading, setLoading] = useState(true);
  const [trendData, setTrendData] = useState([]);
  const [totals, setTotals] = useState({
    totalIncome: 0,
    totalExpense: 0,
    avgMonthlyIncome: 0,
    avgMonthlyExpense: 0,
  });
  const [budgets, setBudgets] = useState([]);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    const { startDate, endDate, buckets } = getLastSixMonthsWindow();

    const [slotRes, budgetsRes] = await Promise.allSettled([
      transactionService.getTransactionsInSlot({ startDate, endDate }),
      budgetService.getBudgets(),
    ]);

    if (slotRes.status === "fulfilled") {
      const transactions = slotRes.value?.data?.transactions ?? [];
      const bucketMap = new Map(buckets.map((b) => [b.key, { ...b }]));

      let totalIncome = 0;
      let totalExpense = 0;

      transactions.forEach((tx) => {
        const d = new Date(tx.date);
        if (Number.isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const bucket = bucketMap.get(key);
        const amt = Number(tx.amount) || 0;

        if (tx.type === "income") {
          totalIncome += amt;
          if (bucket) bucket.income += amt;
        } else if (tx.type === "expense") {
          totalExpense += amt;
          if (bucket) bucket.expenses += amt;
        }
      });

      const finalized = Array.from(bucketMap.values()).map((b) => ({
        month: b.label,
        income: Math.round(b.income * 100) / 100,
        expenses: Math.round(b.expenses * 100) / 100,
        net: Math.round((b.income - b.expenses) * 100) / 100,
      }));

      setTrendData(finalized);
      setTotals({
        totalIncome,
        totalExpense,
        avgMonthlyIncome: totalIncome / MONTHS_COUNT,
        avgMonthlyExpense: totalExpense / MONTHS_COUNT,
      });
    }

    if (budgetsRes.status === "fulfilled") {
      setBudgets(Array.isArray(budgetsRes.value?.data) ? budgetsRes.value.data : []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, refreshKey]);

  const budgetChartData = useMemo(
    () =>
      budgets.map((b) => ({
        name: b.category_id?.categoryName || "Category",
        spent: Math.round((Number(b.spentAmount) || 0) * 100) / 100,
        limit: Math.round((Number(b.amountLimit) || 0) * 100) / 100,
      })),
    [budgets]
  );

  const handleOpenCreateBudget = () => {
    setEditingBudget(null);
    setBudgetModalOpen(true);
  };

  const handleOpenEditBudget = (budget) => {
    setEditingBudget(budget);
    setBudgetModalOpen(true);
  };

  const handleDeleteBudget = async (budgetId) => {
    setDeletingId(budgetId);
    try {
      const res = await budgetService.deleteBudget(budgetId);
      toast.success(res?.message || "Budget deleted.");
      triggerRefresh();
    } catch (error) {
      toast.error(error?.message || "Failed to delete budget.");
    } finally {
      setDeletingId(null);
    }
  };

  const axisColor = isDark ? "rgba(255,255,255,0.68)" : "#475569";
  const gridColor = isDark ? "rgba(255,255,255,0.1)" : "#e2e8f0";
  const netStroke = isDark ? "#818cf8" : "#261FB3";
  const limitBarFill = isDark ? "rgba(251,228,214,0.45)" : "#e2d5cc";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-dark-navy dark:text-white">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-deep-blue/75 dark:text-cream/70">
            Deep dive into your financial patterns
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateBudget}
          className="inline-flex items-center gap-2 rounded-2xl bg-primary-blue px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-blue/25 transition-all hover:bg-deep-blue"
        >
          <Plus className="h-4 w-4" />
          <span>Set Budget</span>
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-dark-navy/5 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-blue/10 text-primary-blue dark:bg-primary-blue/35 dark:text-cream">
              <Calendar className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-medium text-dark-navy/60 dark:text-cream/70">
              Avg Monthly Income
            </p>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#16a34a]">
            {loading ? "—" : formatCurrency(totals.avgMonthlyIncome)}
          </p>
        </div>

        <div className="rounded-3xl border border-dark-navy/5 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#dc2626]/12 text-[#dc2626]">
              <TrendingDown className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-medium text-dark-navy/60 dark:text-cream/70">
              Avg Monthly Expense
            </p>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#dc2626]">
            {loading ? "—" : formatCurrency(totals.avgMonthlyExpense)}
          </p>
        </div>

        <div className="rounded-3xl border border-dark-navy/5 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16a34a]/12 text-[#16a34a]">
              <TrendingUp className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-medium text-dark-navy/60 dark:text-cream/70">
              Total Income (6 mo)
            </p>
          </div>
          <p className="mt-3 text-2xl font-bold text-dark-navy dark:text-white">
            {loading ? "—" : formatCurrency(totals.totalIncome)}
          </p>
        </div>

        <div className="rounded-3xl border border-dark-navy/5 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <TrendingDown className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-medium text-dark-navy/60 dark:text-cream/70">
              Total Expenses (6 mo)
            </p>
          </div>
          <p className="mt-3 text-2xl font-bold text-dark-navy dark:text-white">
            {loading ? "—" : formatCurrency(totals.totalExpense)}
          </p>
        </div>
      </div>

      {/* 6-Month Multi-Line Trend Chart */}
      <div className="rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
        <h2 className="mb-4 text-base font-bold text-dark-navy dark:text-white">
          6-Month Trend
        </h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={trendData}
              margin={{ top: 8, right: 16, left: 4, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis
                dataKey="month"
                tick={{ fill: axisColor, fontSize: 12 }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: axisColor, fontSize: 12 }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
                width={56}
              />
              <Tooltip
                formatter={(value, name) => [formatCurrency(value), name]}
                contentStyle={{
                  borderRadius: "14px",
                  border: "none",
                  backgroundColor: isDark ? "#0C0950" : "#FFFFFF",
                  color: isDark ? "#FFFFFF" : "#0C0950",
                  boxShadow: "0 10px 25px rgba(12,9,80,0.15)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              <Line
                type="monotone"
                dataKey="income"
                name="Income"
                stroke="#16a34a"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke="#dc2626"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="net"
                name="Net"
                stroke={netStroke}
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Spending vs Budget by Category (Horizontal Bar Chart) */}
      <div className="rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-dark-navy dark:text-white">
            Spending vs Budget by Category
          </h2>
          <button
            type="button"
            onClick={handleOpenCreateBudget}
            className="text-xs font-semibold text-primary-blue hover:text-deep-blue dark:text-cream dark:hover:text-white"
          >
            + Add Category Budget
          </button>
        </div>

        {budgetChartData.length === 0 ? (
          <div className="flex h-52 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-dark-navy/60 dark:text-cream/65">
              No category budgets yet. Set a Monthly or Weekly limit to compare
              spending here.
            </p>
            <button
              type="button"
              onClick={handleOpenCreateBudget}
              className="rounded-xl bg-primary-blue px-4 py-2 text-xs font-semibold text-white hover:bg-deep-blue"
            >
              Set First Budget
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div
              className="w-full"
              style={{ height: Math.max(240, budgetChartData.length * 64) }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={budgetChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 10, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis
                    type="number"
                    tick={{ fill: axisColor, fontSize: 12 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fill: axisColor, fontSize: 12 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value, name) => [formatCurrency(value), name]}
                    contentStyle={{
                      borderRadius: "14px",
                      border: "none",
                      backgroundColor: isDark ? "#0C0950" : "#FFFFFF",
                      color: isDark ? "#FFFFFF" : "#0C0950",
                      boxShadow: "0 10px 25px rgba(12,9,80,0.15)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="spent"
                    name="Spent"
                    fill="#261FB3"
                    radius={[0, 8, 8, 0]}
                    barSize={16}
                  />
                  <Bar
                    dataKey="limit"
                    name="Budget Limit"
                    fill={limitBarFill}
                    radius={[0, 8, 8, 0]}
                    barSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Manage Existing Budgets List */}
            <div className="divide-y divide-dark-navy/6 border-t border-dark-navy/10 pt-4 dark:divide-white/10 dark:border-white/10">
              {budgets.map((budget) => {
                const cat = budget.category_id;
                const catName = cat?.categoryName || "Category";
                const Icon = getCategoryIcon(catName, cat?.icon);
                return (
                  <div
                    key={budget._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream text-deep-blue dark:bg-dark-navy/70 dark:text-cream">
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-dark-navy dark:text-white">
                          {catName}
                        </p>
                        <p className="text-xs capitalize text-dark-navy/55 dark:text-cream/60">
                          {budget.period} •{" "}
                          {formatCurrency(budget.spentAmount)} /{" "}
                          {formatCurrency(budget.amountLimit)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditBudget(budget)}
                        aria-label={`Edit ${catName} budget`}
                        className="rounded-lg p-1.5 text-dark-navy/55 hover:bg-cream/60 hover:text-primary-blue dark:text-white/60 dark:hover:bg-dark-navy"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === budget._id}
                        onClick={() => handleDeleteBudget(budget._id)}
                        aria-label={`Delete ${catName} budget`}
                        className="rounded-lg p-1.5 text-dark-navy/55 hover:bg-red-50 hover:text-[#dc2626] disabled:opacity-50 dark:text-white/60 dark:hover:bg-red-500/20"
                      >
                        {deletingId === budget._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Set / Edit Budget Modal */}
      <BudgetModal
        isOpen={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        budget={editingBudget}
        onSaved={triggerRefresh}
      />
    </div>
  );
}
