// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from "vitest";

const toastMocks = vi.hoisted(() => ({
  dismiss: vi.fn(),
  loading: vi.fn(),
  message: vi.fn(),
  success: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: toastMocks }));

import {
  dismissKaufVerbuchungToast,
  KAUF_VERBUCHUNG_REFRESHED,
  KAUF_VERBUCHUNG_TIMEOUT_HINT,
  KAUF_VERBUCHUNG_TOAST_ID,
  reconcileKaufVerbuchungToast,
  registerKaufVerbuchungQuoteResolved,
  resetKaufVerbuchungToastForTests,
  showKaufVerbuchungAbgeschlossen,
  showKaufVerbuchungLoading,
  showKaufVerbuchungTimeoutHint,
  KAUF_VERBUCHUNG_ABGESCHLOSSEN,
} from "./kauf-verbuchung-toast";
import { KAUF_VERBUCHUNG_HINWEIS } from "./kauf-verbuchung";

afterEach(() => {
  resetKaufVerbuchungToastForTests();
  toastMocks.dismiss.mockClear();
  toastMocks.loading.mockClear();
  toastMocks.message.mockClear();
  toastMocks.success.mockClear();
});

describe("kauf-verbuchung toast", () => {
  test("loading uses the verbuchung hint", () => {
    showKaufVerbuchungLoading();
    expect(toastMocks.loading).toHaveBeenCalledWith(KAUF_VERBUCHUNG_HINWEIS, { id: KAUF_VERBUCHUNG_TOAST_ID });
  });

  test("neutral return success uses the completed-purchase copy", () => {
    showKaufVerbuchungAbgeschlossen();
    expect(toastMocks.success).toHaveBeenCalledWith(KAUF_VERBUCHUNG_ABGESCHLOSSEN, { id: KAUF_VERBUCHUNG_TOAST_ID });
  });

  test("timeout hint dismisses loading before a non-spinner message", () => {
    showKaufVerbuchungLoading();
    showKaufVerbuchungTimeoutHint();
    expect(toastMocks.dismiss).toHaveBeenCalledWith(KAUF_VERBUCHUNG_TOAST_ID);
    expect(toastMocks.message).toHaveBeenCalledWith(KAUF_VERBUCHUNG_TIMEOUT_HINT, {
      id: KAUF_VERBUCHUNG_TOAST_ID,
      duration: Infinity,
    });
  });

  test("reconcile without shortfall shows success and notifies quote resolved", () => {
    const resolved = vi.fn();
    registerKaufVerbuchungQuoteResolved(resolved);
    showKaufVerbuchungLoading();
    reconcileKaufVerbuchungToast(false);
    expect(toastMocks.success).toHaveBeenCalledWith(KAUF_VERBUCHUNG_REFRESHED, {
      id: KAUF_VERBUCHUNG_TOAST_ID,
      duration: 4000,
    });
    expect(resolved).toHaveBeenCalledTimes(1);
    expect(toastMocks.message).not.toHaveBeenCalled();
    reconcileKaufVerbuchungToast(false);
    expect(toastMocks.success).toHaveBeenCalledTimes(1);
  });

  test("reconcile with shortfall replaces loading with a static hint", () => {
    const resolved = vi.fn();
    registerKaufVerbuchungQuoteResolved(resolved);
    showKaufVerbuchungLoading();
    reconcileKaufVerbuchungToast(true);
    expect(toastMocks.dismiss).toHaveBeenCalledWith(KAUF_VERBUCHUNG_TOAST_ID);
    expect(toastMocks.message).toHaveBeenCalledWith(KAUF_VERBUCHUNG_TIMEOUT_HINT, {
      id: KAUF_VERBUCHUNG_TOAST_ID,
      duration: Infinity,
    });
    expect(resolved).toHaveBeenCalledTimes(1);
    reconcileKaufVerbuchungToast(true);
    expect(toastMocks.message).toHaveBeenCalledTimes(1);
  });

  test("dismiss clears active toast state", () => {
    showKaufVerbuchungLoading();
    dismissKaufVerbuchungToast();
    expect(toastMocks.dismiss).toHaveBeenCalledWith(KAUF_VERBUCHUNG_TOAST_ID);
    reconcileKaufVerbuchungToast(false);
    expect(toastMocks.success).not.toHaveBeenCalled();
  });
});