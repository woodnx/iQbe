import Quiz from "./index.js";

export default interface IQuizRepository {
  findByQid(qid: string): Promise<Quiz | null>;
  findManyByWid(wid: string): Promise<Quiz[]>;
  save(quiz: Quiz): Promise<void>;
  update(quiz: Quiz): Promise<void>;
  delete(quiz: Quiz): Promise<void>;
}
