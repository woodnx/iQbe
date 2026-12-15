import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { hc } from "hono/client";
import { createMiddleware } from "hono/factory";
import jwt from "jsonwebtoken";
import type { AppType } from "./app.js";
import type { AppEnv, AuthUser } from "./http/context.js";

const user: AuthUser = {
  userId: 1,
  uid: "http-test-user",
  username: "tester",
  permission: "SUPER_USER",
  isSuperUser: true,
  iat: 0,
  exp: 9999999999,
};

const authenticate = createMiddleware<AppEnv>(async (c, next) => {
  c.set("user", user);
  await next();
});
let createApp: typeof import("./app.js").createApp;
let db: typeof import("./database.js").db;
let app: AppType;
let temporary: string;

beforeAll(async () => {
  process.env.DATABASE_URL ||= "mysql://test:test@127.0.0.1:3306/test";
  process.env.JWT_SECRET_KEY = "http-regression-test-secret";
  temporary = await fs.mkdtemp(path.join(os.tmpdir(), "iqbe-hono-"));
  // ルートの組み立て時に読まれるため、app.js を読み込む前に設定する。
  process.env.QUIZ_IMAGE_DIR = path.join(temporary, "quiz-images");
  ({ createApp } = await import("./app.js"));
  ({ db } = await import("./database.js"));
  await fs.mkdir(path.join(temporary, "web"));
  await fs.mkdir(path.join(temporary, "public"));
  await fs.writeFile(
    path.join(temporary, "web/index.html"),
    "<html>SPA</html>",
  );
  await fs.writeFile(path.join(temporary, "public/asset.txt"), "public asset");
  app = createApp({
    authenticate,
    webRoot: path.join(temporary, "web"),
    publicRoot: path.join(temporary, "public"),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});
afterAll(async () => {
  await db.destroy();
  await fs.rm(temporary, { recursive: true, force: true });
});

const jsonRequest = (url: string, body: unknown, method = "POST") =>
  app.request(url, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("HTTP routing and authentication", () => {
  it("requires authentication on every protected endpoint", async () => {
    const secured = createApp({
      webRoot: path.join(temporary, "web"),
      publicRoot: path.join(temporary, "public"),
    });
    const endpoints = secured.routes.filter(
      (route) => route.path.startsWith("/api/") && route.method !== "ALL",
    );
    expect(endpoints.length).toBeGreaterThan(40);
    for (const route of endpoints) {
      if (route.path.startsWith("/api/auth/")) continue;
      const url = route.path.replace(/:[^/]+/g, "1");
      const response = await secured.request(url, { method: route.method });
      expect({ path: route.path, status: response.status }).toEqual({
        path: route.path,
        status: 401,
      });
      expect(await response.json()).toMatchObject({
        title: "NO_TOKEN",
        status: 401,
      });
    }
  });
  it.each(["login", "signup", "token", "register", "available"])(
    "validates public auth/%s without requiring a token",
    async (endpoint) => {
      const response = await createApp({
        webRoot: path.join(temporary, "web"),
        publicRoot: path.join(temporary, "public"),
      }).request(`/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        title: "INVAILD_PARAMS",
        status: 400,
      });
    },
  );
  it("returns errors for invalid and expired tokens", async () => {
    const secured = createApp({
      webRoot: path.join(temporary, "web"),
      publicRoot: path.join(temporary, "public"),
    });
    for (const [token, title] of [
      ["invalid", "INVAILD_TOKEN"],
      [
        jwt.sign({ uid: user.uid }, process.env.JWT_SECRET_KEY!, {
          expiresIn: -1,
        }),
        "EXPIRED_TOKEN",
      ],
    ]) {
      const response = await secured.request("/api/categories/preset", {
        headers: { Authorization: token },
      });
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({ title });
    }
  });
  it("loads the authenticated user and completes valid requests", async () => {
    const query = {
      select: () => query,
      where: () => query,
      executeTakeFirst: async () => ({
        userId: 1,
        uid: user.uid,
        username: user.username,
        permission: "SUPER_USER",
      }),
    };
    vi.spyOn(db, "selectFrom").mockReturnValue(
      query as unknown as ReturnType<typeof db.selectFrom>,
    );
    const token = jwt.sign({ uid: user.uid }, process.env.JWT_SECRET_KEY!);
    const response = await createApp({
      webRoot: path.join(temporary, "web"),
      publicRoot: path.join(temporary, "public"),
    }).request("/api/categories/preset", { headers: { Authorization: token } });
    expect(response.status).toBe(200);
    expect(Array.isArray(await response.json())).toBe(true);
  });
  it("forwards database failures to the error handler instead of hanging", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(db, "selectFrom").mockImplementation(() => {
      throw new Error("database unavailable");
    });
    const token = jwt.sign({ uid: user.uid }, process.env.JWT_SECRET_KEY!);
    const response = await createApp({
      webRoot: path.join(temporary, "web"),
      publicRoot: path.join(temporary, "public"),
    }).request("/api/categories/preset", { headers: { Authorization: token } });
    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ title: "INTERNAL_PROBLEMS" });
  });
  it("resolves fixed paths before numeric category parameters", async () => {
    expect((await app.request("/api/categories/preset")).status).toBe(200);
    expect((await app.request("/api/categories/not-a-number")).status).toBe(
      400,
    );
  });
});

describe("validation and Hono RPC", () => {
  it.each([
    ["/api/quizzes", {}],
    ["/api/practice", { qid: "q", judgement: "wrong", pressedWord: 0 }],
    ["/api/workbooks", { name: 1 }],
    ["/api/register", { qid: "q" }],
    ["/api/categories", { name: "Test", disabled: "false" }],
  ])("rejects invalid input for %s", async (url, body) => {
    expect((await jsonRequest(url, body)).status).toBe(400);
  });
  it.each([
    "/api/quizzes?page=0",
    "/api/quizzes?page=1.5",
    "/api/quizzes?maxView=0",
    "/api/quizzes?judgements=4",
    "/api/quizzes?since=20&until=10",
    "/api/quizzes?crctAnsRatio=90&crctAnsRatio=20",
    "/api/analysis/ranking/all/day?limit=101",
    "/api/analysis/ranking/all/invalid",
    "/api/analysis/status/2026-02-30/day",
    "/api/analysis/status/invalid/day",
  ])("rejects out-of-range query %s", async (url) => {
    expect((await app.request(url)).status).toBe(400);
  });
  it("rejects empty and oversized bulk requests and oversized text", async () => {
    expect(
      (await jsonRequest("/api/quizzes/multiple", { records: [] })).status,
    ).toBe(400);
    expect(
      (
        await jsonRequest("/api/quizzes/multiple", {
          records: Array.from({ length: 1001 }, () => ({
            question: "Q",
            answer: "A",
          })),
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await jsonRequest("/api/quizzes", {
          question: "q".repeat(2049),
          answer: "A",
        })
      ).status,
    ).toBe(400);
  });
  it("converts named judgements and ISO dates for list and count filters", async () => {
    const { default: QuizInfra } =
      await import("./interfaces/infra/QuizInfra.js");
    const find = vi
      .spyOn(QuizInfra.prototype, "findMany")
      .mockResolvedValue([]);
    const count = vi.spyOn(QuizInfra.prototype, "count").mockResolvedValue(0);
    for (const path of ["/api/quizzes", "/api/quizzes/size"]) {
      const params = new URLSearchParams({
        since: "2026-10-25T00:00:00+09:00",
        until: "2026-10-26T23:59:59.999+09:00",
      });
      for (const name of ["wrong", "right", "through", "unanswered"])
        params.append("judgements", name);
      expect((await app.request(`${path}?${params}`)).status).toBe(200);
    }
    const filters = expect.objectContaining({
      since: Date.parse("2026-10-25T00:00:00+09:00"),
      until: Date.parse("2026-10-26T23:59:59.999+09:00"),
      judgements: [0, 1, 2, 3],
    });
    expect(find).toHaveBeenCalledWith(user.uid, filters);
    expect(count).toHaveBeenCalledWith(user.uid, filters);
    expect((await app.request("/api/quizzes?since=2026-02-30")).status).toBe(
      400,
    );
    expect(
      (await app.request("/api/quizzes?since=2026-10-26&until=2026-10-25"))
        .status,
    ).toBe(400);
    expect((await app.request("/api/quizzes?judgements=unknown")).status).toBe(
      400,
    );
    expect((await app.request("/api/quizzes?judgements=wrong")).status).toBe(
      200,
    );
    expect((await app.request("/api/quizzes?since=2026-10-26")).status).toBe(
      200,
    );
    expect((await app.request("/api/quizzes?since=0&until=1")).status).toBe(
      200,
    );
  });
  it("accepts ISO dates from the history components for history totals", async () => {
    const { default: JudgementInfra } =
      await import("./interfaces/infra/JudgementInfra.js");
    const { default: Judgement } = await import("./domains/Judgement/index.js");
    const find = vi
      .spyOn(JudgementInfra.prototype, "findByUidAndDate")
      .mockResolvedValue(new Judgement(1, 2, 3));
    for (const [since, until] of [
      ["2026-10-26T00:00:00.000Z", "2026-10-26T23:59:59.999Z"],
      ["1792972800000", "1793059199999"],
    ]) {
      const response = await app.request(
        `/api/histories/${encodeURIComponent(since)}/${encodeURIComponent(until)}`,
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ right: 1, wrong: 2, through: 3 });
    }
    expect(find).toHaveBeenCalledWith(user.uid, [
      new Date("2026-10-26T00:00:00.000Z"),
      new Date("2026-10-26T23:59:59.999Z"),
    ]);
  });
  it("forwards all count filters including scalar judgement zero", async () => {
    const { default: QuizInfra } =
      await import("./interfaces/infra/QuizInfra.js");
    const count = vi.spyOn(QuizInfra.prototype, "count").mockResolvedValue(1);
    const response = await app.request(
      "/api/quizzes/size?tags=a&categories=2&judgements=0&tagMatchAll=true&crctAnsRatio=0&crctAnsRatio=100",
    );
    expect(response.status).toBe(200);
    expect(count).toHaveBeenCalledWith(
      user.uid,
      expect.objectContaining({
        tags: "a",
        categories: 2,
        judgements: 0,
        tagMatchAll: true,
        crctAnsRatio: [0, 100],
      }),
    );
  });
  it("parses repeated and scalar array queries and false booleans", async () => {
    const { default: QuizInfra } =
      await import("./interfaces/infra/QuizInfra.js");
    const find = vi
      .spyOn(QuizInfra.prototype, "findMany")
      .mockResolvedValue([]);
    const response = await app.request(
      "/api/quizzes?page=2&maxView=25&wids=a&wids=b&judgements=0&judgements=2&categories=4&tags=one&tags=two&isFavorite=false&tagMatchAll=false",
    );
    expect(response.status).toBe(200);
    expect(find).toHaveBeenCalledWith(
      user.uid,
      expect.objectContaining({
        page: 2,
        maxView: 25,
        wids: ["a", "b"],
        judgements: [0, 2],
        categories: 4,
        tags: ["one", "two"],
        isFavorite: false,
        tagMatchAll: false,
      }),
    );
    expect((await app.request("/api/quizzes?maxView=101")).status).toBe(400);
    expect((await app.request("/api/quizzes?isFavorite=maybe")).status).toBe(
      400,
    );
  });
  it("preserves query defaults", async () => {
    const { default: QuizInfra } =
      await import("./interfaces/infra/QuizInfra.js");
    const find = vi
      .spyOn(QuizInfra.prototype, "findMany")
      .mockResolvedValue([]);
    await app.request("/api/quizzes");
    expect(find).toHaveBeenCalledWith(
      user.uid,
      expect.objectContaining({
        page: 1,
        maxView: 100,
        wids: [],
        isFavorite: false,
      }),
    );
  });

  it("accepts typed RPC JSON and returns the qid of the created quiz", async () => {
    const { AddQuizUseCase } =
      await import("./applications/usecases/Quiz/AddQuizUseCase.js");
    const add = vi
      .spyOn(AddQuizUseCase.prototype, "execute")
      .mockResolvedValue({
        qid: "q",
        question: "Question",
        answer: "Answer",
        creatorId: user.uid,
        total: 0,
        right: 0,
        isFavorite: false,
      });

    const client = hc<AppType>("http://localhost", {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        app.request(input, init),
    });

    const response = await client.api.quizzes.$post({
      json: {
        question: "Question",
        answer: "Answer",
        anotherAnswer: null,
        tags: [],
        category: null,
        wid: null,
      },
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ qid: "q" });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({
        question: "Question",
        answer: "Answer",
        uid: user.uid,
      }),
    );
  });

  it("rejects malformed JSON and JSON bodies over 5 MB", async () => {
    const invalid = await app.request("/api/quizzes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{",
    });
    expect(invalid.status).toBe(400);
    const oversized = await jsonRequest("/api/quizzes", {
      question: "x".repeat(5 * 1024 * 1024),
      answer: "a",
    });
    expect(oversized.status).toBe(413);
  });
});

describe("quiz lookup by IDs", () => {
  it("accepts typed RPC arrays and returns the existing quiz response shape", async () => {
    const { default: QuizInfra } =
      await import("./interfaces/infra/QuizInfra.js");
    const quizzes = ["second", "first"].map((qid) => ({
      qid,
      question: "Question",
      answer: "Answer",
      creatorId: user.uid,
      total: 2,
      right: 1,
      isFavorite: false,
      judgement: 1,
    }));
    const find = vi
      .spyOn(QuizInfra.prototype, "findByQids")
      .mockResolvedValue(quizzes);
    const client = hc<AppType>("http://localhost", {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        app.request(input, init),
    });
    const response = await client.api.quizzes["by-ids"].$get({
      query: { qids: ["second", "first"] },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(quizzes);
    expect(find).toHaveBeenCalledWith(user.uid, ["second", "first"]);
  });

  it("accepts one or 100 IDs and returns an empty array when none are found", async () => {
    const { default: QuizInfra } =
      await import("./interfaces/infra/QuizInfra.js");
    const find = vi
      .spyOn(QuizInfra.prototype, "findByQids")
      .mockResolvedValue([]);
    for (const qids of [
      ["missing"],
      Array.from({ length: 100 }, (_, i) => `q${i}`),
    ]) {
      const params = new URLSearchParams(qids.map((qid) => ["qids", qid]));
      const response = await app.request(`/api/quizzes/by-ids?${params}`);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([]);
      expect(find).toHaveBeenLastCalledWith(user.uid, qids);
    }
  });

  it.each([
    "",
    "qids=",
    "qids=q1&qids=",
    `qids=${"q".repeat(65)}`,
    new URLSearchParams(
      Array.from({ length: 101 }, (_, i) => ["qids", `q${i}`]),
    ).toString(),
    ...[
      "judgements=unanswered",
      "keyword=question",
      "seed=123",
      "page=1",
      "maxView=100",
      "wids=book",
      "history=true",
      "uid=another-user",
    ].map((filter) => `qids=q1&${filter}`),
  ])("rejects invalid IDs or mixed search conditions: %s", async (query) => {
    const { default: QuizInfra } =
      await import("./interfaces/infra/QuizInfra.js");
    const find = vi
      .spyOn(QuizInfra.prototype, "findByQids")
      .mockResolvedValue([]);
    const response = await app.request(`/api/quizzes/by-ids?${query}`);
    expect(response.status).toBe(400);
    expect(find).not.toHaveBeenCalled();
  });
});

describe("file uploads and static delivery", () => {
  it("passes Japanese CSV answers and genres through to bulk quiz records", async () => {
    const { default: Category } = await import("./domains/Category/index.js");
    const { default: CategoryInfra } =
      await import("./interfaces/infra/CategoryInfra.js");
    const { default: QuizBulkInfra } =
      await import("./interfaces/infra/QuizBulkInfra.js");
    const { default: Transactions } =
      await import("./interfaces/infra/kysely/KyselyTransactionManager.js");
    vi.spyOn(CategoryInfra.prototype, "getAll").mockResolvedValue([
      new Category(1, "科学", null, -1),
      new Category(2, "数学", null, 1),
    ]);
    vi.spyOn(Transactions.prototype, "begin").mockImplementation((callback) =>
      callback(),
    );
    const save = vi
      .spyOn(QuizBulkInfra.prototype, "saveMany")
      .mockResolvedValue();
    const form = new FormData();
    form.append(
      "file",
      new File(
        [
          "問題文,解答,別解等,正誤判定基準,大ジャンル,小ジャンル\nQ,A,別解,基準,科学,数学\nQ2,A2,,,科学,",
        ],
        "quiz.csv",
      ),
    );
    const response = await app.request("/api/csv/parse", {
      method: "POST",
      body: form,
    });
    expect(response.status).toBe(200);
    const records = await response.json();
    expect(records).toEqual([
      {
        question: "Q",
        answer: "A",
        anotherAnswer: "別解\n基準",
        category: 2,
        categoryName: "科学",
        subCategoryName: "数学",
      },
      {
        question: "Q2",
        answer: "A2",
        anotherAnswer: "",
        category: 1,
        categoryName: "科学",
      },
    ]);
    const saved = await jsonRequest("/api/quizzes/multiple", { records });
    expect(saved.status).toBe(201);
    const [prepared, uid] = save.mock.calls[0];
    expect(uid).toBe(user.uid);
    expect(prepared[0].quiz.question).toBe("Q");
    expect(prepared[0].quiz.answer).toBe("A");
    expect(prepared[0].quiz.anotherAnswer).toBe("別解\n基準");
    expect(prepared.map(({ quiz }) => quiz.categoryId)).toEqual([2, 1]);
  });
  it("parses CSV multipart files and rejects missing files", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File(["question,answer,anotherAnswer\nQ,A,Other\n"], "quiz.csv", {
        type: "text/csv",
      }),
    );
    const response = await app.request("/api/csv/parse", {
      method: "POST",
      body: form,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      { question: "Q", answer: "A", anotherAnswer: "Other" },
    ]);
    const missing = await app.request("/api/csv/parse", {
      method: "POST",
      body: new FormData(),
    });
    expect(missing.status).toBe(400);
    expect(await missing.json()).toMatchObject({ title: "NO_FILE" });
  });
  it.each(["/api/csv/parse", "/api/i/image"])(
    "limits multipart request size for %s",
    async (url) => {
      const form = new FormData();
      form.append("file", new File(["x".repeat(5 * 1024 * 1024)], "large.csv"));
      const response = await app.request(url, { method: "POST", body: form });
      expect(response.status).toBe(413);
      expect(await response.json()).toMatchObject({
        status: 413,
        title: "PAYLOAD_TOO_LARGE",
      });
    },
  );
  it("stores profile uploads with the existing filename and URL", async () => {
    const { default: UserInfra } =
      await import("./interfaces/infra/UserInfra.js");
    const { default: User } = await import("./domains/User/index.js");
    const profile = new User(
      user.uid,
      "hash",
      user.username,
      "",
      new Date(),
      new Date(),
    );
    vi.spyOn(UserInfra.prototype, "findByUid").mockResolvedValue(profile);
    vi.spyOn(UserInfra.prototype, "update").mockResolvedValue(undefined);
    const form = new FormData();
    const bytes = new Uint8Array([137, 80, 78, 71]);
    form.append("file", new File([bytes], "image.png", { type: "image/png" }));
    const filename = path.join(
      process.cwd(),
      "public/images",
      `${user.uid}.png`,
    );
    try {
      const response = await app.request("/api/i/image", {
        method: "POST",
        body: form,
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        uid: user.uid,
        photoUrl: `/images/${user.uid}.png`,
      });
      expect(await fs.readFile(filename)).toEqual(Buffer.from(bytes));
      const images = createApp({
        authenticate,
        webRoot: path.join(temporary, "web"),
      });
      expect(
        new Uint8Array(
          await (await images.request(`/images/${user.uid}.png`)).arrayBuffer(),
        ),
      ).toEqual(bytes);
    } finally {
      await fs.rm(filename, { force: true });
    }
  });
  it("serves assets and SPA deep links while keeping API fallback separate", async () => {
    expect(await (await app.request("/asset.txt")).text()).toBe("public asset");
    expect(await (await app.request("/workbook/test")).text()).toBe(
      "<html>SPA</html>",
    );
    const missing = await app.request("/api/unknown");
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({
      title: "NOT_FOUND",
      status: 404,
    });
  });
  it("preserves allowed CORS origin, credentials and preflight status", async () => {
    const response = await app.request("/api/quizzes", {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "POST",
      },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173",
    );
    expect(response.headers.get("access-control-allow-credentials")).toBe(
      "true",
    );
  });
});

describe("quiz images", () => {
  const png = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3,
  ]);

  // DB の代わりにメモリ上の実装へ委譲し、ファイルは一時ディレクトリに実際に書く。
  const mockRepositories = async () => {
    const { default: Quiz } = await import("./domains/Quiz/index.js");
    const { default: QuizInfra } =
      await import("./interfaces/infra/QuizInfra.js");
    const { default: QuizImageInfra } =
      await import("./interfaces/infra/QuizImageInfra.js");
    const { InMemoryQuizImageInfra } =
      await import("./interfaces/infra/InMemory/QuizImageInfra.js");
    const { default: Transactions } =
      await import("./interfaces/infra/kysely/KyselyTransactionManager.js");
    const quizzes = {
      own: Quiz.create("own", "問題", "答え", user.uid),
      others: Quiz.create("others", "問題", "答え", "someone-else"),
    };
    vi.spyOn(QuizInfra.prototype, "findByQid").mockImplementation(
      async (qid) => quizzes[qid as keyof typeof quizzes] ?? null,
    );
    vi.spyOn(Transactions.prototype, "begin").mockImplementation((callback) =>
      callback(),
    );
    const images = new InMemoryQuizImageInfra();
    for (const method of [
      "findByQid",
      "findByImageId",
      "lockQuiz",
      "save",
      "delete",
    ] as const)
      vi.spyOn(QuizImageInfra.prototype, method).mockImplementation(
        // oxlint-disable-next-line typescript/no-explicit-any
        (...args: any[]) => (images[method] as any)(...args),
      );
    return images;
  };
  const upload = (
    qid: string,
    bytes: Uint8Array<ArrayBuffer>,
    role = "answer",
  ) => {
    const form = new FormData();
    form.append("role", role);
    form.append("file", new File([bytes], "photo.png", { type: "image/png" }));
    return app.request(`/api/quizzes/${qid}/images`, {
      method: "POST",
      body: form,
    });
  };

  it("uploads, serves only through the API with private headers, and deletes", async () => {
    const images = await mockRepositories();

    const created = await upload("own", png);
    expect(created.status).toBe(201);
    const { imageId } = (await created.json()) as { imageId: string };
    const [saved] = images.DB;
    expect(saved.imageId).toBe(imageId);
    expect(
      await fs.readFile(path.join(temporary, "quiz-images", saved.fileName)),
    ).toEqual(Buffer.from(png));

    const served = await app.request(`/api/quizzes/own/images/${imageId}`);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(served.headers.get("cache-control")).toBe("private, max-age=86400");
    expect(served.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(png);

    // 静的配信からは取得できない（SPA の index.html が返る）。
    for (const url of [
      `/quiz-images/${saved.fileName}`,
      `/storage/quiz-images/${saved.fileName}`,
    ])
      expect(await (await app.request(url)).text()).toBe("<html>SPA</html>");

    const deleted = await app.request(`/api/quizzes/own/images/${imageId}`, {
      method: "DELETE",
    });
    expect(deleted.status).toBe(204);
    expect(images.DB).toHaveLength(0);
    await expect(
      fs.access(path.join(temporary, "quiz-images", saved.fileName)),
    ).rejects.toThrow();
  });

  it("answers 404 for other users' quizzes on every image endpoint", async () => {
    const images = await mockRepositories();
    const imageId = crypto.randomUUID();

    expect((await upload("others", png)).status).toBe(404);
    expect(
      (await app.request(`/api/quizzes/others/images/${imageId}`)).status,
    ).toBe(404);
    expect(
      (
        await app.request(`/api/quizzes/others/images/${imageId}`, {
          method: "DELETE",
        })
      ).status,
    ).toBe(404);
    expect(images.DB).toHaveLength(0);
  });

  it("rejects non-images, unknown roles, missing files and malformed image IDs", async () => {
    await mockRepositories();

    expect(
      (await upload("own", new TextEncoder().encode("<svg xmlns="))).status,
    ).toBe(400);
    expect((await upload("own", png, "question")).status).toBe(400);
    const empty = new FormData();
    empty.append("role", "answer");
    expect(
      (
        await app.request("/api/quizzes/own/images", {
          method: "POST",
          body: empty,
        })
      ).status,
    ).toBe(400);
    expect(
      (await app.request("/api/quizzes/own/images/not-a-uuid")).status,
    ).toBe(400);
  });
});

describe("successful API contracts", () => {
  it("preserves workbook CRUD JSON, dates, status codes and authenticated ownership", async () => {
    const { default: WorkbookInfra } =
      await import("./interfaces/infra/WorkbookInfra.js");
    const { default: Workbook } = await import("./domains/Workbook/index.js");
    const records = new Map<string, InstanceType<typeof Workbook>>();
    vi.spyOn(WorkbookInfra.prototype, "save").mockImplementation(
      async (workbook) => {
        records.set(workbook.wid, workbook);
      },
    );
    const find = vi
      .spyOn(WorkbookInfra.prototype, "findByWid")
      .mockImplementation(async (wid) => records.get(wid) ?? null);
    vi.spyOn(WorkbookInfra.prototype, "findManyByUid").mockImplementation(
      async () => [...records.values()],
    );
    vi.spyOn(WorkbookInfra.prototype, "update").mockImplementation(
      async (workbook) => {
        records.set(workbook.wid, workbook);
      },
    );
    vi.spyOn(WorkbookInfra.prototype, "delete").mockImplementation(
      async (wid, uid) => {
        if (records.get(wid)?.creatorUid !== uid) return false;
        return records.delete(wid);
      },
    );
    const created = await jsonRequest("/api/workbooks", {
      name: "Book",
      published: "2025-01-01T00:00:00.000Z",
    });
    expect(created.status).toBe(200);
    const body = await created.json();
    expect(body).toMatchObject({
      name: "Book",
      date: "2025-01-01T00:00:00.000Z",
      creatorId: user.uid,
      total: 0,
    });
    const list = await app.request("/api/workbooks");
    expect(await list.json()).toEqual([body]);
    const all = await app.request("/api/workbooks/all");
    expect(await all.json()).toEqual([body]);
    expect(find).not.toHaveBeenCalledWith("all", expect.anything());
    expect(
      await (await app.request(`/api/workbooks/${body.wid}`)).json(),
    ).toEqual(body);
    expect(find).toHaveBeenCalledWith(body.wid, user.uid);
    const updated = await jsonRequest(
      `/api/workbooks/${body.wid}`,
      { name: "Renamed", published: null },
      "PUT",
    );
    expect(updated.status).toBe(200);
    expect(await updated.json()).toMatchObject({ name: "Renamed" });
    const deleted = await app.request(`/api/workbooks/${body.wid}`, {
      method: "DELETE",
    });
    expect(deleted.status).toBe(200);
    expect(await deleted.json()).toEqual([]);
  });
  it("preserves auth login, signup, re-registration and token response fields", async () => {
    const { default: AuthUseCase } =
      await import("./applications/usecases/AuthUseCase.js");
    const userData = {
      uid: user.uid,
      username: user.username,
      created: "2025-01-01",
      modified: "2025-01-01",
    };
    const data = {
      user: userData,
      accessToken: "access",
      refreshToken: "refresh",
    };
    vi.spyOn(AuthUseCase.prototype, "loginUser").mockResolvedValue(data);
    vi.spyOn(AuthUseCase.prototype, "signupUser").mockResolvedValue(data);
    vi.spyOn(AuthUseCase.prototype, "registerUser").mockResolvedValue(data);
    vi.spyOn(AuthUseCase.prototype, "getToken").mockResolvedValue({
      accessToken: "access",
      user: userData,
    });
    vi.spyOn(AuthUseCase.prototype, "available").mockResolvedValue(true);
    for (const endpoint of ["login", "signup", "register"]) {
      const response = await jsonRequest(`/api/auth/${endpoint}`, {
        username: "tester",
        password: "password",
        email: "tester@example.com",
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(data);
    }
    expect(
      await (
        await jsonRequest("/api/auth/token", {
          uid: user.uid,
          refreshToken: "refresh",
        })
      ).json(),
    ).toEqual({ accessToken: "access", user: userData });
    expect(
      await (
        await jsonRequest("/api/auth/available", { username: "tester" })
      ).json(),
    ).toEqual({ available: true });
  });
  it("completes category updates with an empty response", async () => {
    const { UpdateCategoryUseCase } =
      await import("./applications/usecases/Category/UpdateCategoryUseCase.js");
    const update = vi
      .spyOn(UpdateCategoryUseCase.prototype, "execute")
      .mockResolvedValue(undefined);
    const response = await jsonRequest(
      "/api/categories/4",
      { name: "Category", description: "Description", disabled: false },
      "PUT",
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
    expect(update).toHaveBeenCalledWith({
      id: 4,
      description: "Description",
      disabled: false,
    });
  });
  it("keeps practice, favorite and mylist registration status codes", async () => {
    const { default: PracticeUseCase } =
      await import("./applications/usecases/PracticeUseCase.js");
    const { default: FavoriteUseCase } =
      await import("./applications/usecases/FavoriteUseCase.js");
    const { default: RegisterUseCase } =
      await import("./applications/usecases/RegisterUseCase.js");
    const practiceResult = {
      attemptId: "108",
      qid: "q",
      judgement: 0,
      practicedAt: "2026-11-16T03:00:00.000Z",
      outcome: {
        previousJudgement: null,
        review: {
          state: "LEARNING" as const,
          nextReviewAt: "2026-11-16T03:01:00.000Z",
        },
        growthEvents: [],
        studyDate: "2026-11-16",
        dailyAttemptNumber: 1,
      },
    };
    const practice = vi
      .spyOn(PracticeUseCase.prototype, "addPractice")
      .mockResolvedValue({ ok: true, data: practiceResult });
    vi.spyOn(FavoriteUseCase.prototype, "addFavorite").mockResolvedValue(
      undefined,
    );
    vi.spyOn(FavoriteUseCase.prototype, "removeFavorite").mockResolvedValue(
      undefined,
    );
    vi.spyOn(
      RegisterUseCase.prototype,
      "registerQuizToMylist",
    ).mockResolvedValue(undefined);
    vi.spyOn(
      RegisterUseCase.prototype,
      "unregisterQuizFromMylist",
    ).mockResolvedValue(undefined);
    const practiceResponse = await jsonRequest("/api/practice", {
      qid: "q",
      judgement: 0,
      pressedWord: 0,
      clientAttemptId: "c382ab80-f895-42a7-9c36-1bba967ef26f",
    });
    expect(practiceResponse.status).toBe(200);
    expect(await practiceResponse.json()).toEqual(practiceResult);
    for (const [url, body, status] of [
      ["/api/like", { qid: "q" }, 201],
      ["/api/unlike", { qid: "q" }, 201],
      ["/api/register", { qid: "q", mid: "m" }, 201],
      ["/api/unregister", { qid: "q", mid: "m" }, 201],
    ] as const) {
      const response = await jsonRequest(url, body);
      expect(response.status).toBe(status);
      expect(await response.text()).toBe("");
    }
    expect(practice).toHaveBeenCalledWith(
      user.uid,
      "q",
      0,
      0,
      "c382ab80-f895-42a7-9c36-1bba967ef26f",
      null,
    );
  });
});

describe("practice attempt errors", () => {
  it.each([
    ["QUIZ_NOT_FOUND", 404],
    ["CLIENT_ATTEMPT_ID_CONFLICT", 409],
  ] as const)(
    "responds to the %s use case error with status %i",
    async (code, status) => {
      const { default: PracticeUseCase } =
        await import("./applications/usecases/PracticeUseCase.js");
      vi.spyOn(PracticeUseCase.prototype, "addPractice").mockResolvedValue({
        ok: false,
        error: { code, message: "message" },
      });
      const response = await jsonRequest("/api/practice", {
        qid: "q",
        judgement: 1,
        pressedWord: 0,
        clientAttemptId: "c382ab80-f895-42a7-9c36-1bba967ef26f",
      });
      expect(response.status).toBe(status);
      expect(await response.json()).toMatchObject({ code });
    },
  );
});

describe("practice attempt validation", () => {
  it.each([undefined, "not-a-uuid"])(
    "rejects invalid attempt ID %s before calling the use case",
    async (clientAttemptId) => {
      const { default: PracticeUseCase } =
        await import("./applications/usecases/PracticeUseCase.js");
      const practice = vi.spyOn(PracticeUseCase.prototype, "addPractice");
      const response = await jsonRequest("/api/practice", {
        qid: "q",
        judgement: 1,
        pressedWord: 0,
        clientAttemptId,
      });
      expect(response.status).toBe(400);
      expect(practice).not.toHaveBeenCalled();
    },
  );
});

describe("user preferences", () => {
  it("returns the preferences from the use case", async () => {
    const { default: GetUserPreferenceUseCase } =
      await import("./applications/usecases/UserPreference/GetUserPreferenceUseCase.js");
    const data = {
      thinkingCountdownSeconds: 5,
      practiceQuizCount: 100,
      learningStepMinutes: 1,
    };
    const get = vi
      .spyOn(GetUserPreferenceUseCase.prototype, "execute")
      .mockResolvedValue({ ok: true, data });

    const response = await app.request("/api/preferences");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(data);
    expect(get).toHaveBeenCalledWith(user.uid);
  });

  it("passes only the sent preferences to the use case", async () => {
    const { default: UpdateUserPreferenceUseCase } =
      await import("./applications/usecases/UserPreference/UpdateUserPreferenceUseCase.js");
    const data = {
      thinkingCountdownSeconds: 10,
      practiceQuizCount: 100,
      learningStepMinutes: 1,
    };
    const update = vi
      .spyOn(UpdateUserPreferenceUseCase.prototype, "execute")
      .mockResolvedValue({ ok: true, data });

    const response = await jsonRequest(
      "/api/preferences",
      { thinkingCountdownSeconds: 10 },
      "PATCH",
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(data);
    expect(update).toHaveBeenCalledWith(user.uid, {
      thinkingCountdownSeconds: 10,
    });
  });

  it.each([
    ["an empty change", {}],
    ["seconds below the range", { thinkingCountdownSeconds: 0 }],
    ["seconds above the range", { thinkingCountdownSeconds: 11 }],
    ["a quiz count below the range", { practiceQuizCount: 0 }],
    ["a quiz count above the range", { practiceQuizCount: 101 }],
    ["minutes below the range", { learningStepMinutes: 0 }],
    ["minutes above the range", { learningStepMinutes: 61 }],
    ["a fractional value", { practiceQuizCount: 1.5 }],
    ["a numeric string", { practiceQuizCount: "20" }],
    ["an unknown preference", { practiceQuizCount: 20, maxView: 20 }],
  ])("rejects %s before calling the use case", async (_, body) => {
    const { default: UpdateUserPreferenceUseCase } =
      await import("./applications/usecases/UserPreference/UpdateUserPreferenceUseCase.js");
    const update = vi.spyOn(UpdateUserPreferenceUseCase.prototype, "execute");

    const response = await jsonRequest("/api/preferences", body, "PATCH");

    expect(response.status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });
});
