import {
  COLLECTION_LABELS,
  DOMAIN_MAP,
  QUESTION_TYPE_MAP,
  getAllContent,
  type CollectionKey,
  type DomainId,
  type Priority,
  type QuestionType,
} from './navigation';
import { entryHref } from './paths';

export interface SearchRecord {
  id: string;
  slug: string;
  collection: CollectionKey;
  collectionLabel: string;
  title: string;
  shortTitle: string;
  summary: string;
  href: string;
  priority: Priority;
  order: number;
  estimatedMinutes: number;
  tags: string[];
  domain?: DomainId;
  domainLabel?: string;
  questionType?: QuestionType;
  questionTypeLabel?: string;
  targetLevels?: string[];
  caseType?: 'casebook' | 'postmortem-gallery';
  domains?: DomainId[];
  guideType?: 'roadmap' | 'cheat-sheet';
  postmortems: string[];
}

export async function getAllSearchRecords(): Promise<SearchRecord[]> {
  const bundle = await getAllContent();
  const records: SearchRecord[] = [];

  for (const entry of bundle.guides) {
    records.push({
      id: `guides/${entry.id}`,
      slug: entry.id,
      collection: 'guides',
      collectionLabel: COLLECTION_LABELS.guides,
      title: entry.data.title,
      shortTitle: entry.data.shortTitle ?? entry.data.title,
      summary: entry.data.summary,
      href: entryHref('guides', entry.id),
      priority: entry.data.priority,
      order: entry.data.order,
      estimatedMinutes: entry.data.estimatedMinutes,
      tags: entry.data.tags,
      guideType: entry.data.guideType,
      postmortems: entry.data.postmortems,
    });
  }

  for (const entry of bundle.knowledge) {
    records.push({
      id: `knowledge/${entry.id}`,
      slug: entry.id,
      collection: 'knowledge',
      collectionLabel: COLLECTION_LABELS.knowledge,
      title: entry.data.title,
      shortTitle: entry.data.shortTitle ?? entry.data.title,
      summary: entry.data.summary,
      href: entryHref('knowledge', entry.id),
      priority: entry.data.priority,
      order: entry.data.order,
      estimatedMinutes: entry.data.estimatedMinutes,
      tags: entry.data.tags,
      domain: entry.data.domain,
      domainLabel: DOMAIN_MAP[entry.data.domain]?.shortLabel ?? entry.data.domain,
      postmortems: entry.data.postmortems,
    });
  }

  for (const entry of bundle.questions) {
    records.push({
      id: `questions/${entry.id}`,
      slug: entry.id,
      collection: 'questions',
      collectionLabel: COLLECTION_LABELS.questions,
      title: entry.data.title,
      shortTitle: entry.data.shortTitle ?? entry.data.title,
      summary: entry.data.summary,
      href: entryHref('questions', entry.id),
      priority: entry.data.priority,
      order: entry.data.order,
      estimatedMinutes: entry.data.estimatedMinutes,
      tags: entry.data.tags,
      domain: entry.data.domain,
      domainLabel: DOMAIN_MAP[entry.data.domain]?.shortLabel ?? entry.data.domain,
      questionType: entry.data.questionType,
      questionTypeLabel:
        QUESTION_TYPE_MAP[entry.data.questionType]?.shortLabel ??
        entry.data.questionType,
      targetLevels: entry.data.targetLevels,
      postmortems: entry.data.postmortems,
    });
  }

  for (const entry of bundle.cases) {
    records.push({
      id: `cases/${entry.id}`,
      slug: entry.id,
      collection: 'cases',
      collectionLabel: COLLECTION_LABELS.cases,
      title: entry.data.title,
      shortTitle: entry.data.shortTitle ?? entry.data.title,
      summary: entry.data.summary,
      href: entryHref('cases', entry.id),
      priority: entry.data.priority,
      order: entry.data.order,
      estimatedMinutes: entry.data.estimatedMinutes,
      tags: entry.data.tags,
      caseType: entry.data.caseType,
      domains: entry.data.domains,
      domain: entry.data.domains[0],
      domainLabel: entry.data.domains
        .map((d) => DOMAIN_MAP[d]?.shortLabel ?? d)
        .join(' / '),
      postmortems: entry.data.postmortems,
    });
  }

  return records;
}
