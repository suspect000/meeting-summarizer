"use client";

import { useState } from "react";
import { type Summary } from "@/lib/schema";
import { useRef, useEffect } from "react";
import { date } from "zod";


// Состояние UI
type UiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: Summary }
  | { status: "error"; message: string };

export default function Home() {
  const [text, setText] = useState(""); // текст встречи
  const [state, setState] = useState<UiState>({ status: "idle" });
  const [lastSubmittedText, setLastSubmittedText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);


  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // Сбрасываем высоту, чтобы получить правильную scrollHeight
    textarea.style.height = "auto";
    // Устанавливаем высоту по содержимому
    textarea.style.height = textarea.scrollHeight + "px";
  }, [text]);

  // Обработчик отправки
  async function handleSubmit() {
    // Валидация на клиенте
    const trimmedText = text.trim();

    if (trimmedText.length === 0) {
      setState({ status: "error", message: "Введите текст встречи" });
      return;
    }

    if (trimmedText.length < 50) {
      setState({
        status: "error",
        message: 
        "Слишком мало символов. Минимальный порог: 50."
      });
      return;
    }

    if (text.trim() === lastSubmittedText) {
      setState({
        status: "error",
        message:
          "Этот текст уже обработан. Измените текст или обновите страницу.",
      });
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

  // Вспомогательная функция для экранирования спецсимволов в XML
  function escapeXml(text: string): string {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  // Функция скачивания файла
  function handleDownload(format: "txt" | "xml") {
    if (state.status !== "success") return;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
    const timeStr = `${pad(now.getHours())}.${pad(now.getMinutes())}.${pad(now.getSeconds())}`;
    const stamp = `${dateStr}_${timeStr}`;

    const data = state.data;
    let content = "";
    let mimeType = "";
    let extension = "";

    if (format === "txt") {
      // Формируем текстовый отчёт
      content = `РЕЗЮМЕ ВСТРЕЧИ\nСформировано: ${dateStr} : ${timeStr}\n\n${data.summary}\n\nЗАДАЧИ:\n\n`;
      data.tasks.forEach((task, i) => {
        content += `${i + 1}. ${task.text}\n`;
        if (task.assignee) content += `   Ответственный: ${task.assignee}\n`;
        if (task.due) content += `   Срок: ${task.due}\n`;
        content += "\n";
      });
      mimeType = "text/plain;charset=utf-8";
      extension = "txt";
    } else {
      // Формируем XML
      content = `<?xml version="1.0" encoding="UTF-8"?>\n<meeting generated="${dateStr} : ${timeStr}">\n`;
      content += `  <summary>${escapeXml(data.summary)}</summary>\n`;
      content += "  <tasks>\n";
      data.tasks.forEach((task) => {
        content += "    <task>\n";
        content += `      <text>${escapeXml(task.text)}</text>\n`;
        if (task.assignee)
          content += `      <assignee>${escapeXml(task.assignee)}</assignee>\n`;
        if (task.due) content += `      <due>${escapeXml(task.due)}</due>\n`;
        content += "    </task>\n";
      });
      content += "  </tasks>\n</meeting>";
      mimeType = "application/xml;charset=utf-8";
      extension = "xml";
    }

    // Создаём файл в памяти браузера и инициируем скачивание
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `meeting-report_${stamp}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen p-8 max-w-3xl mx-auto">
      <h1 className="text-5xl font-bold mb-4 animate-fade-in-up">
        Саммари встречи
      </h1>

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
          if (state.status === "error") {
            setState({ status: "idle" });
          }
        }}
        placeholder="Вставьте текст встречи здесь..."
        rows={1}
      />

      <div className="flex justify-between items-center mb-3 text-sm justify-end">
        <span
          className={
            text.length === 0 ? "invisible" : "text-gray-500 dark:text-gray-400"
          }
        >
          {text.length} символов всего
        </span>
      </div>

      {/* Кнопка */}
      <div className="mt-6 flex flex-col gap-3">
        <button
          className="px-8 py-3 bg-blue-700 text-white font-semibold rounded-2xl hover:bg-blue-800 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all shadow-md hover:shadow-lg cursor-pointer animate-fade-in-up"
          onClick={handleSubmit}
          disabled={state.status === "loading"}
        >
          {state.status === "loading" ? (
            <span className="flex items-center justify-center gap-3">
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              Анализируем текст...
            </span>
          ) : (
            "Суммаризировать"
          )}
        </button>
      </div>

      {/* Панель ожидания */}
      {state.status === "loading" && (
        <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 animate-fade-in">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 border-4 border-blue-200 dark:border-blue-800 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin"></div>
            <div className="flex-1">
              <p className="text-blue-900 dark:text-blue-100 font-semibold">
              Анализируем текст встречи...
              </p>
              <p className="text-blue-700 dark:text-blue-300 text-sm mt-1">
              Это может занять несколько секунд
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Результат */}
      {state.status === "success" && (
        <div className="mt-8 space-y-6">
          {/* Резюме */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 animate-fade-in-up animation-delay-200">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Резюме встречи
            </h2>
            <p className="text-gray-700 dark:text-gray-300 text-lg leading-relaxed">
              {state.data.summary}
            </p>
          </div>

          {/* Задачи */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 animate-fade-in-up animation-delay-400">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Задачи
            </h2>
            {state.data.tasks.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 italic">
                Задачи не обсуждались
              </p>
            ) : (
              <ul className="space-y-3">
                {state.data.tasks.map((task, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                  >
                    <span className="flex-shrink-0 w-6 h-6 bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center text-sm font-bold">
                      {i + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-gray-900 dark:text-gray-100">
                        {task.text}
                      </p>
                      {task.assignee && (
                        <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                          Ответственный: {task.assignee}
                        </p>
                      )}
                      {task.due && (
                        <p className="text-sm text-orange-600 dark:text-orange-400">
                          Срок: {task.due}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Кнопки скачивания */}
          <div className="flex flex-col gap-3 mb-10 animate-fade-in animation-delay-600">
            <button
              onClick={() => handleDownload("txt")}
              className="px-5 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-sm hover:shadow-md"
            >
              Скачать TXT
            </button>
            <button
              onClick={() => handleDownload("xml")}
              className="px-5 py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-sm hover:shadow-md"
            >
              Скачать XML
            </button>
          </div>
        </div>
      )}

      {/* Ошибка */}
      {state.status === "error" && (
        <div
          className="mt-6 bg-red-50 dark:bg-red-900/20 border border-red-200
        dark:border-red-800 rounded-xl p-4 flex items-start gap-3 animate-fade-in-up"
        >
          <svg
            className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="text-red-800 dark:text-red-200 text-sm font-medium">
            {state.message}
          </p>
        </div>
      )}
    </main>
  );
}