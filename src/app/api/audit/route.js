import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const auditSchema = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.INTEGER,
      description: "Overall accessibility score from 0 to 100.",
    },
    wcagLevel: {
      type: Type.STRING,
      description:
        "Estimated WCAG status, e.g., 'WCAG 2.1 AA Ready', 'Needs AA Fixes', or 'Critical Barriers'.",
    },
    summary: {
      type: Type.STRING,
      description:
        "Concise 1-2 sentence overview of the main accessibility strengths and barriers.",
    },
    issues: {
      type: Type.ARRAY,
      description: "List of detected accessibility issues.",
      items: {
        type: Type.OBJECT,
        properties: {
          severity: {
            type: Type.STRING,
            description: "One of: 'Critical', 'Warning', or 'Suggestion'",
          },
          category: {
            type: Type.STRING,
            description:
              "E.g., 'Color Contrast', 'Screen Reader / ARIA', 'Semantic HTML', 'Alt Text', 'Keyboard / Focus', 'Microcopy'",
          },
          title: {
            type: Type.STRING,
            description: "Short title of the issue.",
          },
          impact: {
            type: Type.STRING,
            description:
              "How this barrier affects real users (e.g., low-vision or screen-reader users).",
          },
          recommendation: {
            type: Type.STRING,
            description: "Clear actionable step to fix the issue.",
          },
        },
        required: [
          "severity",
          "category",
          "title",
          "impact",
          "recommendation",
        ],
      },
    },
    fixedCode: {
      type: Type.STRING,
      description:
        "Complete, improved, copy-ready HTML/Tailwind snippet fixing all detected issues. If a screenshot was provided, generate clean accessible HTML/Tailwind markup representing the improved UI.",
    },
    altTextSuggestions: {
      type: Type.ARRAY,
      description:
        "Suggested descriptive alt texts or ARIA labels for visual elements found.",
      items: {
        type: Type.STRING,
      },
    },
  },
  required: [
    "score",
    "wcagLevel",
    "summary",
    "issues",
    "fixedCode",
    "altTextSuggestions",
  ],
};

export async function POST(request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in .env.local" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { mode, code, imageBase64, mimeType, contextNote } = body;

    const systemPrompt = `You are AccessLens AI, a senior web accessibility (WCAG 2.1 AA/AAA) auditor and frontend engineer.
Analyze the provided UI code or UI screenshot thoroughly for:
1. Color contrast and text readability
2. Missing or vague alt-text and ARIA labels
3. Non-semantic HTML (e.g., clickable divs instead of buttons/links, missing landmarks/headings)
4. Keyboard navigation and focus visibility
5. Confusing microcopy or ambiguous button/form labels

Be specific, practical, and honest. Always provide clean, production-ready accessible HTML + Tailwind CSS in fixedCode.`;

    const contents = [];

    if (mode === "image" && imageBase64) {
      contents.push({
        inlineData: {
          data: imageBase64,
          mimeType: mimeType || "image/png",
        },
      });
      contents.push(
        `${systemPrompt}\n\nAudit this UI screenshot for visual accessibility, contrast, hierarchy, and screen-reader gaps.${
          contextNote ? ` Additional context: ${contextNote}` : ""
        }`
      );
    } else if (code && code.trim()) {
      contents.push(
        `${systemPrompt}\n\nAudit this HTML/Tailwind/JSX snippet and return the structured report plus fixed accessible code:\n\n\`\`\`html\n${code}\n\`\`\``
      );
    } else {
      return NextResponse.json(
        { error: "Please provide either HTML/Tailwind code or a UI screenshot." },
        { status: 400 }
      );
    }

    const response = await ai.models.generateContent({
    //   model: "gemini-2.5-flash",
    model: "gemini-3.5-flash-lite",
      contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: auditSchema,
        temperature: 0.2,
      },
    });

    const parsedReport = JSON.parse(response.text);
    return NextResponse.json(parsedReport);
  } catch (error) {
    console.error("Audit API Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to run accessibility audit." },
      { status: 500 }
    );
  }
}