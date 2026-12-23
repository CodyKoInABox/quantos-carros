import { afterEach, describe, expect, it, vi } from "vitest";
import { agendarAquecimentoOcioso } from "./prefetch";

afterEach(() => {
  vi.useRealTimers();
});

describe("agendarAquecimentoOcioso", () => {
  it("não agenda em saveData ou 2g", () => {
    const tarefa = vi.fn();
    expect(
      agendarAquecimentoOcioso(tarefa, { conexao: { saveData: true } }),
    ).toBeNull();
    expect(
      agendarAquecimentoOcioso(tarefa, {
        conexao: { effectiveType: "2g" },
      }),
    ).toBeNull();
    expect(
      agendarAquecimentoOcioso(tarefa, {
        conexao: { effectiveType: "slow-2g" },
      }),
    ).toBeNull();
    expect(tarefa).not.toHaveBeenCalled();
  });

  it("usa requestIdleCallback quando disponível", () => {
    const tarefa = vi.fn();
    const ric = vi.fn((cb: () => void) => {
      cb();
      return 7;
    });
    const cancel = agendarAquecimentoOcioso(tarefa, {
      conexao: { effectiveType: "4g" },
      agendar: { requestIdleCallback: ric },
    });
    expect(ric).toHaveBeenCalledTimes(1);
    expect(tarefa).toHaveBeenCalledTimes(1);
    expect(typeof cancel).toBe("function");
  });

  it("cai no setTimeout quando não há requestIdleCallback", () => {
    vi.useFakeTimers();
    const tarefa = vi.fn();
    const st = vi.fn((cb: () => void, ms: number) => {
      expect(ms).toBe(1);
      return setTimeout(cb, ms) as unknown as ReturnType<typeof setTimeout>;
    });
    agendarAquecimentoOcioso(tarefa, {
      conexao: {},
      agendar: { setTimeout: st },
    });
    expect(st).toHaveBeenCalledTimes(1);
    expect(tarefa).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(tarefa).toHaveBeenCalledTimes(1);
  });

  it("cancelar evita rodar a tarefa", () => {
    vi.useFakeTimers();
    const tarefa = vi.fn();
    const cancel = agendarAquecimentoOcioso(tarefa, {
      conexao: { effectiveType: "4g" },
      agendar: {
        setTimeout: (cb, ms) =>
          setTimeout(cb, ms) as unknown as ReturnType<typeof setTimeout>,
      },
    });
    cancel?.();
    vi.runAllTimers();
    expect(tarefa).not.toHaveBeenCalled();
  });

  it("silencia rejeição da tarefa assíncrona", async () => {
    const tarefa = vi.fn(() => Promise.reject(new Error("rede")));
    const ric = vi.fn((cb: () => void) => {
      cb();
      return 1;
    });
    expect(() =>
      agendarAquecimentoOcioso(tarefa, {
        conexao: {},
        agendar: { requestIdleCallback: ric },
      }),
    ).not.toThrow();
    await vi.waitFor(() => expect(tarefa).toHaveBeenCalledTimes(1));
  });
});
