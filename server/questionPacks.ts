import { promises as fs } from 'node:fs';
import path from 'node:path';
import { QuestionPack } from './types';

const PACK_DIR = path.join(process.cwd(), 'data', 'question-packs');

function safeId(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'pack';
}

export async function listQuestionPacks() {
  await fs.mkdir(PACK_DIR, { recursive: true });
  const files = (await fs.readdir(PACK_DIR)).filter((file) => file.endsWith('.json') && file !== 'template.json');
  const packs = await Promise.all(
    files.map(async (file) => {
      const pack = await readQuestionPack(file.replace(/\.json$/, ''));
      return {
        id: pack.id,
        title: pack.title,
        description: pack.description ?? '',
        category: pack.category || 'General',
        subcategory: pack.subcategory || undefined,
        theme: pack.theme || undefined,
        decade: pack.decade || undefined,
        era: pack.era || undefined,
        year: pack.year || undefined,
        difficulty: pack.difficulty || undefined,
        count: pack.questions.length,
      };
    }),
  );
  return packs;
}

export async function readQuestionPack(id: string): Promise<QuestionPack> {
  const file = path.join(PACK_DIR, `${safeId(id)}.json`);
  const raw = await fs.readFile(file, 'utf8');
  const parsed = JSON.parse(raw) as QuestionPack;
  return {
    ...parsed,
    id: safeId(parsed.id || id),
    category: parsed.category || 'General',
    subcategory: parsed.subcategory || undefined,
    theme: parsed.theme || undefined,
    decade: parsed.decade || undefined,
    era: parsed.era || undefined,
    year: parsed.year || undefined,
    difficulty: parsed.difficulty || undefined,
    questions: parsed.questions.filter((question) => {
      return question.question && question.options?.length >= 2 && Number.isInteger(question.correctIndex);
    }),
  };
}

export async function writeQuestionPack(pack: QuestionPack): Promise<QuestionPack> {
  await fs.mkdir(PACK_DIR, { recursive: true });
  const normalized: QuestionPack = {
    id: safeId(pack.id || pack.title),
    title: pack.title || 'Untitled Pack',
    description: pack.description ?? '',
    category: pack.category || 'General',
    subcategory: pack.subcategory || undefined,
    theme: pack.theme || undefined,
    decade: pack.decade || undefined,
    era: pack.era || undefined,
    year: pack.year || undefined,
    difficulty: pack.difficulty || undefined,
    questions: pack.questions.map((question) => ({
      question: question.question,
      options: question.options.slice(0, 4),
      correctIndex: Math.min(Math.max(question.correctIndex, 0), Math.max(question.options.length - 1, 0)),
      category: question.category || undefined,
      difficulty: question.difficulty || undefined,
      timeLimit: Number(question.timeLimit) || 20,
      image: question.image || undefined,
      imageAttribution: question.imageAttribution || undefined,
    })),
  };
  await fs.writeFile(path.join(PACK_DIR, `${normalized.id}.json`), JSON.stringify(normalized, null, 2));
  return normalized;
}
