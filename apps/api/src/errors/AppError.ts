export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number = 500,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resurs nije pronađen") {
    super(message, 404);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resurs već postoji") {
    super(message, 409);
    this.name = "ConflictError";
  }
}

export class ValidationError extends AppError {
  constructor(message = "Nevalidni podaci") {
    super(message, 400);
    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Nedovoljna prava pristupa") {
    super(message, 403);
    this.name = "UnauthorizedError";
  }
}

export class GoneError extends AppError {
  constructor(message = "Resurs više nije dostupan") {
    super(message, 410);
    this.name = "GoneError";
  }
}
