export class AppError extends Error {
    constructor(
        public statusCode: number,
        message: string,
        public detail?: unknown,
    )   {
        super(message);
    }
}