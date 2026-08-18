import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ChatMemory } from "./memory.ts";

describe("ChatMemory", () => {
  it("keeps a sliding window per chat", () => {
    const memory = new ChatMemory(2);
    memory.add("a", { role: "user", content: "1" });
    memory.add("a", { role: "assistant", content: "2" });
    memory.add("a", { role: "user", content: "3" });
    assert.deepEqual(
      memory.get("a").map((item) => item.content),
      ["2", "3"],
    );
    memory.add("b", { role: "user", content: "other" });
    assert.equal(memory.get("b").length, 1);
    memory.clear("a");
    assert.equal(memory.get("a").length, 0);
  });
});
