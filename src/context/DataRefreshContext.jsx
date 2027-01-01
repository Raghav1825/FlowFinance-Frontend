import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const DataRefreshContext = createContext(null);

export function DataRefreshProvider({ children }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [isAccountManagerOpen, setIsAccountManagerOpen] = useState(false);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  const openAddTransaction = useCallback(() => {
    setIsAddTransactionOpen(true);
  }, []);

  const closeAddTransaction = useCallback(() => {
    setIsAddTransactionOpen(false);
  }, []);

  const openAccountManager = useCallback(() => {
    setIsAccountManagerOpen(true);
  }, []);

  const closeAccountManager = useCallback(() => {
    setIsAccountManagerOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      refreshKey,
      triggerRefresh,
      isAddTransactionOpen,
      openAddTransaction,
      closeAddTransaction,
      isAccountManagerOpen,
      openAccountManager,
      closeAccountManager,
    }),
    [
      refreshKey,
      triggerRefresh,
      isAddTransactionOpen,
      openAddTransaction,
      closeAddTransaction,
      isAccountManagerOpen,
      openAccountManager,
      closeAccountManager,
    ]
  );

  return (
    <DataRefreshContext.Provider value={value}>
      {children}
    </DataRefreshContext.Provider>
  );
}

export function useDataRefresh() {
  const ctx = useContext(DataRefreshContext);
  if (!ctx) {
    throw new Error("useDataRefresh must be used within a DataRefreshProvider");
  }
  return ctx;
}
