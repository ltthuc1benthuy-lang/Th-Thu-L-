import fs from 'fs';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { CompetencyLevel, Grade, Question, TopicId } from '../src/types.ts';
import { LEVEL_CONFIG, getTopicMeta } from '../src/constants.ts';
import { sanitizeSvgMarkup } from '../src/utils/svgSafety.ts';

export interface GenerateFromPdfInput {
  pdfPath: string;
  pdfTitle: string;
  grade: Grade;
  topic: TopicId;
  level: CompetencyLevel;
  questionCount: number;
  pageNote?: string;
}

export interface GeneratedDraftLesson {
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  questions: Question[];
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa API trong mục Settings > Secrets để sử dụng tính năng AI tạo đề.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generateQuestionsFromPdf(
  input: GenerateFromPdfInput
): Promise<GeneratedDraftLesson> {
  const ai = getAiClient();
  const topicMeta = getTopicMeta(input.topic);
  const levelMeta = LEVEL_CONFIG[input.level];
  const count = Math.max(2, Math.min(12, Math.round(input.questionCount)));

  const essayTarget = input.level === 3 ? Math.floor(count / 2) : 0;
  const mcqTarget = count - essayTarget;

  const stats = fs.statSync(input.pdfPath);
  const maxInlineBytes = 18 * 1024 * 1024;
  let uploadedFileUri: string | null = null;
  let uploadedFileName: string | null = null;

  try {
    let pdfPart:
      | { inlineData: { mimeType: string; data: string } }
      | { fileData: { mimeType: string; fileUri: string } };

    if (stats.size <= maxInlineBytes) {
      const pdfBytes = fs.readFileSync(input.pdfPath);
      pdfPart = {
        inlineData: {
          mimeType: 'application/pdf',
          data: pdfBytes.toString('base64'),
        },
      };
    } else {
      const uploaded = await ai.files.upload({
        file: input.pdfPath,
        config: { mimeType: 'application/pdf', displayName: input.pdfTitle },
      });
      uploadedFileUri = uploaded.uri ?? null;
      uploadedFileName = uploaded.name ?? null;
      if (!uploadedFileUri) {
        throw new Error('Không thể tải tệp PDF lên dịch vụ xử lý tài liệu.');
      }
      pdfPart = {
        fileData: {
          mimeType: 'application/pdf',
          fileUri: uploadedFileUri,
        },
      };
    }

    const levelInstruction =
      input.level === 3
        ? `Cấp độ 3 – Giỏi: BẮT BUỘC tạo đúng ${mcqTarget} câu Trắc nghiệm ("mcq") đứng đầu và ${essayTarget} câu Tự luận ("essay") đứng sau (tỷ lệ 50% Trắc nghiệm - 50% Tự luận). Đối với câu Tự luận ("essay"), KHÔNG tạo options, mà phải cung cấp acceptableAnswers gồm các cách viết đáp án đúng (ví dụ ["18", "18 cm"]).`
        : `${levelMeta.nameVi}: BẮT BUỘC 100% là câu Trắc nghiệm ("mcq") với đúng 4 lựa chọn A, B, C, D. Không tạo câu essay.`;

    const gradeLabel =
      input.grade === 0 ? 'Mầm non (4–5 tuổi)' : `Khối ${input.grade}`;

    const calcHint =
      input.topic === 'calculations'
        ? input.level >= 3
          ? `\n   - Đặc biệt với chủ đề Phép tính (+ − × ÷) ở Cấp độ ${input.level}: BẮT BUỘC có các bài toán TRỘN hợp lý nhiều phép tính cộng, trừ, nhân, chia phù hợp với trình độ ${gradeLabel}.`
          : `\n   - Với chủ đề Phép tính (+ − × ÷) ở Cấp độ ${input.level}: tập trung rèn phép cộng, trừ, nhân, chia đúng chuẩn ${gradeLabel}.`
        : '';

    const promptText = `Bạn là chuyên gia ra đề Toán Tư Duy cho trẻ Mầm non và học sinh tiểu học (Khối 1 đến Khối 5).
Hãy đọc tài liệu PDF đính kèm ("${input.pdfTitle}").
${input.pageNote ? `Phạm vi / Ghi chú: ${input.pageNote}` : ''}

Nhiệm vụ của bạn:
1. Phân tích các dạng toán tư duy trong tài liệu PDF thuộc chủ đề **${topicMeta.nameVi} (${topicMeta.nameEn})** và điều chỉnh độ khó phù hợp với **${gradeLabel}**.
2. Tạo ra **${count} câu hỏi TƯƠNG TỰ MỚI HOÀN TOÀN** (thay đổi số liệu, tên nhân vật, đồ vật minh họa nhưng giữ nguyên bản chất tư duy toán học của dạng toán trong tài liệu tham khảo).
3. Tuân thủ nghiêm ngặt quy tắc định dạng của **${levelMeta.nameVi}**:
   - ${levelInstruction}
   - Độ khó phù hợp chính xác với ${gradeLabel} và ${levelMeta.nameVi}.${calcHint}
4. Viết đầy đủ cả Tiếng Việt (promptVi, explanationVi, textVi) và Tiếng Anh (promptEn, explanationEn, textEn).
5. Với câu hỏi hình học, cân thăng bằng, đếm hình/vật, dãy hình hoặc lưới ô vuông, hãy tạo thêm chuỗi SVG minh họa sắc nét trong trường svgDiagram (viewBox="0 0 320 180", dùng màu sạch sẽ #0284C7, #D97706, #0F172A trên nền #F8FAFC, không chứa script). Nếu không cần hình, để chuỗi rỗng "".
6. Đáp án toán học PHẢI chính xác 100%, lời giải từng bước dễ hiểu cho học sinh ${gradeLabel}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [pdfPart, { text: promptText }],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            titleVi: { type: Type.STRING },
            titleEn: { type: Type.STRING },
            descriptionVi: { type: Type.STRING },
            descriptionEn: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  promptVi: { type: Type.STRING },
                  promptEn: { type: Type.STRING },
                  svgDiagram: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        textVi: { type: Type.STRING },
                        textEn: { type: Type.STRING },
                      },
                      required: ['id', 'textVi', 'textEn'],
                    },
                  },
                  correctOption: { type: Type.STRING },
                  acceptableAnswers: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  explanationVi: { type: Type.STRING },
                  explanationEn: { type: Type.STRING },
                },
                required: [
                  'type',
                  'promptVi',
                  'promptEn',
                  'explanationVi',
                  'explanationEn',
                ],
              },
            },
          },
          required: [
            'titleVi',
            'titleEn',
            'descriptionVi',
            'descriptionEn',
            'questions',
          ],
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('AI không trả về dữ liệu câu hỏi. Vui lòng thử lại.');
    }

    const parsed = JSON.parse(rawText) as {
      titleVi: string;
      titleEn: string;
      descriptionVi: string;
      descriptionEn: string;
      questions: Array<{
        type: string;
        promptVi: string;
        promptEn: string;
        svgDiagram?: string;
        options?: Array<{ id: string; textVi: string; textEn: string }>;
        correctOption?: string;
        acceptableAnswers?: string[];
        explanationVi: string;
        explanationEn: string;
      }>;
    };

    const optionIds = ['A', 'B', 'C', 'D'] as const;

    const normalizedQuestions: Question[] = (parsed.questions || [])
      .slice(0, count)
      .map((q, idx) => {
        const shouldBeEssay = input.level === 3 && idx >= mcqTarget;
        const type = input.level === 3 ? (shouldBeEssay ? 'essay' : 'mcq') : 'mcq';
        const svg = sanitizeSvgMarkup(q.svgDiagram);

        if (type === 'essay') {
          const answers =
            q.acceptableAnswers && q.acceptableAnswers.length > 0
              ? q.acceptableAnswers.map((a) => String(a).trim()).filter(Boolean)
              : ['0'];
          return {
            id: `ai-q-${Date.now()}-${idx + 1}`,
            type: 'essay',
            promptVi: q.promptVi,
            promptEn: q.promptEn,
            svgDiagram: svg || undefined,
            acceptableAnswers: answers,
            explanationVi: q.explanationVi,
            explanationEn: q.explanationEn,
            points: 15,
          };
        }

        const rawOpts = Array.isArray(q.options) ? q.options : [];
        const options = optionIds.map((oid, optIdx) => {
          const matched = rawOpts.find((o) => o.id === oid) ?? rawOpts[optIdx];
          return {
            id: oid,
            textVi: matched?.textVi?.trim() || `Lựa chọn ${oid}`,
            textEn: matched?.textEn?.trim() || `Option ${oid}`,
          };
        });

        const validCorrect = optionIds.includes(q.correctOption as (typeof optionIds)[number])
          ? (q.correctOption as 'A' | 'B' | 'C' | 'D')
          : 'A';

        return {
          id: `ai-q-${Date.now()}-${idx + 1}`,
          type: 'mcq',
          promptVi: q.promptVi,
          promptEn: q.promptEn,
          svgDiagram: svg || undefined,
          options,
          correctOption: validCorrect,
          explanationVi: q.explanationVi,
          explanationEn: q.explanationEn,
          points: input.level === 4 ? 15 : 10,
        };
      });

    if (normalizedQuestions.length === 0) {
      throw new Error('Không trích xuất được câu hỏi hợp lệ từ PDF.');
    }

    return {
      titleVi: parsed.titleVi || `Khối ${input.grade} · ${topicMeta.nameVi} (Từ PDF)`,
      titleEn: parsed.titleEn || `Grade ${input.grade} · ${topicMeta.nameEn}`,
      descriptionVi:
        parsed.descriptionVi ||
        `Bộ câu hỏi sinh từ tài liệu "${input.pdfTitle}" theo chuẩn ${levelMeta.nameVi}.`,
      descriptionEn:
        parsed.descriptionEn ||
        `Questions generated from "${input.pdfTitle}" at ${levelMeta.nameEn}.`,
      questions: normalizedQuestions,
    };
  } finally {
    if (uploadedFileName) {
      try {
        await ai.files.delete({ name: uploadedFileName });
      } catch {
        // Ignore cleanup failures
      }
    }
  }
}
