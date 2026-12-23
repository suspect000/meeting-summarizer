"use client";

import { useState } from "react";
import { type Summary } from "@/lib/schema";

// Состояние UI
type UiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: Summary }
  | { status: "error"; message: string };

export default function Home() {
  const [text, setText] = useState("");  // текст встречи
  const [state, setState] = useState<UiState>({ status: "idle" });
  const [lastSubmittedText, setLastSubmittedText] = useState("");


  // Обработчик отправки
  async function handleSubmit() {
    // Валидация на клиенте
    if (text.trim() === "") {
      setState({ status: "error", message: "Введите текст встречи" });
      return;
    }
    
    if (text.trim() === lastSubmittedText) {
      setState({ status: "error", message: "Этот текст уже обработан. Измените текст или обновите страницу." });
      return;
    }

    setState({ status: "loading" });

    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Ошибка при обработке");
      }

      setState({ status: "success", data });
      setLastSubmittedText(text.trim());
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Неизвестная ошибка",
      });
    }
  }

  return (
    <main className="min-h-screen p-8 max-w-3xl mx-auto">
      <h1 className="text-5xl font-bold mb-4 animate-fade-in-up">Саммари встречи</h1>

      {/* Поле ввода */}
      <textarea
        className="w-full h-48 p-3 border rounded mb-4 border rounded-2xl animate-fade-in-up bg-gray-700"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Вставьте текст встречи..."
      />

      {/* Кнопка */}
      <button
        className="px-3 py-3 bg-blue-700 text-white rounded disabled:opacity-50 rounded-2xl animate-fade-in-up"
        onClick={handleSubmit}
        disabled={state.status === "loading"}
      >
        {state.status === "loading" ? "Обработка..." : "Суммаризировать"}
      </button>

      {/* Результат */}
      {state.status === "success" && (
        <div className="mt-6">
          <h2 className="text-xl font-semibold mb-2">Резюме</h2>
          <p>{state.data.summary}</p>

          <h2 className="text-xl font-semibold mt-4 mb-2">Задачи</h2>
          {state.data.tasks.length === 0 ? (
            <p>Задачи не обсуждались.</p>
          ) : (
            <ul className="list-disc pl-6">
              {state.data.tasks.map((task, i) => (
                <li key={i}>
                  {task.assignee && <strong>{task.assignee} — </strong>}
                  {task.text}
                  {task.due && <span> (срок: {task.due})</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Ошибка */}
      {state.status === "error" && (
        <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">
          {state.message}
        </div>
      )}
    </main>
  );
}