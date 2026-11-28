import {
  DomainError,
  type DomainErrorCode,
} from "@/architecture/errors/domain-error";

export interface HttpErrorResult {
  readonly status: number;
  readonly body: {
    readonly data: null;
    readonly error: {
      readonly code: DomainErrorCode;
      readonly message: string;
    };
  };
}

const publicErrors: Record<
  DomainErrorCode,
  { status: number; message: string }
> = {
  VALIDATION_ERROR: { status: 400, message: "The request is invalid." },
  AUTHENTICATION_ERROR: {
    status: 401,
    message: "A valid session is required.",
  },
  AUTHORIZATION_ERROR: {
    status: 403,
    message: "This operation is not allowed.",
  },
  NOT_FOUND: { status: 404, message: "The resource was not found." },
  CONFLICT: {
    status: 409,
    message: "The request conflicts with existing data.",
  },
  UNEXPECTED_ERROR: { status: 500, message: "An unexpected error occurred." },
};

export function mapHttpError(error: unknown): HttpErrorResult {
  const code = error instanceof DomainError ? error.code : "UNEXPECTED_ERROR";
  const mapped = publicErrors[code];
  return {
    status: mapped.status,
    body: { data: null, error: { code, message: mapped.message } },
  };
}
