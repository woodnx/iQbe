import type IQuizImageStorage from "@/domains/QuizImage/IQuizImageStorage.js";

export class InMemoryQuizImageStorage implements IQuizImageStorage {
  public files = new Map<string, Uint8Array>();

  async save(fileName: string, bytes: Uint8Array): Promise<void> {
    this.files.set(fileName, bytes);
  }

  async read(fileName: string): Promise<Uint8Array | null> {
    return this.files.get(fileName) ?? null;
  }

  async delete(fileName: string): Promise<void> {
    this.files.delete(fileName);
  }
}
