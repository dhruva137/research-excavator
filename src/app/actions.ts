"use server";

import Groq from "groq-sdk";

export interface Author {
  authorId: string;
  name: string;
}

export interface Paper {
  paperId: string;
  title: string;
  abstract: string;
  year: number;
  url: string;
  authors: Author[];
}

export async function searchPapers(query: string): Promise<Paper[]> {
  const S2_API_URL = "https://api.semanticscholar.org/graph/v1/paper/search";
  
  try {
    const params = new URLSearchParams({
      query: query,
      fields: "title,abstract,authors,year,url",
      limit: "5"
    });
    
    const response = await fetch(`${S2_API_URL}?${params.toString()}`);
    
    if (!response.ok) {
      console.error("Semantic Scholar API error:", response.statusText);
      throw new Error("Failed to fetch papers");
    }
    
    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error("Error searching papers:", error);
    return [];
  }
}

export async function analyzeImplementationGaps(paperTitle: string, paperAbstract: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return "Error: GROQ_API_KEY is not configured in the environment variables. Please add it to your .env.local file to enable AI analysis.";
  }

  try {
    const groq = new Groq({ apiKey });

    const systemPrompt = `You are a post-doctoral researcher specializing in reproducing state-of-the-art academic papers.
Your task is to analyze the abstract of a given paper and extract key details in a highly structured Markdown format.
Focus specifically on identifying parts of the paper that are likely hidden "implementation details" not fully explained in the abstract or assumed as prior knowledge, potential "research gaps", and actionable "new angles".

Use exactly this format:
### 1. Assumed Implementation Details
(List things they probably did but didn't write about or omitted due to space limits. E.g. hyperparameter tuning sweeps, data cleaning methods, hidden baselines)

### 2. Research Gaps
(What the paper explicitly states as limitations OR what they clearly missed in their methodology)

### 3. Potential New Angles
(2-3 novel ways to build upon this paper's work)`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Title: ${paperTitle}\n\nAbstract: ${paperAbstract}` }
      ],
      model: "llama3-70b-8192",
      temperature: 0.2, // Low temperature for more analytical/structural output
      max_tokens: 1024,
    });

    return completion.choices[0]?.message?.content || "No analysis generated.";
  } catch (error: any) {
    console.error("Groq Analysis Error:", error);
    return `Error: Failed to perform AI analysis. ${error?.message || ''}`;
  }
}
