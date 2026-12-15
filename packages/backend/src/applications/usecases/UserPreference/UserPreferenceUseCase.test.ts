import UserPreference from "@/domains/UserPreference/index.js";
import { InMemoryUserPreferenceInfra } from "@/interfaces/infra/InMemory/UserPreferenceInfra.js";
import GetUserPreferenceUseCase from "./GetUserPreferenceUseCase.js";
import UpdateUserPreferenceUseCase from "./UpdateUserPreferenceUseCase.js";

const DEFAULTS = {
  thinkingCountdownSeconds: 5,
  practiceQuizCount: 100,
  learningStepMinutes: 1,
};

describe("GetUserPreferenceUseCase", () => {
  it("保存していない利用者には既定値を返し、行は作らない", async () => {
    const repository = new InMemoryUserPreferenceInfra();

    const result = await new GetUserPreferenceUseCase(repository).execute("u");

    expect(result).toEqual({ ok: true, data: DEFAULTS });
    expect(repository.DB.size).toBe(0);
  });

  it("保存済みの利用者にはその値を返す", async () => {
    const repository = new InMemoryUserPreferenceInfra();
    await repository.save(
      UserPreference.default("u").change({ practiceQuizCount: 20 }),
    );

    const result = await new GetUserPreferenceUseCase(repository).execute("u");

    expect(result).toEqual({
      ok: true,
      data: { ...DEFAULTS, practiceQuizCount: 20 },
    });
  });
});

describe("UpdateUserPreferenceUseCase", () => {
  it("保存していない利用者は既定値に重ねて、全項目を保存する", async () => {
    const repository = new InMemoryUserPreferenceInfra();

    const result = await new UpdateUserPreferenceUseCase(repository).execute(
      "u",
      { learningStepMinutes: 10 },
    );

    const expected = { ...DEFAULTS, learningStepMinutes: 10 };
    expect(result).toEqual({ ok: true, data: expected });
    expect(repository.DB.get("u")?.values).toEqual(expected);
  });

  it("送られなかった項目は保存済みの値を保つ", async () => {
    const repository = new InMemoryUserPreferenceInfra();
    const useCase = new UpdateUserPreferenceUseCase(repository);
    await useCase.execute("u", { thinkingCountdownSeconds: 3 });

    const result = await useCase.execute("u", { practiceQuizCount: 30 });

    expect(result).toEqual({
      ok: true,
      data: { ...DEFAULTS, thinkingCountdownSeconds: 3, practiceQuizCount: 30 },
    });
  });

  it("ほかの利用者の設定は変えない", async () => {
    const repository = new InMemoryUserPreferenceInfra();
    const useCase = new UpdateUserPreferenceUseCase(repository);
    await useCase.execute("other", { thinkingCountdownSeconds: 9 });

    await useCase.execute("u", { thinkingCountdownSeconds: 2 });

    expect(repository.DB.get("other")?.thinkingCountdownSeconds.value).toBe(9);
  });

  it("範囲外の値は保存しない", async () => {
    const repository = new InMemoryUserPreferenceInfra();

    await expect(
      new UpdateUserPreferenceUseCase(repository).execute("u", {
        practiceQuizCount: 101,
      }),
    ).rejects.toThrow(RangeError);
    expect(repository.DB.size).toBe(0);
  });
});
