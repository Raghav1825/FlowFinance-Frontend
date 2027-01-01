import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Sparkles,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Loader2,
  Lightbulb,
  BarChart3,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import accountService from "../services/accountService";
import transactionService from "../services/transactionService";
import budgetService from "../services/budgetService";
import insightService from "../services/insightService";
import { useCurrency } from "../hooks/useCurrency";
import { useDataRefresh } from "../context/DataRefreshContext";
import { useTheme } from "../context/ThemeContext";
import { getAccountIcon, getCategoryIcon } from "../utils/icons";

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DONUT_COLORS = [
  "#7EE2D1",
  "#FFE066",
  "#B185FF",
  "#FF6B6B",
  "#4DA8FF",
  "#FF9F68",
  "#6BCB77",
];

function getCurrentWeekRange() {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const toDateStr = (d) => {
    const offset = d.getTimezoneOffset();
    return new Date(d.getTime() - offset * 60 * 1000)
      .toISOString()
      .split("T")[0];
  };

  return { startDate: toDateStr(monday), endDate: toDateStr(sunday) };
}

function buildWeeklyTrendData(transactions = []) {
  const totalsByDay = WEEK_DAYS.reduce((acc, day) => {
    acc[day] = 0;
    return acc;
  }, {});

  transactions.forEach((tx) => {
    if (tx.type !== "expense") return;
    const txDate = new Date(tx.date);
    if (Number.isNaN(txDate.getTime())) return;
    const jsDay = txDate.getDay();
    const label = jsDay === 0 ? "Sun" : WEEK_DAYS[jsDay - 1];
    totalsByDay[label] += Number(tx.amount) || 0;
  });

  return WEEK_DAYS.map((day) => ({
    day,
    amount: Math.round(totalsByDay[day] * 100) / 100,
  }));
}

export default function DashboardPage() {
  const { formatCurrency, formatDate } = useCurrency();
  const { refreshKey, openAccountManager } = useDataRefresh();
  const { isDark } = useTheme();

  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState([]);
  const [totalAccountBalance, setTotalAccountBalance] = useState(0);
  const [stats, setStats] = useState({
    summary: { totalIncome: 0, totalExpense: 0, totalTransfer: 0, netSavings: 0 },
    categoryBreakdown: [],
    recentTransactions: [],
  });
  const [weeklyData, setWeeklyData] = useState(() =>
    WEEK_DAYS.map((day) => ({ day, amount: 0 }))
  );
  const [budgets, setBudgets] = useState([]);
  const [latestInsight, setLatestInsight] = useState(null);
  const [generatingInsight, setGeneratingInsight] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const { startDate, endDate } = getCurrentWeekRange();

    const [accountsRes, statsRes, weeklyRes, budgetsRes, insightsRes] =
      await Promise.allSettled([
        accountService.getAccounts(),
        transactionService.getDashboardStats(),
        transactionService.getTransactionsInSlot({ startDate, endDate }),
        budgetService.getBudgets(),
        insightService.getInsights({ limit: 1 }),
      ]);

    if (accountsRes.status === "fulfilled") {
      setAccounts(accountsRes.value?.data?.accounts ?? []);
      setTotalAccountBalance(accountsRes.value?.data?.totalBalance ?? 0);
    }

    if (statsRes.status === "fulfilled" && statsRes.value?.data) {
      setStats({
        summary: statsRes.value.data.summary ?? {
          totalIncome: 0,
          totalExpense: 0,
          totalTransfer: 0,
          netSavings: 0,
        },
        categoryBreakdown: statsRes.value.data.categoryBreakdown ?? [],
        recentTransactions: statsRes.value.data.recentTransactions ?? [],
      });
    }

    if (weeklyRes.status === "fulfilled") {
      setWeeklyData(
        buildWeeklyTrendData(weeklyRes.value?.data?.transactions ?? [])
      );
    }

    if (budgetsRes.status === "fulfilled") {
      const list = Array.isArray(budgetsRes.value?.data)
        ? budgetsRes.value.data
        : [];
      setBudgets(list);
    }

    if (insightsRes.status === "fulfilled") {
      const list = Array.isArray(insightsRes.value?.data)
        ? insightsRes.value.data
        : [];
      setLatestInsight(list[0] ?? null);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshKey]);

  const handleRefreshInsight = async () => {
    setGeneratingInsight(true);
    try {
      const response = await insightService.generateInsight({
        insightType: "Monthly",
      });
      if (response?.data) {
        setLatestInsight(response.data);
        toast.success(response?.message || "Insight refreshed!");
      } else {
        toast(
          response?.message ||
            "Not enough transaction data to generate an insight yet."
        );
      }
    } catch (error) {
      toast.error(
        error?.message || "Failed to generate financial insight."
      );
    } finally {
      setGeneratingInsight(false);
    }
  };

  const displayBalance =
    accounts.length > 0 ? totalAccountBalance : stats.summary.netSavings;
  const isPositiveMonth = stats.summary.netSavings >= 0;

  const donutData = useMemo(
    () =>
      stats.categoryBreakdown.map((item, index) => ({
        name: item.categoryName || "Other",
        value: Number(item.totalSpent) || 0,
        percentage: item.percentage ?? 0,
        color: item.color || DONUT_COLORS[index % DONUT_COLORS.length],
      })),
    [stats.categoryBreakdown]
  );

  const axisColor = isDark ? "rgba(255,255,255,0.65)" : "#475569";
  const gridColor = isDark ? "rgba(255,255,255,0.1)" : "#e2e8f0";

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-dark-navy dark:text-white">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-deep-blue/75 dark:text-cream/70">
          Welcome back! Here&apos;s your financial overview
        </p>
      </div>

      {/* 1. Top Summary Row */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Total Balance */}
        <div className="flex items-center justify-between rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <div>
            <p className="text-sm font-medium text-dark-navy/60 dark:text-cream/70">
              Total Balance
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-dark-navy dark:text-white">
              {loading ? "—" : formatCurrency(displayBalance)}
            </p>
            <p
              className={[
                "mt-2 inline-flex items-center gap-1 text-xs font-medium",
                isPositiveMonth ? "text-[#16a34a]" : "text-[#dc2626]",
              ].join(" ")}
            >
              {isPositiveMonth ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              <span>
                {isPositiveMonth ? "Positive this month" : "Negative this month"}
              </span>
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-blue text-white shadow-md shadow-primary-blue/30">
            <Wallet className="h-6 w-6" />
          </div>
        </div>

        {/* Income (This month) */}
        <div className="flex items-center justify-between rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <div>
            <p className="text-sm font-medium text-dark-navy/60 dark:text-cream/70">
              Income
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[#16a34a]">
              {loading ? "—" : formatCurrency(stats.summary.totalIncome)}
            </p>
            <p className="mt-2 text-xs text-dark-navy/55 dark:text-cream/60">
              This month
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#16a34a]/12 text-[#16a34a] dark:bg-[#16a34a]/20">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>

        {/* Expenses (This month) */}
        <div className="flex items-center justify-between rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
          <div>
            <p className="text-sm font-medium text-dark-navy/60 dark:text-cream/70">
              Expenses
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[#dc2626]">
              {loading ? "—" : formatCurrency(stats.summary.totalExpense)}
            </p>
            <p className="mt-2 text-xs text-dark-navy/55 dark:text-cream/60">
              This month
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#dc2626]/12 text-[#dc2626] dark:bg-[#dc2626]/20">
            <TrendingDown className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Compact Horizontal Accounts Strip */}
      <div className="flex items-center gap-3 overflow-x-auto pb-1">
        {accounts.map((acc) => {
          const Icon = getAccountIcon(acc.type);
          return (
            <button
              key={acc._id}
              type="button"
              onClick={openAccountManager}
              className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-dark-navy/5 bg-white px-4 py-2.5 text-left shadow-sm transition-all hover:border-primary-blue/30 hover:shadow-md dark:border-white/10 dark:bg-deep-blue/45 dark:hover:bg-deep-blue/70"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cream text-primary-blue dark:bg-dark-navy/70 dark:text-cream">
                <Icon className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-medium text-dark-navy/70 dark:text-cream/70">
                  {acc.accountName}
                </p>
                <p className="text-sm font-bold text-dark-navy dark:text-white">
                  {formatCurrency(acc.balance)}
                </p>
              </div>
            </button>
          );
        })}

        <button
          type="button"
          onClick={openAccountManager}
          className="flex shrink-0 items-center gap-1.5 rounded-2xl border border-dashed border-primary-blue/40 bg-white/70 px-4 py-3 text-xs font-semibold text-primary-blue transition-colors hover:bg-white dark:border-cream/35 dark:bg-deep-blue/25 dark:text-cream dark:hover:bg-deep-blue/50"
        >
          <Plus className="h-4 w-4" />
          <span>{accounts.length > 0 ? "Manage Accounts" : "Add Account"}</span>
        </button>
      </div>

      {/* 2. Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Weekly Trend Line Chart */}
        <div className="rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm lg:col-span-3 dark:border-white/10 dark:bg-deep-blue/45">
          <h2 className="mb-4 text-base font-bold text-dark-navy dark:text-white">
            Weekly Trend
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={weeklyData}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={gridColor}
                  vertical
                />
                <XAxis
                  dataKey="day"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), "Spent"]}
                  contentStyle={{
                    borderRadius: "14px",
                    border: "none",
                    backgroundColor: isDark ? "#0C0950" : "#FFFFFF",
                    color: isDark ? "#FFFFFF" : "#0C0950",
                    boxShadow: "0 10px 25px rgba(12,9,80,0.15)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#e11d2e"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#e11d2e" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense by Category Donut Chart */}
        <div className="rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm lg:col-span-2 dark:border-white/10 dark:bg-deep-blue/45">
          <h2 className="mb-4 text-base font-bold text-dark-navy dark:text-white">
            Expense by Category
          </h2>

          {donutData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-dark-navy/50 dark:text-cream/55">
              No expenses recorded this month yet.
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {donutData.map((entry, idx) => (
                        <Cell key={`${entry.name}-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name, props) => [
                        `${formatCurrency(value)} (${props.payload.percentage}%)`,
                        name,
                      ]}
                      contentStyle={{
                        borderRadius: "14px",
                        border: "none",
                        backgroundColor: isDark ? "#0C0950" : "#FFFFFF",
                        color: isDark ? "#FFFFFF" : "#0C0950",
                        boxShadow: "0 10px 25px rgba(12,9,80,0.15)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                {donutData.slice(0, 5).map((item, idx) => (
                  <span
                    key={`${item.name}-legend-${idx}`}
                    className="inline-flex items-center gap-1.5 text-xs text-dark-navy/75 dark:text-cream/80"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. AI Financial Insights Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-primary-blue via-primary-blue to-deep-blue p-6 text-white shadow-lg shadow-primary-blue/25">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Sparkles className="h-5 w-5 text-white" />
            </div>

            <div className="space-y-2">
              <h2 className="text-base font-bold">AI Financial Insights</h2>
              {latestInsight ? (
                <div className="space-y-1 text-sm leading-relaxed text-white/90">
                  <p>{latestInsight.summaryText}</p>
                  {latestInsight.adviceText && (
                    <p className="text-cream/90">{latestInsight.adviceText}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-white/80">
                  Generate a personalized AI summary based on your recent
                  spending, budgets, and savings trajectory.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                  <Lightbulb className="h-3.5 w-3.5 text-yellow-300" />
                  Smart Tip
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                  <BarChart3 className="h-3.5 w-3.5 text-sky-200" />
                  Data-driven
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefreshInsight}
            disabled={generatingInsight}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25 disabled:opacity-60"
          >
            {generatingInsight ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>
              {generatingInsight
                ? "Generating..."
                : latestInsight
                  ? "Refresh Insight"
                  : "Generate Insight"}
            </span>
          </button>
        </div>
      </div>

      {/* 4. Top Spending Categories (Budgets) */}
      <div className="rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
        <h2 className="mb-4 text-base font-bold text-dark-navy dark:text-white">
          Top Spending Categories
        </h2>

        {budgets.length === 0 ? (
          <p className="text-sm text-dark-navy/55 dark:text-cream/60">
            No budgets set yet. Create budgets to track live category spending
            here.
          </p>
        ) : (
          <div className="space-y-4">
            {budgets.map((budget) => {
              const cat = budget.category_id;
              const catName = cat?.categoryName || "Category";
              const Icon = getCategoryIcon(catName, cat?.icon);
              const spent = Number(budget.spentAmount) || 0;
              const limit = Number(budget.amountLimit) || 0;
              const pct = Math.min(100, Number(budget.percentageUsed) || 0);
              const barColor =
                budget.isOverBudget || pct >= 100
                  ? "bg-[#dc2626]"
                  : pct >= 80
                    ? "bg-amber-500"
                    : "bg-[#16a34a]";

              return (
                <div key={budget._id} className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-deep-blue dark:bg-dark-navy/70 dark:text-cream">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-semibold text-dark-navy dark:text-white">
                        {catName}
                      </span>
                      <span className="shrink-0 text-xs font-medium text-dark-navy/65 dark:text-cream/75">
                        {formatCurrency(spent)} / {formatCurrency(limit)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-cream/80 dark:bg-dark-navy/60">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Recent Transactions */}
      <div className="rounded-3xl border border-dark-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-deep-blue/45">
        <h2 className="mb-4 text-base font-bold text-dark-navy dark:text-white">
          Recent Transactions
        </h2>

        {stats.recentTransactions.length === 0 ? (
          <p className="text-sm text-dark-navy/55 dark:text-cream/60">
            No transactions yet. Click the + button to add your first one.
          </p>
        ) : (
          <div className="divide-y divide-dark-navy/6 dark:divide-white/8">
            {stats.recentTransactions.map((tx) => {
              const isIncome = tx.type === "income";
              const cat = tx.category_id;
              const catName = cat?.categoryName || tx.type;
              const Icon = getCategoryIcon(catName, cat?.icon);

              return (
                <div
                  key={tx._id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={[
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                        isIncome
                          ? "bg-[#16a34a]/12 text-[#16a34a] dark:bg-[#16a34a]/20"
                          : "bg-[#dc2626]/12 text-[#dc2626] dark:bg-[#dc2626]/20",
                      ].join(" ")}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-dark-navy dark:text-white">
                        {tx.description || catName}
                      </p>
                      <p className="text-xs text-dark-navy/55 dark:text-cream/60">
                        {catName}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={[
                        "text-sm font-bold",
                        isIncome ? "text-[#16a34a]" : "text-[#dc2626]",
                      ].join(" ")}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(tx.amount)}
                    </p>
                    <p className="text-xs text-dark-navy/55 dark:text-cream/60">
                      {formatDate(tx.date)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
