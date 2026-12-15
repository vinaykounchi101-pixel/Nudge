/**
 * Base repository contract ensuring all domain queries are scoped by userId.
 */
export interface UserScopedQuery {
  userId: string;
}
