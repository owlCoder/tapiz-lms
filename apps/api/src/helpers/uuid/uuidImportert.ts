export class UUIDHelper {
  private static v7: typeof import('uuid').v7 | null = null;

  static async getV7() {
    if (!this.v7) {
      const { v7 } = await import('uuid');
      this.v7 = v7;
    }
    return this.v7;
  }
}