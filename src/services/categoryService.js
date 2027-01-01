import api from "../api/axios";

/**
 * Category service mapped to /api/v1/categories/*
 */
const categoryService = {
  /**
   * POST /categories/create-category
   * Body: { categoryName, type: "income"|"expense", icon?, color? }
   */
  createCategory: (payload) => api.post("/categories/create-category", payload),

  /**
   * GET /categories/get-categories
   * Query: { type?, search? }
   */
  getCategories: (params) => api.get("/categories/get-categories", { params }),

  /**
   * GET /categories/get-category/:categoryId
   */
  getCategoryById: (categoryId) =>
    api.get(`/categories/get-category/${categoryId}`),

  /**
   * PATCH /categories/update-category/:categoryId
   * Body: { categoryName?, type?, icon?, color? }
   */
  updateCategory: (categoryId, payload) =>
    api.patch(`/categories/update-category/${categoryId}`, payload),

  /**
   * DELETE /categories/delete-category/:categoryId
   */
  deleteCategory: (categoryId) =>
    api.delete(`/categories/delete-category/${categoryId}`),
};

export default categoryService;
