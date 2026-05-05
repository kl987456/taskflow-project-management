/**
 * Build LIMIT / OFFSET from query params.
 * Caps page size at 100 to prevent abusive queries.
 */
function parsePagination(query) {
  const page  = Math.max(1, parseInt(query.page,  10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

/**
 * Shape the standard paginated response envelope.
 */
function paginatedResponse(data, total, { page, limit }) {
  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
}

module.exports = { parsePagination, paginatedResponse };
