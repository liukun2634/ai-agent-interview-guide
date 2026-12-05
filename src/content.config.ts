import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const normalizeId = ({ entry }: { entry: string }) =>
  entry.replace(/\.mdx?$/, '').replace(/\\/g, '/');

export const priorityEnum = z.enum(['P0', 'P1', 'P2']);

export const domainEnum = z.enum([
  '01-runtime',
  '02-tools-mcp',
  '03-context-memory',
  '04-planning-multi-agent',
  '05-eval-posttraining',
  '06-safety-security',
  '07-observability-ops',
  '08-system-design',
]);

export const questionTypeEnum = z.enum([
  'conceptual',
  'coding',
  'debugging',
  'system-design',
]);

const postmortemIdSchema = z
  .string()
  .regex(/^PM-0[1-6]$/, 'Postmortem ID must match PM-01 through PM-06');

const sharedBaseFields = {
  title: z.string(),
  shortTitle: z.string().optional(),
  summary: z.string(),
  priority: priorityEnum,
  order: z.number(),
  estimatedMinutes: z.number().int().positive().default(10),
  tags: z.array(z.string()).default([]),
  relatedKnowledge: z.array(z.string()).default([]),
  relatedQuestions: z.array(z.string()).default([]),
  relatedCases: z.array(z.string()).default([]),
  postmortems: z.array(postmortemIdSchema).default([]),
};

const knowledge = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/knowledge',
    generateId: normalizeId,
  }),
  schema: z.object({
    ...sharedBaseFields,
    domain: domainEnum,
    mentalHurdle: z.string().optional(),
    hasCode: z.boolean().default(false),
    hasMath: z.boolean().default(false),
    diagramId: z.string().optional(),
  }),
});

const questions = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/questions',
    generateId: normalizeId,
  }),
  schema: z.object({
    ...sharedBaseFields,
    questionType: questionTypeEnum,
    domain: domainEnum,
    targetLevels: z.array(z.enum(['L4', 'L5', 'L6'])).default(['L5']),
    interviewerSignal: z.string().optional(),
    codeLanguages: z.array(z.enum(['ts', 'python'])).default([]),
  }),
});

const cases = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/cases',
    generateId: normalizeId,
  }),
  schema: z.object({
    ...sharedBaseFields,
    caseType: z.enum(['casebook', 'postmortem-gallery']),
    domains: z.array(domainEnum).default([]),
    diagramId: z.string().optional(),
  }),
});

const guides = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/guides',
    generateId: normalizeId,
  }),
  schema: z.object({
    ...sharedBaseFields,
    guideType: z.enum(['roadmap', 'cheat-sheet']),
  }),
});

export const collections = {
  knowledge,
  questions,
  cases,
  guides,
};
