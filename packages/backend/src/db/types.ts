import type { ColumnType } from "kysely";
export type Generated<T> = T extends ColumnType<infer S, infer I, infer U>
  ? ColumnType<S, I | undefined, U>
  : ColumnType<T, T | undefined, T>;
export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export const QuizLearningState = {
    LEARNING: "LEARNING",
    REVIEWING: "REVIEWING",
    RETAINED: "RETAINED"
} as const;
export type QuizLearningState = (typeof QuizLearningState)[keyof typeof QuizLearningState];
export const PracticeMode = {
    FREE: "FREE",
    DAILY_SET: "DAILY_SET",
    SMART_REVIEW: "SMART_REVIEW"
} as const;
export type PracticeMode = (typeof PracticeMode)[keyof typeof PracticeMode];
export const GrowthEventType = {
    FIRST_CORRECT: "FIRST_CORRECT",
    REVENGE_SUCCESS: "REVENGE_SUCCESS",
    REVIEW_SUCCESS: "REVIEW_SUCCESS"
} as const;
export type GrowthEventType = (typeof GrowthEventType)[keyof typeof GrowthEventType];
export type categories = {
    id: Generated<number>;
    name: string;
    description: string | null;
    parent_id: Generated<number>;
    disabled: Generated<number>;
};
export type favorites = {
    user_id: number;
    quiz_id: number;
    registered: Timestamp;
};
export type growth_events = {
    id: Generated<number>;
    user_id: number;
    quiz_id: number;
    history_id: number;
    type: GrowthEventType;
    occurred_at: Timestamp;
};
export type histories = {
    id: Generated<number>;
    client_attempt_id: string | null;
    user_id: number;
    quiz_id: number;
    practiced: Timestamp;
    judgement: number;
    pressed_word: Generated<number | null>;
    practice_mode: PracticeMode | null;
    study_date: Timestamp | null;
    daily_attempt_number: number | null;
    previous_judgement: number | null;
    review_state: QuizLearningState | null;
    next_review_at: Timestamp | null;
    review_settings_version: number | null;
    learning_step_minutes: number | null;
    review_session_item_id: number | null;
};
export type invite_codes = {
    id: Generated<number>;
    code: string;
    used: Generated<number>;
    created: Generated<Timestamp>;
    updated: Generated<Timestamp>;
};
export type levels = {
    id: Generated<number>;
    name: string;
    value: string;
    color: string;
};
export type mylists = {
    id: Generated<number>;
    user_id: number;
    name: Generated<string>;
    created: Timestamp;
    attr: number;
    mid: Generated<string>;
};
export type mylists_quizzes = {
    mylist_id: number;
    quiz_id: number;
    registered: Timestamp;
};
export type password_reset_tokens = {
    id: Generated<number>;
    user_id: number;
    token: string;
    expDate: Timestamp;
    used: Generated<number>;
};
export type profile = {
    user_id: number;
    nickname: string | null;
    photoUrl: string | null;
};
export type quiz_images = {
    id: Generated<number>;
    image_id: string;
    quiz_id: number;
    role: string;
    position: number;
    file_name: string;
    mime_type: string;
    created: Timestamp;
};
export type quiz_reports = {
    quiz_id: number;
    user_id: number;
    reason: Generated<string | null>;
    registered: Timestamp | null;
};
export type quiz_visible_users = {
    quiz_id: number;
    user_id: number;
};
export type quizzes = {
    id: Generated<number>;
    qid: Generated<string>;
    workbook_id: number | null;
    que: string;
    ans: string;
    anoans: string | null;
    attribute: string | null;
    total_crct_ans: number | null;
    total_wrng_ans: number | null;
    total_through_ans: number | null;
    creator_id: number | null;
    category_id: number | null;
    sub_category_id: number | null;
};
export type quizzes_categories = {
    quiz_id: number;
    category_id: number;
    sub_category_id: number;
    user_id: number;
};
export type refresh_tokens = {
    id: Generated<number>;
    user_id: number;
    token: Buffer;
    expDate: Timestamp;
    expired: Generated<number>;
};
export type registration_lock = {
    id: number;
};
export type review_session_items = {
    id: Generated<number>;
    session_id: number;
    quiz_id: number | null;
    position: number;
    due_at: Timestamp;
    last_answered_at: Timestamp | null;
    completed_at: Timestamp | null;
};
export type review_sessions = {
    id: Generated<number>;
    user_id: number;
    study_date: Timestamp;
    due_before: Timestamp;
    created_at: Timestamp;
    completed_at: Timestamp | null;
    active_user_id: number | null;
};
export type SequelizeMeta = {
    name: string;
};
export type sub_categories = {
    id: Generated<number>;
    parent_id: number;
    name: string;
    description: string | null;
};
export type tagging = {
    tag_id: number;
    quiz_id: number;
    registered: Timestamp;
};
export type tags = {
    id: Generated<number>;
    label: string;
    created: Timestamp;
    modified: Timestamp;
};
export type test_quizzes = {
    id: Generated<number>;
    original_quiz_id: number;
    test_id: number;
};
export type user_preferences = {
    user_id: number;
    thinking_countdown_seconds: number;
    practice_quiz_count: number;
    learning_step_minutes: number;
    created: Timestamp;
    modified: Timestamp;
};
export type user_quiz_states = {
    user_id: number;
    quiz_id: number;
    state: QuizLearningState;
    review_count: Generated<number>;
    success_streak: Generated<number>;
    interval_days: number;
    last_reviewed_at: Timestamp | null;
    next_review_at: Timestamp | null;
    fsrs_memory: unknown | null;
    updated_at: Timestamp;
};
export type users = {
    id: Generated<number>;
    uid: Generated<string>;
    nickname: Generated<string>;
    username: Generated<string>;
    email: Generated<string>;
    passwd: Generated<string>;
    permission: Generated<string>;
    modified: Timestamp;
    created: Timestamp;
};
export type workbooks = {
    id: Generated<number>;
    name: Generated<string>;
    date: Timestamp | null;
    level_id: number | null;
    wid: string;
    creator_id: number;
};
export type DB = {
    categories: categories;
    favorites: favorites;
    growth_events: growth_events;
    histories: histories;
    invite_codes: invite_codes;
    levels: levels;
    mylists: mylists;
    mylists_quizzes: mylists_quizzes;
    password_reset_tokens: password_reset_tokens;
    profile: profile;
    quiz_images: quiz_images;
    quiz_reports: quiz_reports;
    quiz_visible_users: quiz_visible_users;
    quizzes: quizzes;
    quizzes_categories: quizzes_categories;
    refresh_tokens: refresh_tokens;
    registration_lock: registration_lock;
    review_session_items: review_session_items;
    review_sessions: review_sessions;
    SequelizeMeta: SequelizeMeta;
    sub_categories: sub_categories;
    tagging: tagging;
    tags: tags;
    test_quizzes: test_quizzes;
    user_preferences: user_preferences;
    user_quiz_states: user_quiz_states;
    users: users;
    workbooks: workbooks;
};
