import api from "../api/axios";

/**
 * Goal service mapped to /api/v1/goals/*
 */
const goalService = {
  /**
   * POST /goals/create-goal
   * Body: { goalName, targetAmount, description?, targetDate?, icon?, currentTotal? }
   */
  createGoal: (payload) => api.post("/goals/create-goal", payload),

  /**
   * GET /goals/get-goals
   * Query: { status?, search? }
   */
  getGoals: (params) => api.get("/goals/get-goals", { params }),

  /**
   * GET /goals/get-goal/:goalId
   */
  getGoalById: (goalId) => api.get(`/goals/get-goal/${goalId}`),

  /**
   * POST /goals/contribute-goal/:goalId
   * Body: { amount, category_id?, description?, notes? }
   */
  contributeToGoal: (goalId, payload) =>
    api.post(`/goals/contribute-goal/${goalId}`, payload),

  /**
   * PATCH /goals/update-goal/:goalId
   * Body: { goalName?, description?, targetAmount?, targetDate?, icon?, status? }
   */
  updateGoal: (goalId, payload) =>
    api.patch(`/goals/update-goal/${goalId}`, payload),

  /**
   * DELETE /goals/delete-goal/:goalId
   */
  deleteGoal: (goalId) => api.delete(`/goals/delete-goal/${goalId}`),
};

export default goalService;
