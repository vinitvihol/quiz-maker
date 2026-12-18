const crypto = require('crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { pool, query } = require('../db');
const { optionalAuth, requireAuth } = require('../middleware/auth');

const router = express.Router();

const GEMINI_CHAT_COMPLETIONS_URL =
  'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

async function callGeminiChatCompletion(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  const response = await fetch(GEMINI_CHAT_COMPLETIONS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.6,
      max_tokens: 4096,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `Gemini API error (${response.status}): ${errorText.slice(0, 300)}`
    );
  }

  return response.json();
}

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many quiz generation requests. Please wait 15 minutes and try again.' },
});

const uuidSchema = z.string().uuid();

const difficultyEnum = z.enum(['easy', 'medium', 'hard']);

const generateTextSchema = z.object({
  text: z.string().trim().min(1, 'Text is required').max(15000, 'Text must be 15,000 characters or less'),
  numQuestions: z.coerce.number().int().min(3).max(15).default(5),
  difficulty: difficultyEnum.default('medium'),
  sourceType: z.enum(['text', 'pdf']).default('text'),
  title: z.string().trim().min(1).max(120).optional(),
});

const generateTopicSchema = z.object({
  topic: z.string().trim().min(1, 'Topic is required').max(120, 'Topic must be 120 characters or less'),
  numQuestions: z.coerce.number().int().min(3).max(15).default(5),
  difficulty: difficultyEnum.default('medium'),
});

const submitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: uuidSchema,
        selectedIndex: z.number().int().min(-1).max(3).nullable(),
      })
    )
    .min(1, 'At least one answer is required')
    .max(50),
  displayName: z.string().trim().min(1).max(60).optional(),
});

const llmQuestionSchema = z.object({
  question: z.string().trim().min(1),
  options: z.array(z.string().trim().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(1),
});

const llmQuizSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  questions: z.array(llmQuestionSchema).min(1).max(15),
});

function createShareSlug() {
  return crypto.randomBytes(6).toString('base64url').slice(0, 8);
}

const QUIZ_JSON_CONTRACT = `Return ONLY a valid JSON object matching this exact schema:
{
  "title": "Concise quiz title (max 80 chars)",
  "questions": [
    {
      "question": "Clear question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Brief explanation of why that option is correct"
    }
  ]
}
Rules:
- "options" MUST contain exactly 4 distinct strings without letter prefixes like "A) ".
- "correctIndex" MUST be an integer 0, 1, 2, or 3 corresponding to the correct item in "options".`;

async function generateAndStoreQuiz({ prompt, titleFallback, topic, difficulty, sourceType, userId }) {
  const completion = await callGeminiChatCompletion(prompt);

  const rawContent = completion.choices?.[0]?.message?.content;
  if (!rawContent) {
    throw new Error('Empty response from AI provider');
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawContent);
  } catch {
    const match = rawContent.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error('AI response did not contain valid JSON');
    }
    parsedJson = JSON.parse(match[0]);
  }

  if (parsedJson && Array.isArray(parsedJson.questions)) {
    parsedJson.questions = parsedJson.questions.map((q) => ({
      question: q?.question,
      options: q?.options,
      correctIndex: q?.correctIndex ?? q?.correct_index,
      explanation: q?.explanation,
    }));
  }

  const validated = llmQuizSchema.safeParse(parsedJson);
  if (!validated.success) {
    const err = new Error('AI response failed schema validation');
    err.statusCode = 502;
    throw err;
  }

  const finalTitle = (validated.data.title || titleFallback).slice(0, 120);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let quizRow = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const shareSlug = createShareSlug();
      try {
        const quizInsert = await client.query(
          `INSERT INTO quizzes (share_slug, title, topic, difficulty, source_type, created_by)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id, share_slug, title, topic, difficulty, source_type, created_at`,
          [shareSlug, finalTitle, topic.slice(0, 120), difficulty, sourceType, userId || null]
        );
        quizRow = quizInsert.rows[0];
        break;
      } catch (err) {
        if (err.code !== '23505' || attempt === 4) {
          throw err;
        }
      }
    }

    const savedQuestions = [];
    for (let i = 0; i < validated.data.questions.length; i++) {
      const q = validated.data.questions[i];
      const qResult = await client.query(
        `INSERT INTO questions (quiz_id, position, question_text, options, correct_index, explanation)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6)
         RETURNING id, position, question_text, options`,
        [quizRow.id, i + 1, q.question, JSON.stringify(q.options), q.correctIndex, q.explanation]
      );
      const row = qResult.rows[0];
      savedQuestions.push({
        id: row.id,
        position: row.position,
        question: row.question_text,
        options: row.options,
      });
    }

    await client.query('COMMIT');

    return {
      quizId: quizRow.id,
      shareSlug: quizRow.share_slug,
      title: quizRow.title,
      topic: quizRow.topic,
      difficulty: quizRow.difficulty,
      questions: savedQuestions,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

router.post('/generate-quiz', aiLimiter, optionalAuth, async (req, res) => {
  const parsed = generateTextSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quiz request' });
  }

  const { text, numQuestions, difficulty, sourceType, title } = parsed.data;
  const fallbackTopic = title || text.replace(/\s+/g, ' ').slice(0, 60);

  const prompt = `You are a precision quiz generator. Based ONLY on the reference material below, create exactly ${numQuestions} multiple-choice questions at ${difficulty} difficulty.

${QUIZ_JSON_CONTRACT}

Reference material:
${text}`;

  try {
    const quiz = await generateAndStoreQuiz({
      prompt,
      titleFallback: title || `${sourceType.toUpperCase()} Quiz`,
      topic: fallbackTopic,
      difficulty,
      sourceType,
      userId: req.user?.id || null,
    });
    return res.status(201).json(quiz);
  } catch (err) {
    console.error('Generate quiz from text error:', err);
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status === 502 ? err.message : 'Failed to generate quiz' });
  }
});

router.post('/generate-quiz-topic', aiLimiter, optionalAuth, async (req, res) => {
  const parsed = generateTopicSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid topic request' });
  }

  const { topic, numQuestions, difficulty } = parsed.data;

  const prompt = `You are a precision quiz generator. Generate exactly ${numQuestions} engaging, accurate multiple-choice questions about "${topic}" at ${difficulty} difficulty.

${QUIZ_JSON_CONTRACT}`;

  try {
    const quiz = await generateAndStoreQuiz({
      prompt,
      titleFallback: `${topic} Quiz`,
      topic,
      difficulty,
      sourceType: 'topic',
      userId: req.user?.id || null,
    });
    return res.status(201).json(quiz);
  } catch (err) {
    console.error('Generate quiz from topic error:', err);
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status === 502 ? err.message : 'Failed to generate quiz' });
  }
});

router.get('/quizzes/:shareSlug', async (req, res) => {
  const shareSlug = String(req.params.shareSlug || '').trim();
  if (!/^[A-Za-z0-9_-]{4,32}$/.test(shareSlug)) {
    return res.status(400).json({ error: 'Invalid share slug' });
  }

  try {
    const quizRes = await query(
      `SELECT id, share_slug, title, topic, difficulty, source_type, created_at
       FROM quizzes
       WHERE share_slug = $1`,
      [shareSlug]
    );

    if (quizRes.rowCount === 0) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    const quizRow = quizRes.rows[0];
    const qRes = await query(
      `SELECT id, position, question_text, options
       FROM questions
       WHERE quiz_id = $1
       ORDER BY position ASC`,
      [quizRow.id]
    );

    return res.json({
      quizId: quizRow.id,
      shareSlug: quizRow.share_slug,
      title: quizRow.title,
      topic: quizRow.topic,
      difficulty: quizRow.difficulty,
      sourceType: quizRow.source_type,
      createdAt: quizRow.created_at,
      questions: qRes.rows.map((q) => ({
        id: q.id,
        position: q.position,
        question: q.question_text,
        options: q.options,
      })),
    });
  } catch (err) {
    console.error('Load shared quiz error:', err);
    return res.status(500).json({ error: 'Failed to load quiz' });
  }
});

router.post('/quizzes/:quizId/submit', optionalAuth, async (req, res) => {
  const { quizId } = req.params;
  const isWeakSpots = quizId === 'weak-spots';

  if (!isWeakSpots && !uuidSchema.safeParse(quizId).success) {
    return res.status(400).json({ error: 'Invalid quiz ID' });
  }

  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid submission payload' });
  }

  const answerMap = new Map();
  for (const item of parsed.data.answers) {
    const normalized = item.selectedIndex === -1 ? null : item.selectedIndex;
    answerMap.set(item.questionId, normalized);
  }

  const client = await pool.connect();
  try {
    let questionRows = [];
    let resolvedQuizId = null;

    if (isWeakSpots) {
      const submittedIds = Array.from(answerMap.keys());
      const qRes = await client.query(
        `SELECT id, correct_index, explanation
         FROM questions
         WHERE id = ANY($1::uuid[])`,
        [submittedIds]
      );
      if (qRes.rowCount === 0) {
        return res.status(404).json({ error: 'No matching questions found' });
      }
      const byId = new Map(qRes.rows.map((r) => [r.id, r]));
      questionRows = submittedIds.map((id) => byId.get(id)).filter(Boolean);
    } else {
      const quizCheck = await client.query('SELECT id FROM quizzes WHERE id = $1', [quizId]);
      if (quizCheck.rowCount === 0) {
        return res.status(404).json({ error: 'Quiz not found' });
      }
      resolvedQuizId = quizId;
      const qRes = await client.query(
        `SELECT id, correct_index, explanation
         FROM questions
         WHERE quiz_id = $1
         ORDER BY position ASC`,
        [quizId]
      );
      questionRows = qRes.rows;
    }

    if (questionRows.length === 0) {
      return res.status(400).json({ error: 'Quiz has no questions to grade' });
    }

    let score = 0;
    const results = questionRows.map((q) => {
      const selectedIndex = answerMap.has(q.id) ? answerMap.get(q.id) : null;
      const isCorrect = selectedIndex !== null && selectedIndex === q.correct_index;
      if (isCorrect) score += 1;
      return {
        questionId: q.id,
        selectedIndex,
        correctIndex: q.correct_index,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const total = questionRows.length;
    const percentage = Math.min(100, Math.round((score / total) * 100));
    const displayName =
      req.user?.displayName || parsed.data.displayName || 'Guest';

    await client.query('BEGIN');

    const attemptRes = await client.query(
      `INSERT INTO attempts (quiz_id, user_id, display_name, score, total, percentage)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [resolvedQuizId, req.user?.id || null, displayName, score, total, percentage]
    );
    const attemptId = attemptRes.rows[0].id;

    for (const r of results) {
      await client.query(
        `INSERT INTO attempt_answers (attempt_id, question_id, selected_index, is_correct)
         VALUES ($1, $2, $3, $4)`,
        [attemptId, r.questionId, r.selectedIndex, r.isCorrect]
      );
    }

    await client.query('COMMIT');

    return res.status(201).json({
      attemptId,
      score,
      total,
      percentage,
      results,
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Submit quiz error:', err);
    return res.status(500).json({ error: 'Failed to grade quiz' });
  } finally {
    client.release();
  }
});

function computeStreakDays(utcDateStrings) {
  if (!utcDateStrings || utcDateStrings.length === 0) return 0;

  const daySet = new Set(utcDateStrings);
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayKey = todayUtc.toISOString().slice(0, 10);

  const yesterdayUtc = new Date(todayUtc.getTime() - 86400000);
  const yesterdayKey = yesterdayUtc.toISOString().slice(0, 10);

  let cursor;
  if (daySet.has(todayKey)) {
    cursor = todayUtc;
  } else if (daySet.has(yesterdayKey)) {
    cursor = yesterdayUtc;
  } else {
    return 0;
  }

  let streak = 0;
  while (daySet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86400000);
  }
  return streak;
}

function formatHistoryRow(r) {
  return {
    attemptId: r.attempt_id,
    quizId: r.quiz_id,
    shareSlug: r.share_slug || null,
    title: r.title || 'Weak Spots Retry',
    topic: r.topic || 'Missed Questions',
    difficulty: r.difficulty || 'mixed',
    score: r.score,
    total: r.total,
    percentage: r.percentage,
    createdAt: r.created_at,
  };
}

router.get('/dashboard', requireAuth, async (req, res) => {
  const userId = req.user.id;

  try {
    const [statsRes, recent10Res, daysRes, weakCountRes, historyRes] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total_quizzes,
                COALESCE(ROUND(AVG(percentage)), 0)::int AS avg_accuracy
         FROM attempts
         WHERE user_id = $1`,
        [userId]
      ),
      query(
        `SELECT COALESCE(ROUND(AVG(percentage)), 0)::int AS recent_avg
         FROM (
           SELECT percentage
           FROM attempts
           WHERE user_id = $1
           ORDER BY created_at DESC
           LIMIT 10
         ) recent`,
        [userId]
      ),
      query(
        `SELECT DISTINCT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day_key
         FROM attempts
         WHERE user_id = $1
         ORDER BY day_key DESC
         LIMIT 365`,
        [userId]
      ),
      query(
        `SELECT COUNT(*)::int AS weak_count
         FROM (
           SELECT DISTINCT ON (aa.question_id) aa.is_correct
           FROM attempt_answers aa
           JOIN attempts a ON a.id = aa.attempt_id
           WHERE a.user_id = $1
           ORDER BY aa.question_id, a.created_at DESC, aa.id DESC
         ) latest
         WHERE latest.is_correct = false`,
        [userId]
      ),
      query(
        `SELECT a.id AS attempt_id, a.quiz_id, a.score, a.total, a.percentage, a.created_at,
                q.share_slug, q.title, q.topic, q.difficulty
         FROM attempts a
         LEFT JOIN quizzes q ON q.id = a.quiz_id
         WHERE a.user_id = $1
         ORDER BY a.created_at DESC
         LIMIT 20`,
        [userId]
      ),
    ]);

    const totalQuizzes = statsRes.rows[0]?.total_quizzes || 0;
    const avgAccuracy = statsRes.rows[0]?.avg_accuracy || 0;
    const recentAvg = recent10Res.rows[0]?.recent_avg || 0;
    const masteryScore =
      totalQuizzes === 0 ? 0 : Math.min(100, Math.round(recentAvg * 0.7 + avgAccuracy * 0.3));
    const streakDays = computeStreakDays(daysRes.rows.map((r) => r.day_key));
    const weakSpotCount = weakCountRes.rows[0]?.weak_count || 0;
    const history = historyRes.rows.map(formatHistoryRow);
    const recentQuiz = history.length > 0 ? history[0] : null;

    return res.json({
      masteryScore,
      totalQuizzes,
      avgAccuracy,
      streakDays,
      weakSpotCount,
      recentQuiz,
      history,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

router.get('/weak-spots', requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT latest.question_id, q.question_text, q.options, z.topic
       FROM (
         SELECT DISTINCT ON (aa.question_id)
                aa.question_id,
                aa.is_correct,
                a.created_at AS attempted_at
         FROM attempt_answers aa
         JOIN attempts a ON a.id = aa.attempt_id
         WHERE a.user_id = $1
         ORDER BY aa.question_id, a.created_at DESC, aa.id DESC
       ) latest
       JOIN questions q ON q.id = latest.question_id
       JOIN quizzes z ON z.id = q.quiz_id
       WHERE latest.is_correct = false
       ORDER BY latest.attempted_at DESC
       LIMIT 10`,
      [req.user.id]
    );

    return res.json({
      quizId: 'weak-spots',
      shareSlug: null,
      title: 'Weak Spots Retry',
      topic: 'Missed Questions',
      difficulty: 'mixed',
      questions: result.rows.map((row, idx) => ({
        id: row.question_id,
        position: idx + 1,
        question: row.question_text,
        options: row.options,
        topic: row.topic,
      })),
    });
  } catch (err) {
    console.error('Weak spots error:', err);
    return res.status(500).json({ error: 'Failed to load weak spots' });
  }
});

router.get('/history', requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT a.id AS attempt_id, a.quiz_id, a.score, a.total, a.percentage, a.created_at,
              q.share_slug, q.title, q.topic, q.difficulty
       FROM attempts a
       LEFT JOIN quizzes q ON q.id = a.quiz_id
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    return res.json({
      history: result.rows.map(formatHistoryRow),
    });
  } catch (err) {
    console.error('History error:', err);
    return res.status(500).json({ error: 'Failed to load history' });
  }
});

router.get('/leaderboard', async (req, res) => {
  const { quizId } = req.query;
  if (quizId !== undefined && !uuidSchema.safeParse(String(quizId)).success) {
    return res.status(400).json({ error: 'Invalid quizId query parameter' });
  }

  try {
    const params = [];
    let whereClause = '';
    if (quizId) {
      params.push(String(quizId));
      whereClause = 'WHERE a.quiz_id = $1';
    }

    const result = await query(
      `SELECT a.id AS attempt_id, a.quiz_id, a.display_name, a.score, a.total, a.percentage, a.created_at,
              q.share_slug, q.title AS quiz_title, q.topic
       FROM attempts a
       LEFT JOIN quizzes q ON q.id = a.quiz_id
       ${whereClause}
       ORDER BY a.percentage DESC, a.score DESC, a.created_at ASC
       LIMIT 10`,
      params
    );

    return res.json({
      leaderboard: result.rows.map((r) => ({
        attemptId: r.attempt_id,
        quizId: r.quiz_id,
        shareSlug: r.share_slug || null,
        quizTitle: r.quiz_title || 'Weak Spots Retry',
        topic: r.topic || 'Missed Questions',
        displayName: r.display_name,
        score: r.score,
        total: r.total,
        percentage: r.percentage,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    console.error('Leaderboard error:', err);
    return res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});

module.exports = router;
