import api from "../api/axios";

/**
 * User service mapped to secured /api/v1/users/* profile endpoints
 */
const userService = {
  /**
   * GET /users/current-user
   */
  getCurrentUser: () => api.get("/users/current-user"),

  /**
   * PATCH /users/update-profile
   * Body: { fullName }
   */
  updateProfile: (payload) => api.patch("/users/update-profile", payload),

  /**
   * PATCH /users/update-preferences
   * Body: { budgetAlerts?, weeklySummary?, goalMilestones?, notification?, theme?, currency?, dateFormat? }
   */
  updatePreferences: (payload) => api.patch("/users/update-preferences", payload),

  /**
   * DELETE /users/delete-account
   */
  deleteAccount: () => api.delete("/users/delete-account"),
};

export default userService;
