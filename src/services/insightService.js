import api from "../api/axios";

/**
 * Insight service mapped to /api/v1/insights/*
 */
const insightService = {
  /**
   * GET /insights
   * Query: { insightType?, limit? }
   */
  getInsights: (params) => api.get("/insights", { params }),

  /**
   * POST /insights/generate
   * Body: { insightType?: "Monthly"|"Weekly"|"Goal", goalId? }
   */
  generateInsight: (payload = {}) => api.post("/insights/generate", payload),

  /**
   * DELETE /insights/:insightId
   */
  deleteInsight: (insightId) => api.delete(`/insights/${insightId}`),
};

export default insightService;
