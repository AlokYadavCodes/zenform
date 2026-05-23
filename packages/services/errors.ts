export class AppError extends Error {
    public readonly code: string;
    constructor(message: string, code: string) {
        super(message);
        this.code = code;
    }
}

export class ConflictError extends AppError {
    constructor(message: string = "Resource already exists") { super(message, "CONFLICT"); }
}

export class UnauthorizedError extends AppError {
    constructor(message: string = "Invalid credentials") { super(message, "UNAUTHORIZED"); }
}

export class NotFoundError extends AppError {
    constructor(message: string = "Resource not found") { super(message, "NOT_FOUND"); }
}

export class BadRequestError extends AppError {
    constructor(message: string = "Invalid input") { super(message, "BAD_REQUEST"); }
}

export class InternalServerError extends AppError {
    constructor(message: string = "Something went wrong") { super(message, "INTERNAL_SERVER_ERROR"); }
}
