import type { ErrorRequestHandler, Request, Response } from "express";

interface ErrorResponse {
  error: {
    message: string;
    statusCode: number;
  };
}

interface HttpLikeError {
  status?: number;
  message?: string;
  code?: string;
  response?: {
    headers?: Record<string, string | number | undefined>;
  };
}

const isHttpLikeError = (error: unknown): error is HttpLikeError =>
  typeof error === "object" && error !== null;

const isRateLimitError = (error: HttpLikeError): boolean => {
  const rateLimitRemaining = error.response?.headers?.["x-ratelimit-remaining"];
  const message = error.message?.toLowerCase() ?? "";

  return (
    error.status === 429 ||
    rateLimitRemaining === "0" ||
    rateLimitRemaining === 0 ||
    message.includes("rate limit")
  );
};

const isNetworkError = (error: HttpLikeError): boolean => {
  const networkErrorCodes = new Set([
    "ECONNRESET",
    "ENOTFOUND",
    "ETIMEDOUT",
    "ECONNREFUSED",
    "EAI_AGAIN",
  ]);

  return Boolean(error.code && networkErrorCodes.has(error.code));
};

const buildErrorResponse = (statusCode: number, message: string): ErrorResponse => ({
  error: {
    message,
    statusCode,
  },
});

const resolveError = (error: unknown): ErrorResponse => {
  if (!isHttpLikeError(error)) {
    return buildErrorResponse(500, "Unexpected server error");
  }

  if (isRateLimitError(error)) {
    return buildErrorResponse(429, "GitHub API rate limit exceeded");
  }

  if (error.status === 401) {
    return buildErrorResponse(401, "Invalid GitHub token");
  }

  if (error.status === 404) {
    return buildErrorResponse(404, "GitHub organization or resource not found");
  }

  if (isNetworkError(error)) {
    return buildErrorResponse(500, "Unable to connect to GitHub API");
  }

  if (typeof error.status === "number" && error.status >= 400 && error.status < 500) {
    return buildErrorResponse(error.status, error.message ?? "GitHub API request failed");
  }

  return buildErrorResponse(500, "Unexpected server error");
};

const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next,
) => {
  const errorResponse = resolveError(error);

  res.status(errorResponse.error.statusCode).json(errorResponse);
};

export { errorHandler };
