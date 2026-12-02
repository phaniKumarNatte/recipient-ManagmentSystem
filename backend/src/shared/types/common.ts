/** The response envelope used by every endpoint (see the API contract in Step 5). */
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;

/** One page of a list (Step 119). Generic: works for recipients, delivery logs, anything. */
export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** skip/limit for a paged database query. Shared by every module that lists data. */
export interface PageOptions {
  skip: number;
  limit: number;
}
