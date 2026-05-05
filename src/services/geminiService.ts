import { GoogleGenAI, Type } from "@google/genai";
import { ExtractionResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function extractTransactions(
  fileBase64: string,
  mimeType: string
): Promise<ExtractionResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("Gemini API Key is missing. Please configure it in the Secrets panel.");
  }

  const prompt = `
    Analyze this bank statement and extract all transactions and account information.
    
    1. Account Information:
    Look for "Account Holder", "Account Number", "Statement Period", "Opening Balance", and "Closing Balance".
    
    2. Transactions:
    Extract all transaction rows. 
    Include "Opening Balance" and "Closing Balance" if they appear in the transaction list.
    
    For each transaction:
    - Date (YYYY-MM-DD format)
    - Description (title or details)
    - Amount (number, positive for credits/income, negative for debits/expenses)
    - Category (Automatically classify into one of: Income, Food & Drink, Shopping, Transport, Bills, Entertainment, Transfer, Health, Education, Other, Balance)
    - Notes (any additional inferred context)

    Handle multiple pages if present. 
    Ensure dates are normalized to YYYY-MM-DD.
    If the amount is a debit, make it negative. If it's a credit, keep it positive.
  `;

  try {
    console.log('Sending request to Gemini...');
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: fileBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            metadata: {
              type: Type.OBJECT,
              properties: {
                accountHolder: { type: Type.STRING },
                accountNumber: { type: Type.STRING },
                statementPeriod: { type: Type.STRING },
                openingBalance: { type: Type.NUMBER },
                closingBalance: { type: Type.NUMBER },
              }
            },
            transactions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING },
                  description: { type: Type.STRING },
                  amount: { type: Type.NUMBER },
                  category: { type: Type.STRING },
                  notes: { type: Type.STRING },
                },
                required: ["date", "description", "amount", "category"],
              },
            },
          },
          required: ["transactions", "metadata"],
        },
      },
    });

    console.log('Gemini response received');
    if (!response.text) {
      console.warn('Empty response from Gemini');
      return { metadata: {}, transactions: [] };
    }
    
    const result = JSON.parse(response.text);
    return {
      metadata: result.metadata || {},
      transactions: result.transactions || []
    };
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw new Error("Failed to extract data from the statement. Please ensure the file is clear and readable.");
  }
}
