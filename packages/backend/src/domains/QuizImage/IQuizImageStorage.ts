/**
 * 画像ファイル本体の置き場所。DB と分けておくことで、ユースケースのテストで
 * 本物のファイルを書かずに済む。
 */
export default interface IQuizImageStorage {
  save(fileName: string, bytes: Uint8Array): Promise<void>;
  /** ファイルが無ければ null。 */
  read(fileName: string): Promise<Uint8Array | null>;
  /** ファイルが無くてもエラーにしない。 */
  delete(fileName: string): Promise<void>;
}
