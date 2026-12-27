// POST: текст → модель → JSON
import { NextRequest, NextResponse } from "next/server";
import { summarizeMeeting } from "@/lib/llm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const text = body.text;

    if (!text || typeof text !== "string" || text.trim() === "") {
      return NextResponse.json(
        { error: "Введите текст встречи" },
        { status: 400 }
      );
    }

    const result = await summarizeMeeting(text);
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Ошибка при обработке. Попробуйте ещё раз." },
      { status: 500 }
    );
  }
}