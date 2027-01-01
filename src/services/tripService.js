import api from "../api/axios";

/**
 * Trip service mapped to /api/v1/trips/*
 */
const tripService = {
  /**
   * POST /trips
   * Body: { tripName, location, tripBudget, startDate, endDate?, status?, coverImage?, members? }
   */
  createTrip: (payload) => api.post("/trips", payload),

  /**
   * GET /trips
   */
  getTrips: () => api.get("/trips"),

  /**
   * POST /trips/:tripId/members
   * Body: { email } or { user_id }
   */
  addTripMember: (tripId, payload) =>
    api.post(`/trips/${tripId}/members`, payload),

  /**
   * GET /trips/:tripId/transactions
   * Query: { page?, limit? }
   */
  getTripTransactions: (tripId, params) =>
    api.get(`/trips/${tripId}/transactions`, { params }),

  /**
   * POST /trips/:tripId/expenses
   * Body: { amount, category_id, description, notes?, date?, paidBy?, splitType: "EQUAL"|"EXACT"|"PERCENTAGE", splits }
   */
  splitExpense: (tripId, payload) =>
    api.post(`/trips/${tripId}/expenses`, payload),

  /**
   * GET /trips/:tripId/balances
   */
  getTripBalances: (tripId) => api.get(`/trips/${tripId}/balances`),

  /**
   * POST /trips/:tripId/settle
   * Body: { paidBy, paidTo, amount }
   */
  settleUp: (tripId, payload) => api.post(`/trips/${tripId}/settle`, payload),
};

export default tripService;
