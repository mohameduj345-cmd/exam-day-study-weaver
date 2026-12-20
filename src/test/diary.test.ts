import { describe, expect, it } from "vitest";
import { createDiary, openDiary, sealDiary } from "@/lib/diary-crypto";

describe("diary lock", () => {
  it("opens only with the code its owner set", async () => {
    const diary = await createDiary("2468", { "2026-12-20": "يوم طويل لكنه جيد" });
    const sealed = await sealDiary(diary);

    expect(await openDiary("0000", sealed)).toBeNull();
    expect((await openDiary("2468", sealed))?.entries).toEqual({
      "2026-12-20": "يوم طويل لكنه جيد",
    });
  });

  it("does not keep the written text readable in what is saved", async () => {
    const sealed = await sealDiary(await createDiary("2468", { "2026-12-20": "سر" }));
    expect(JSON.stringify(sealed)).not.toContain("سر");
    expect(atob(sealed.data)).not.toContain("2026-12-20");
  });
});
