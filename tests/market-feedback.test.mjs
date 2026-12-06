import test from "node:test";
import assert from "node:assert/strict";

import { showTimedMessage } from "../src/ui-feedback.mjs";

test("market trade feedback clears after a short timeout", async () => {
  const element = { textContent: "" };
  showTimedMessage(element, "Trade completed.", 5);
  assert.equal(element.textContent, "Trade completed.");

  await new Promise((resolve) => setTimeout(resolve, 15));

  assert.equal(element.textContent, "");
});

test("a newer market message is not cleared by an older timeout", async () => {
  const element = { textContent: "" };
  showTimedMessage(element, "First trade.", 5);
  await new Promise((resolve) => setTimeout(resolve, 2));
  showTimedMessage(element, "Second trade.", 20);
  await new Promise((resolve) => setTimeout(resolve, 8));

  assert.equal(element.textContent, "Second trade.");
});
