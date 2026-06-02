declare module 'sql.js' {
  const initSqlJs: any
  export default initSqlJs
  export interface Database {
    run(sql: string, params?: any[]): void
    exec(sql: string): any[]
    prepare(sql: string): any
    export(): Uint8Array
    close(): void
  }
}

declare namespace Electron {
  interface App {
    isQuitting?: boolean
  }
}
