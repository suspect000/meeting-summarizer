"use client";

import { useState } from "react";
import { type Summary } from "@/lib/schema";
import { useRef, useEffect } from "react";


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
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
  const textarea = textareaRef.current;
  if (!textarea) return;

  // Сбрасываем высоту, чтобы получить правильную scrollHeight
  textarea.style.height = "auto";
  // Устанавливаем высоту по содержимому
  textarea.style.height = textarea.scrollHeight + "px";}, [text]);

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
        ref={textareaRef}
        className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-blue-500 
        focus:ring-2 focus:ring-blue-200 transition-all resize-none 
        overflow-hidden transition-[height] duration-300 ease-out animate-fade-in-up
        mb-3"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          // Сбрасываем ошибку при изменении текста
          if (state.status === "error") 
            {
              setState({ status: "idle" });
            }
          }}
        placeholder="Вставьте текст встречи здесь..."
        rows={1}
      />

      {/* Кнопка */}
      <button
        className="px-3 py-3 bg-blue-700 text-white rounded disabled:opacity-50 
        rounded-2xl animate-fade-in-up cursor-pointer"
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
        <div className="mt-6 bg-red-50 dark:bg-red-900/20 border border-red-200
        dark:border-red-800 rounded-xl p-4 flex items-start gap-3 animate-fade-in-up">
          <svg className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" 
          fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-red-800 dark:text-red-200 text-sm font-medium">{state.message}</p>
        </div>
)}
    </main>
  );
}