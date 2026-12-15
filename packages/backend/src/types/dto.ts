import { ReviewSessionItemExclusion } from "@/domains/ReviewSession/ReviewSessionItem";
import {
  ReviewSessionItemStatus,
  ReviewSessionStatus,
} from "@/domains/ReviewSession/ReviewSessionProgress";
import type { TodayReviewStatus } from "@/domains/ReviewSession/TodayReview";
import type LearningStepMinutes from "@/domains/UserPreference/LearningStepMinutes";
import type PracticeQuizCount from "@/domains/UserPreference/PracticeQuizCount";
import type ThinkingCountdownSeconds from "@/domains/UserPreference/ThinkingCountdownSeconds";

// Application DTOs are independent of HTTP routing and client type inference.
export interface ErrorSchemaDTO {
  title: string;
  type: string;
  status: number;
  detail: string;
}
export interface SubCategoryDTO {
  id: number;
  name: string;
  description?: string | null;
  parentId: number;
  disabled: boolean;
  from?: string | null;
}
export interface CategoryDTO extends SubCategoryDTO {
  sub?: SubCategoryDTO[] | null;
}
export interface TagDTO {
  label: string;
  created: Date;
  modified: Date;
}
export interface MylistDTO {
  mid: string;
  name: string;
  created: Date;
  total: number;
  corrects: number;
  wrongs: number;
  ignored: number;
  lastPracticedAt?: Date | null;
}
export interface WorkbookDTO {
  wid: string;
  name: string;
  date?: Date | null;
  levelId?: number | null;
  color?: string | null;
  creatorId: string;
  total: number;
  corrects: number;
  wrongs: number;
  ignored: number;
  lastPracticedAt?: Date | null;
}
export interface QuizDTO {
  qid: string;
  question: string;
  answer: string;
  anotherAnswer?: string | null;
  wid?: string | null;
  workbook?: WorkbookDTO | null;
  categoryId?: number | null;
  category?: CategoryDTO[] | null;
  total: number;
  right: number;
  tagLabels?: string[] | null;
  tags?: TagDTO[] | null;
  creatorId: string;
  isFavorite: boolean;
  registerdMylist?: MylistDTO[] | null;
  judgement?: number | null;
  /** 答えの画像（表示順）。本体は GET /api/quizzes/:qid/images/:imageId で取得する。 */
  answerImages?: QuizImageDTO[] | null;
}
export interface QuizImageDTO {
  imageId: string;
}
export interface UserDTO {
  uid: string;
  username: string;
  nickname?: string | null;
  email?: string | null;
  modified: string;
  created: string;
  photoURL?: string | null;
  permission?: string | null;
}
export interface AuthResponseDTO {
  accessToken: string;
  user: UserDTO;
}
export interface AuthResponseWithRefreshTokenDTO extends AuthResponseDTO {
  refreshToken: string;
}
export type WorkbookResponseDTO = WorkbookDTO;
export type WorkbooksResponseDTO = WorkbookDTO[];
export type QuizResponseDTO = QuizDTO;
export interface QuizFilter {
  history?: boolean | null;
  page?: number | null;
  maxView?: number | null;
  seed?: number | null;
  wids?: string | string[] | null;
  keyword?: string | null;
  keywordOption?: number | null;
  crctAnsRatio?: number[] | null;
  since?: number | null;
  until?: number | null;
  judgements?: number | number[] | null;
  mid?: string | null;
  isFavorite?: boolean | null;
  tags?: string | string[] | null;
  tagMatchAll?: boolean | null;
  categories?: number | number[] | null;
}
/** 時刻はすべて ISO 8601（UTC）、ID は 10 進文字列。 */
export type SmartReviewSessionDTO = {
  id: string;
  /** 開始日（日本時間）。日付をまたいで続けても変わらない。 */
  studyDate: string;
  startedAt: string;
  completedAt: string | null;
  /** 状態を判定した時刻。待機時間の表示はこれと nextAvailableAt の差で求める。 */
  serverTime: string;
  status: ReviewSessionStatus;
  /** 正解済みの有効な項目数。解答回数ではない。 */
  completedCount: number;
  /** 対象外を除いた項目数。 */
  validCount: number;
  nextItemId: string | null;
  nextAvailableAt: string | null;
  items: {
    itemId: string;
    /** 問題が削除されると null。 */
    qid: string | null;
    position: number;
    dueAt: string;
    status: ReviewSessionItemStatus;
    exclusion: ReviewSessionItemExclusion | null;
    retryDueAt: string | null;
  }[];
};

/** 利用者に見せる「今日の復習」の進捗。画面の進捗と完了はこれで示す。 */
export type TodayReviewDTO = {
  /** 今日（日本時間）。 */
  studyDate: string;
  status: TodayReviewStatus;
  targetCount: number;
  resolvedCount: number;
  remainingCount: number;
  /** 今日の復習セッションに含まれない復習待ち問題数。完了から外れた理由の表示に使う。 */
  addedCount: number;
};

/** スマート復習の開始・取得の結果。 */
export type SmartReviewDTO = {
  /** 今日の進行中の復習セッション。無ければ null（今日の進捗は today で分かる）。 */
  session: SmartReviewSessionDTO | null;
  today: TodayReviewDTO;
};

/** 利用者の個人設定。保存していない利用者には既定値を返し、保存済みかどうかは区別しない。 */
export type UserPreferenceDTO = {
  thinkingCountdownSeconds: number;
  practiceQuizCount: number;
  learningStepMinutes: number;
};

type PreferenceRule<T extends { MIN: number; MAX: number; DEFAULT: number }> = {
  min: T["MIN"];
  max: T["MAX"];
  defaultValue: T["DEFAULT"];
};

/**
 * 個人設定の範囲と既定値を、値そのもの（例：max は number ではなく 10）の型で表す。
 * フロントエンドは入力欄のために同じ値を持つので、この型で照らし合わせ、ずれたら型検査で失敗させる。
 */
export type UserPreferenceRulesDTO = {
  thinkingCountdownSeconds: PreferenceRule<typeof ThinkingCountdownSeconds>;
  practiceQuizCount: PreferenceRule<typeof PracticeQuizCount>;
  learningStepMinutes: PreferenceRule<typeof LearningStepMinutes>;
};
