import api from "../api/axios";

/**
 * Budget service mapped to /api/v1/budgets/*
 */
const budgetService = {
  /**
   * POST /budgets/create-budget
   * Body: { category_id, amountLimit, period?: "monthly"|"weekly"|"yearly" }
   */
  createBudget: (payload) => api.post("/budgets/create-budget", payload),

  /**
   * GET /budgets/get-budgets
   * Query: { period?, category_id? }
   */
  getBudgets: (params) => api.get("/budgets/get-budgets", { params }),

  /**
   * GET /budgets/get-budget/:budgetId
   */
  getBudgetById: (budgetId) => api.get(`/budgets/get-budget/${budgetId}`),

  /**
   * PATCH /budgets/update-budget/:budgetId
   * Body: { category_id?, amountLimit?, period? }
   */
  updateBudget: (budgetId, payload) =>
    api.patch(`/budgets/update-budget/${budgetId}`, payload),

  /**
   * DELETE /budgets/delete-budget/:budgetId
   */
  deleteBudget: (budgetId) => api.delete(`/budgets/delete-budget/${budgetId}`),
};

export default budgetService;
