import { QuestionPack, QuestionPackSummary } from '../types';

export async function getHealth(): Promise<{ localIp: string | null; serverPort: number; clientPort: number }> {
  const response = await fetch('/api/health');
  return response.json();
}

export async function listPacks(): Promise<QuestionPackSummary[]> {
  const response = await fetch('/api/question-packs');
  return response.json();
}

export async function loadPack(id: string): Promise<QuestionPack> {
  const response = await fetch(`/api/question-packs/${id}`);
  if (!response.ok) throw new Error('Could not load pack');
  return response.json();
}

export async function savePack(pack: QuestionPack): Promise<QuestionPack> {
  const response = await fetch(`/api/question-packs/${pack.id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pack),
  });
  if (!response.ok) throw new Error('Could not save pack');
  return response.json();
}
