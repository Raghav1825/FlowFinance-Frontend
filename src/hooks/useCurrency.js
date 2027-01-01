import { useCallback, useMemo } from "react";
import { useAuth } from "../context/AuthContext";

const DEFAULT_CURRENCY = "USD";
const DEFAULT_LOCALE = "en-US";
const DEFAULT_DATE_FORMAT = "MMM DD, YYYY";

/**
 * Formats currency amounts and dates using `user.preferences`.
 * Safely falls back to USD / en-US defaults when `user.preferences` is absent.
 */
export function useCurrency() {
  const { user } = useAuth();

  const currency = user?.preferences?.currency || DEFAULT_CURRENCY;
  const locale = user?.preferences?.locale || DEFAULT_LOCALE;
  const dateFormat = user?.preferences?.dateFormat || DEFAULT_DATE_FORMAT;

  const currencyFormatter = useMemo(() => {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    } catch {
      return new Intl.NumberFormat(DEFAULT_LOCALE, {
        style: "currency",
        currency: DEFAULT_CURRENCY,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
  }, [currency, locale]);

  const formatCurrency = useCallback(
    (amount) => {
      const numeric = Number(amount);
      if (!Number.isFinite(numeric)) return currencyFormatter.format(0);
      return currencyFormatter.format(numeric);
    },
    [currencyFormatter]
  );

  const formatDate = useCallback(
    (dateInput, options) => {
      if (!dateInput) return "";
      const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
      if (Number.isNaN(date.getTime())) return "";

      if (options) {
        return new Intl.DateTimeFormat(locale, options).format(date);
      }

      if (dateFormat === "DD/MM/YYYY") {
        return new Intl.DateTimeFormat("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(date);
      }

      if (dateFormat === "MM/DD/YYYY") {
        return new Intl.DateTimeFormat("en-US", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(date);
      }

      if (dateFormat === "YYYY-MM-DD") {
        return date.toISOString().split("T")[0];
      }

      return new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(date);
    },
    [locale, dateFormat]
  );

  return {
    currency,
    locale,
    dateFormat,
    formatCurrency,
    formatDate,
  };
}
