import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type { AIAnalysisResult, Task, TeamMember, ProjectMeta } from './src/types/project.ts';
import { buildProjectChatContext, runHeuristicAnalysis } from './src/utils/projectLogic.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface AnalyzeRequestBody {
  tasks: Task[];
  team: TeamMember[];
  project: ProjectMeta;
  currentDate?: string;
}

interface ChatHistoryEntry {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatRequestBody {
  question: string;
  history?: ChatHistoryEntry[];
  tasks: Task[];
  team: TeamMember[];
  project: ProjectMeta;
  currentDate?: string;
}

function getValidApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

async function analyzeWithGemini(
  apiKey: string,
  payload: AnalyzeRequestBody
): Promise<AIAnalysisResult> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const referenceDate = payload.currentDate || new Date().toISOString().slice(0, 10);

  const systemInstruction = `You are a Principal Engineering Program Manager analyzing an active software delivery sprint for "${payload.project.name}" (Client: ${payload.project.client}).
Today's date is ${referenceDate}.
Return strictly structured JSON evaluating:
1. executiveSummary: 2 crisp sentences summarizing sprint health, schedule risk, and overall readiness.
2. bottlenecks: Identify overdue tasks, blocked tasks, and tasks due within 48 hours on the critical path. Flag overloaded team members using exact member names and hours.
3. priorityQueue: Rank the top 5 pending (non-Completed) tasks in exact execution order (rank 1 to 5) with concrete deadline & dependency reasoning.
4. rebalancingSuggestions: Propose 1 to 2 concrete task reassignments from an overloaded team member to a team member with available capacity. Use exact taskId, fromAssigneeId, and toAssigneeId values from the input JSON.`;

  const promptPayload = {
    referenceDate,
    project: payload.project,
    team: payload.team.map((m) => ({
      id: m.id,
      name: m.name,
      usn: m.usn,
      role: m.role,
      weeklyCapacityHours: m.weeklyCapacityHours,
    })),
    tasks: payload.tasks,
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze this live sprint state and return bottleneck alerts, top 5 priority queue, and workload rebalancing actions:\n${JSON.stringify(promptPayload)}`,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          executiveSummary: { type: Type.STRING },
          bottlenecks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                taskId: { type: Type.STRING },
                taskTitle: { type: Type.STRING },
                assigneeName: { type: Type.STRING },
                severity: { type: Type.STRING },
                delayRiskReason: { type: Type.STRING },
                overloadedMemberFlag: { type: Type.STRING },
              },
              required: ['taskId', 'taskTitle', 'assigneeName', 'severity', 'delayRiskReason'],
            },
          },
          priorityQueue: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                taskId: { type: Type.STRING },
                taskTitle: { type: Type.STRING },
                assigneeName: { type: Type.STRING },
                deadline: { type: Type.STRING },
                priority: { type: Type.STRING },
                reasoning: { type: Type.STRING },
              },
              required: ['rank', 'taskId', 'taskTitle', 'assigneeName', 'deadline', 'priority', 'reasoning'],
            },
          },
          rebalancingSuggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                taskId: { type: Type.STRING },
                taskTitle: { type: Type.STRING },
                fromAssigneeId: { type: Type.STRING },
                fromAssigneeName: { type: Type.STRING },
                toAssigneeId: { type: Type.STRING },
                toAssigneeName: { type: Type.STRING },
                impactHours: { type: Type.NUMBER },
                rationale: { type: Type.STRING },
              },
              required: [
                'taskId',
                'taskTitle',
                'fromAssigneeId',
                'fromAssigneeName',
                'toAssigneeId',
                'toAssigneeName',
                'impactHours',
                'rationale',
              ],
            },
          },
        },
        required: ['executiveSummary', 'bottlenecks', 'priorityQueue', 'rebalancingSuggestions'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response');
  }

  const parsed = JSON.parse(rawText);
  const validTaskIds = new Set(payload.tasks.map((t) => t.id));
  const validMemberIds = new Set(payload.team.map((m) => m.id));

  const normalizedRebalancing = (Array.isArray(parsed.rebalancingSuggestions) ? parsed.rebalancingSuggestions : [])
    .filter(
      (s: Record<string, unknown>) =>
        typeof s.taskId === 'string' &&
        validTaskIds.has(s.taskId) &&
        typeof s.toAssigneeId === 'string' &&
        validMemberIds.has(s.toAssigneeId)
    )
    .map((s: Record<string, unknown>, index: number) => ({
      id: `gemini-rebalance-${String(s.taskId)}-${String(s.toAssigneeId)}-${index}`,
      taskId: String(s.taskId),
      taskTitle: String(s.taskTitle ?? ''),
      fromAssigneeId: String(s.fromAssigneeId ?? ''),
      fromAssigneeName: String(s.fromAssigneeName ?? ''),
      toAssigneeId: String(s.toAssigneeId),
      toAssigneeName: String(s.toAssigneeName ?? ''),
      impactHours: Number(s.impactHours) || 4,
      rationale: String(s.rationale ?? ''),
      applied: false,
    }));

  const normalizedBottlenecks = (Array.isArray(parsed.bottlenecks) ? parsed.bottlenecks : []).map(
    (b: Record<string, unknown>) => {
      const sev = String(b.severity ?? 'High');
      const validSev = sev === 'Critical' || sev === 'High' || sev === 'Moderate' ? sev : 'High';
      return {
        taskId: String(b.taskId ?? ''),
        taskTitle: String(b.taskTitle ?? ''),
        assigneeName: String(b.assigneeName ?? ''),
        severity: validSev as 'Critical' | 'High' | 'Moderate',
        delayRiskReason: String(b.delayRiskReason ?? ''),
        overloadedMemberFlag: b.overloadedMemberFlag ? String(b.overloadedMemberFlag) : undefined,
      };
    }
  );

  const normalizedQueue = (Array.isArray(parsed.priorityQueue) ? parsed.priorityQueue : [])
    .slice(0, 5)
    .map((p: Record<string, unknown>, idx: number) => {
      const pri = String(p.priority ?? 'High');
      const validPri =
        pri === 'Critical' || pri === 'High' || pri === 'Medium' || pri === 'Low' ? pri : 'High';
      return {
        rank: Number(p.rank) || idx + 1,
        taskId: String(p.taskId ?? ''),
        taskTitle: String(p.taskTitle ?? ''),
        assigneeName: String(p.assigneeName ?? ''),
        deadline: String(p.deadline ?? ''),
        priority: validPri as 'Critical' | 'High' | 'Medium' | 'Low',
        reasoning: String(p.reasoning ?? ''),
      };
    });

  return {
    generatedAt: new Date().toISOString(),
    source: 'gemini',
    executiveSummary: String(parsed.executiveSummary ?? ''),
    bottlenecks: normalizedBottlenecks,
    priorityQueue: normalizedQueue,
    rebalancingSuggestions: normalizedRebalancing,
  };
}

async function askProjectQuestionWithGemini(
  apiKey: string,
  payload: ChatRequestBody
): Promise<{ answer: string; model: string }> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const refDate = payload.currentDate ? new Date(`${payload.currentDate}T00:00:00`) : new Date();
  const contextPayload = buildProjectChatContext(payload.tasks, payload.team, payload.project, refDate);

  const systemInstruction = `You are a helpful, concise Engineering Project Assistant embedded inside the "${payload.project.name}" dashboard (Client: ${payload.project.client}, ${payload.project.department}, ${payload.project.institution}).
Today's reference date is ${contextPayload.referenceDate}.
Answer the user's natural language question strictly using the live project state JSON below.
Rules:
- Ground every claim in the live tasks, team workload, and KPIs provided. Never invent task IDs, team members, or deadlines.
- When referencing tasks, cite the Task ID and Title (e.g., SB-102: Webhook Event Ingestion & Schema Validator), assignee name, priority, status, deadline / scheduleStatus, and blocker notes when relevant.
- Keep your answer crisp, direct, and easy to scan in a compact dashboard chat drawer (under ~160 words unless a full breakdown is explicitly asked for). Use plain sentences or short "- " bullet lines. Avoid raw markdown tables.
- If the task list has no matching items (e.g., 0 blocked tasks), state that clearly.

LIVE PROJECT CONTEXT JSON:
${JSON.stringify(contextPayload)}`;

  const sanitizedHistory = (Array.isArray(payload.history) ? payload.history : [])
    .filter(
      (entry): entry is ChatHistoryEntry =>
        Boolean(entry) &&
        (entry.role === 'user' || entry.role === 'assistant') &&
        typeof entry.text === 'string' &&
        entry.text.trim().length > 0
    )
    .slice(-8);

  const contents = [
    ...sanitizedHistory.map((entry) => ({
      role: entry.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: entry.text.trim() }],
    })),
    {
      role: 'user',
      parts: [{ text: payload.question.trim() }],
    },
  ];

  const model = 'gemini-4-hydrogen';
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini chat request timed out after 18s')), 18000)
      );

      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
        timeoutPromise,
      ]);

      const answer = (response.text ?? '').trim();
      if (!answer) {
        throw new Error('Gemini returned an empty answer');
      }

      return { answer, model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|timed out|ECONNRESET|fetch failed/i.test(msg);
      if (attempt < maxAttempts && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini chat request failed');
}


async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: Boolean(getValidApiKey()) });
  });

  app.post('/api/analyze', async (req, res) => {
    const body = req.body as Partial<AnalyzeRequestBody>;
    if (!body || !Array.isArray(body.tasks) || !Array.isArray(body.team) || !body.project) {
      res.status(400).json({ error: 'Invalid analysis payload: tasks, team, and project are required.' });
      return;
    }

    const payload: AnalyzeRequestBody = {
      tasks: body.tasks,
      team: body.team,
      project: body.project,
      currentDate: body.currentDate,
    };

    const refDate = payload.currentDate ? new Date(`${payload.currentDate}T00:00:00`) : new Date();
    const apiKey = getValidApiKey();

    if (!apiKey) {
      const heuristic = runHeuristicAnalysis(
        payload.tasks,
        payload.team,
        refDate,
        'No active GEMINI_API_KEY configured on server; executed deterministic heuristic risk engine.'
      );
      res.json(heuristic);
      return;
    }

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini request timed out after 15s')), 15000)
      );
      const geminiResult = await Promise.race([analyzeWithGemini(apiKey, payload), timeoutPromise]);
      res.json(geminiResult);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini API request failed';
      const fallback = runHeuristicAnalysis(
        payload.tasks,
        payload.team,
        refDate,
        `Gemini API unavailable (${message}); executed deterministic heuristic risk engine.`
      );
      res.json(fallback);
    }
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as Partial<ChatRequestBody>;
    const question = typeof body?.question === 'string' ? body.question.trim() : '';

    if (!question) {
      res.status(400).json({ error: 'Please enter a question about the project.' });
      return;
    }
    if (question.length > 2000) {
      res.status(400).json({ error: 'Question is too long (maximum 2000 characters).' });
      return;
    }
    if (!Array.isArray(body?.tasks) || !Array.isArray(body?.team) || !body?.project) {
      res.status(400).json({ error: 'Invalid chat payload: tasks, team, and project are required.' });
      return;
    }

    const apiKey = getValidApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const payload: ChatRequestBody = {
      question,
      history: body.history,
      tasks: body.tasks,
      team: body.team,
      project: body.project,
      currentDate: body.currentDate,
    };

    try {
      const result = await askProjectQuestionWithGemini(apiKey, payload);
      res.json({
        answer: result.answer,
        model: result.model,
        answeredAt: new Date().toISOString(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini chat request failed';
      if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(message)) {
        res.status(403).json({
          error: 'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
        res.status(429).json({
          error: 'Gemini API rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(502).json({
        error: `Unable to reach Gemini right now (${message}). Please try again.`,
      });
    }
  });


  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
