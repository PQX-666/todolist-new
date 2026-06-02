export class AppError extends Error {
  code: string
  userMessage: string
  statusCode: number

  constructor(code: string, message: string, userMessage: string, statusCode: number = 500) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.userMessage = userMessage
    this.statusCode = statusCode
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string, id: string) {
    super('NOT_FOUND', `${entity} ${id} not found`, `未找到${entity}`, 404)
  }
}

export class ValidationError extends AppError {
  constructor(message: string, userMessage: string) {
    super('VALIDATION_ERROR', message, userMessage, 400)
  }
}

export class DatabaseError extends AppError {
  constructor(message: string) {
    super('DATABASE_ERROR', message, '数据库操作失败，请重试', 500)
  }
}

export interface IpcErrorResult {
  error: {
    code: string
    message: string
    userMessage: string
    statusCode: number
  }
}

export function toIpcError(err: unknown): IpcErrorResult {
  if (err instanceof AppError) {
    return {
      error: {
        code: err.code,
        message: err.message,
        userMessage: err.userMessage,
        statusCode: err.statusCode,
      },
    }
  }
  const message = err instanceof Error ? err.message : String(err)
  console.error('[IPC Error]', message)
  return {
    error: {
      code: 'INTERNAL_ERROR',
      message,
      userMessage: '操作失败，请重试',
      statusCode: 500,
    },
  }
}
