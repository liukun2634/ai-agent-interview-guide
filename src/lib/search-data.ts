import {
  COLLECTION_LABELS,
  DOMAIN_MAP,
  QUESTION_TYPE_MAP,
  extractQuestionCode,
  getAllContent,
  type CodeLanguage,
  type CollectionKey,
  type DomainId,
  type QuestionType,
  type TargetLevel,
} from './navigation';
import { entryHref } from './paths';

export interface SearchRecord {
  id: string;
  slug: string;
  code: string;
  collection: CollectionKey;
  collectionLabel: string;
  title: string;
  shortTitle: string;
  summary: string;
  href: string;
  order: number;
  estimatedMinutes: number;
  tags: string[];
  targetLevels: TargetLevel[];
  codeLanguages: CodeLanguage[];
  hasCode: boolean;
  studyTrack?: string;
  domain?: DomainId;
  domainLabel?: string;
  questionType?: QuestionType;
  questionTypeLabel?: string;
  caseType?: 'casebook' | 'postmortem-gallery';
  domains?: DomainId[];
  guideType?: 'roadmap' | 'cheat-sheet';
  postmortems: string[];
}

export async function getAllSearchRecords(): Promise<SearchRecord[]> {
  const bundle = await getAllContent();
  const records: SearchRecord[] = [];

  bundle.guides.forEach((entry, idx) => {
    records.push({
      id: `guides/${entry.id}`,
      slug: entry.id,
      code: `G${String(idx + 1).padStart(2, '0')}`,
      collection: 'guides',
      collectionLabel: COLLECTION_LABELS.guides,
      title: entry.data.title,
      shortTitle: entry.data.shortTitle ?? entry.data.title,
      summary: entry.data.summary,
      href: entryHref('guides', entry.id),
      order: entry.data.order,
      estimatedMinutes: entry.data.estimatedMinutes,
      tags: entry.data.tags,
      targetLevels: entry.data.targetLevels,
      codeLanguages: [],
      hasCode: false,
      studyTrack: entry.data.studyTrack,
      guideType: entry.data.guideType,
      postmortems: entry.data.postmortems,
    });
  });

  for (const entry of bundle.knowledge) {
    const domMeta = DOMAIN_MAP[entry.data.domain];
    records.push({
      id: `knowledge/${entry.id}`,
      slug: entry.id,
      code: domMeta ? `D${domMeta.num}` : 'DOC',
      collection: 'knowledge',
      collectionLabel: COLLECTION_LABELS.knowledge,
      title: entry.data.title,
      shortTitle: entry.data.shortTitle ?? entry.data.title,
      summary: entry.data.summary,
      href: entryHref('knowledge', entry.id),
      order: entry.data.order,
      estimatedMinutes: entry.data.estimatedMinutes,
      tags: entry.data.tags,
      targetLevels: entry.data.targetLevels,
      codeLanguages: [],
      hasCode: entry.data.hasCode,
      studyTrack: entry.data.studyTrack,
      domain: entry.data.domain,
      domainLabel: domMeta?.shortLabel ?? entry.data.domain,
      postmortems: entry.data.postmortems,
    });
  }

  for (const entry of bundle.questions) {
    records.push({
      id: `questions/${entry.id}`,
      slug: entry.id,
      code: extractQuestionCode(entry.id, entry.data.order),
      collection: 'questions',
      collectionLabel: COLLECTION_LABELS.questions,
      title: entry.data.title,
      shortTitle: entry.data.shortTitle ?? entry.data.title,
      summary: entry.data.summary,
      href: entryHref('questions', entry.id),
      order: entry.data.order,
      estimatedMinutes: entry.data.estimatedMinutes,
      tags: entry.data.tags,
      targetLevels: entry.data.targetLevels,
      codeLanguages: entry.data.codeLanguages,
      hasCode: entry.data.codeLanguages.length > 0,
      studyTrack: entry.data.studyTrack,
      domain: entry.data.domain,
      domainLabel: DOMAIN_MAP[entry.data.domain]?.shortLabel ?? entry.data.domain,
      questionType: entry.data.questionType,
      questionTypeLabel:
        QUESTION_TYPE_MAP[entry.data.questionType]?.shortLabel ??
        entry.data.questionType,
      postmortems: entry.data.postmortems,
    });
  }

  bundle.cases.forEach((entry, idx) => {
    records.push({
      id: `cases/${entry.id}`,
      slug: entry.id,
      code: entry.data.caseType === 'postmortem-gallery' ? 'PM' : `C${String(idx + 1).padStart(2, '0')}`,
      collection: 'cases',
      collectionLabel: COLLECTION_LABELS.cases,
      title: entry.data.title,
      shortTitle: entry.data.shortTitle ?? entry.data.title,
      summary: entry.data.summary,
      href: entryHref('cases', entry.id),
      order: entry.data.order,
      estimatedMinutes: entry.data.estimatedMinutes,
      tags: entry.data.tags,
      targetLevels: entry.data.targetLevels,
      codeLanguages: [],
      hasCode: false,
      studyTrack: entry.data.studyTrack,
      caseType: entry.data.caseType,
      domains: entry.data.domains,
      domain: entry.data.domains[0],
      domainLabel: entry.data.domains
        .map((d) => DOMAIN_MAP[d]?.shortLabel ?? d)
        .join(' / '),
      postmortems: entry.data.postmortems,
    });
  });

  return records;
}
