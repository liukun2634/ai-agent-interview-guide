import { getCollection, type CollectionEntry } from 'astro:content';
import { entryHref, withBase } from './paths';

export type Priority = 'P0' | 'P1' | 'P2';
export type Severity = 'SEV-1' | 'SEV-2';
export type TargetLevel = 'L4' | 'L5' | 'L6';
export type CodeLanguage = 'ts' | 'python';
export type CollectionKey = 'guides' | 'knowledge' | 'questions' | 'cases';
export type DomainId =
  | '01-runtime'
  | '02-tools-mcp'
  | '03-context-memory'
  | '04-planning-multi-agent'
  | '05-eval-posttraining'
  | '06-safety-security'
  | '07-observability-ops'
  | '08-system-design';
export type QuestionType = 'conceptual' | 'coding' | 'debugging' | 'system-design';
export type PostmortemId =
  | 'PM-01'
  | 'PM-02'
  | 'PM-03'
  | 'PM-04'
  | 'PM-05'
  | 'PM-06'
  | 'PM-07'
  | 'PM-08';

export interface DomainMeta {
  id: DomainId;
  num: string;
  label: string;
  shortLabel: string;
  tagline: string;
  firstSlug: string;
}

export interface DomainSummary extends DomainMeta {
  href: string;
  totalCount: number;
  questionCount: number;
}

export interface QuestionTypeMeta {
  id: QuestionType;
  label: string;
  shortLabel: string;
  description: string;
}

export interface PostmortemMeta {
  id: PostmortemId;
  title: string;
  anchor: string;
  category: string;
  severity: Severity;
}

export interface NavItem {
  itemId: string; // e.g. "knowledge/01-runtime/agent-loop"
  id: string;
  collection: CollectionKey;
  title: string;
  shortTitle: string;
  href: string;
  order: number;
  estimatedMinutes: number;
  domain?: DomainId;
  questionType?: QuestionType;
  code?: string;
  typeBadge?: string;
}

export interface SidebarGroup {
  id: string;
  label: string;
  shortLabel?: string;
  badge?: string;
  collection: CollectionKey;
  href: string;
  items: NavItem[];
  questions?: NavItem[];
}

export interface DomainUnit extends DomainMeta {
  href: string;
  knowledge: CollectionEntry<'knowledge'>[];
  questions: CollectionEntry<'questions'>[];
  postmortems: Array<PostmortemMeta & { href: string }>;
}

export interface CrossTrackLink {
  code: string;
  title: string;
  badge: string;
  badgeKind: 'knowledge' | QuestionType;
  href: string;
}

export interface AllContentBundle {
  guides: CollectionEntry<'guides'>[];
  knowledge: CollectionEntry<'knowledge'>[];
  questions: CollectionEntry<'questions'>[];
  cases: CollectionEntry<'cases'>[];
}

export interface RelatedLinkCard {
  itemId: string;
  title: string;
  summary: string;
  href: string;
  collection: CollectionKey | 'postmortem';
  collectionLabel: string;
  badgeText?: string;
  metaLabel?: string;
}

export function formatLevels(levels: readonly string[]): string {
  if (!levels || levels.length === 0) return '';
  const unique = Array.from(new Set(levels));
  if (unique.length === 1) return unique[0];
  if (unique.length === 3 && unique.includes('L4') && unique.includes('L5') && unique.includes('L6')) {
    return 'L4–L6';
  }
  if (unique.length === 2) {
    if (unique.includes('L4') && unique.includes('L5')) return 'L4–L5';
    if (unique.includes('L5') && unique.includes('L6')) return 'L5–L6';
  }
  return unique.join(' / ');
}

export function formatCodeLanguages(langs: readonly CodeLanguage[]): string {
  if (!langs || langs.length === 0) return '';
  return langs.map((l) => (l === 'ts' ? 'TS' : 'Py')).join(' · ');
}

export function extractQuestionCode(slug: string, fallbackOrder?: number): string {
  const m = slug.match(/(?:^|\/)(q\d+)/i);
  if (m) return m[1].toUpperCase();
  if (typeof fallbackOrder === 'number') {
    return `Q${String(fallbackOrder).padStart(2, '0')}`;
  }
  return 'Q';
}

export const COLLECTION_LABELS: Record<CollectionKey, string> = {
  guides: '备考路线',
  knowledge: '知识体系',
  questions: '实战真题',
  cases: '生产案例',
};

export const DOMAINS: DomainMeta[] = [
  {
    id: '01-runtime',
    num: '01',
    label: 'Agent 运行时与执行循环',
    shortLabel: '运行时循环',
    tagline: 'Agent Harness 循环、Durable Checkpointing、推理预算与受限解码税',
    firstSlug: '01-runtime/agent-loop',
  },
  {
    id: '02-tools-mcp',
    num: '02',
    label: '工具调用、CodeAct 与 MCP',
    shortLabel: '工具与 MCP',
    tagline: '渐进披露、CodeAct、MCP 生产安全、A2A 边界与执行沙箱隔离',
    firstSlug: '02-tools-mcp/tool-calling-and-codeact',
  },
  {
    id: '03-context-memory',
    num: '03',
    label: '上下文工程与记忆系统',
    shortLabel: '上下文与记忆',
    tagline: 'KV Cache 前缀命中、Compaction 策略、Files-as-Memory 与 Agentic RAG',
    firstSlug: '03-context-memory/context-engineering',
  },
  {
    id: '04-planning-multi-agent',
    num: '04',
    label: '规划、验证与多智能体编排',
    shortLabel: '规划与多智能体',
    tagline: '外部验证闭环、多智能体上下文隔离拓扑与级联失效防控',
    firstSlug: '04-planning-multi-agent/planning-and-reflection',
  },
  {
    id: '05-eval-posttraining',
    num: '05',
    label: '评测工程与后训练飞轮',
    shortLabel: '评测与后训练',
    tagline: 'Trajectory 评测、pass@k vs pass^k、Judge 校准与 SFT/RFT/RL 边界',
    firstSlug: '05-eval-posttraining/agent-evaluation',
  },
  {
    id: '06-safety-security',
    num: '06',
    label: '安全边界、护栏与 HITL',
    shortLabel: '安全与护栏',
    tagline: '间接提示注入、Lethal Trifecta 控制流隔离、Policy-as-Code 与分级审批',
    firstSlug: '06-safety-security/prompt-injection-trifecta',
  },
  {
    id: '07-observability-ops',
    num: '07',
    label: '可观测性、延迟与成本工程',
    shortLabel: '观测与运维',
    tagline: 'OpenTelemetry 语义追踪、Token/延迟建模、模型路由与三重硬熔断',
    firstSlug: '07-observability-ops/observability-and-tracing',
  },
  {
    id: '08-system-design',
    num: '08',
    label: '端到端 Agent 系统设计',
    shortLabel: '系统设计',
    tagline: '面试白板 6 步骨架、L4/L5/L6 分层评分标准与核心架构权衡',
    firstSlug: '08-system-design/agent-system-design-playbook',
  },
];

export const DOMAIN_MAP: Record<DomainId, DomainMeta> = Object.fromEntries(
  DOMAINS.map((d) => [d.id, d])
) as Record<DomainId, DomainMeta>;

export const QUESTION_TYPES: QuestionTypeMeta[] = [
  {
    id: 'conceptual',
    label: '概念与原理辨析',
    shortLabel: '概念辨析',
    description: '剖析运行时机制、协议边界与面试官最常用来区分背诵与实战的核心概念',
  },
  {
    id: 'coding',
    label: '编码手撕与协议实现',
    shortLabel: '编码手撕',
    description: '围绕状态循环、重试熔断、上下文裁剪与权限拦截的工程级代码实现',
  },
  {
    id: 'debugging',
    label: '线上故障排查与调优',
    shortLabel: '故障排查',
    description: '从异常 Trace、Token 暴涨、延迟长尾与工具误调用出发定位根因',
  },
  {
    id: 'system-design',
    label: '端到端系统设计',
    shortLabel: '系统设计',
    description: '45 分钟从业务约束、状态流转、工具安全到离线评测的完整架构方案',
  },
];

export const QUESTION_TYPE_MAP: Record<QuestionType, QuestionTypeMeta> =
  Object.fromEntries(QUESTION_TYPES.map((q) => [q.id, q])) as Record<
    QuestionType,
    QuestionTypeMeta
  >;

export const POSTMORTEMS: Record<PostmortemId, PostmortemMeta> = {
  'PM-01': {
    id: 'PM-01',
    title: '死循环与重试风暴导致预算击穿',
    anchor: 'pm-01',
    category: '运行时与终止边界',
    severity: 'SEV-1',
  },
  'PM-02': {
    id: 'PM-02',
    title: 'KV Cache 前缀静默失效与账单暴涨',
    anchor: 'pm-02',
    category: '上下文与成本',
    severity: 'SEV-1',
  },
  'PM-03': {
    id: 'PM-03',
    title: '致命三角间接注入导致数据外泄',
    anchor: 'pm-03',
    category: '安全与隔离边界',
    severity: 'SEV-1',
  },
  'PM-04': {
    id: 'PM-04',
    title: 'MCP Schema 膨胀导致工具误调用',
    anchor: 'pm-04',
    category: '工具路由与协议',
    severity: 'SEV-1',
  },
  'PM-05': {
    id: 'PM-05',
    title: '多 Agent Handoff 丢包与传话失真',
    anchor: 'pm-05',
    category: '多智能体编排',
    severity: 'SEV-2',
  },
  'PM-06': {
    id: 'PM-06',
    title: '未校准 Judge 放行线上静默回归',
    anchor: 'pm-06',
    category: '评测与回归门禁',
    severity: 'SEV-2',
  },
  'PM-07': {
    id: 'PM-07',
    title: '沙箱 IMDS SSRF 与环境变量明文凭据外泄',
    anchor: 'pm-07',
    category: '执行沙箱与基础设施安全',
    severity: 'SEV-1',
  },
  'PM-08': {
    id: 'PM-08',
    title: '长会话 Compaction 抹除硬约束与孤立 tool_call_id 死锁',
    anchor: 'pm-08',
    category: '上下文压缩与流式协议',
    severity: 'SEV-1',
  },
};

async function safeGetCollection<K extends CollectionKey>(
  name: K
): Promise<CollectionEntry<K>[]> {
  try {
    const entries = await getCollection(name);
    return [...entries].sort((a, b) => a.data.order - b.data.order);
  } catch {
    return [];
  }
}

export async function getAllContent(): Promise<AllContentBundle> {
  const [guides, knowledge, questions, cases] = await Promise.all([
    safeGetCollection('guides'),
    safeGetCollection('knowledge'),
    safeGetCollection('questions'),
    safeGetCollection('cases'),
  ]);
  return { guides, knowledge, questions, cases };
}

export function getDomainSummaries(bundle: AllContentBundle): DomainSummary[] {
  return DOMAINS.map((domain) => {
    const kItems = bundle.knowledge
      .filter((k) => k.data.domain === domain.id)
      .sort((a, b) => a.data.order - b.data.order);
    const qItems = bundle.questions.filter((q) => q.data.domain === domain.id);
    const firstEntry = kItems[0];
    const firstSlug = firstEntry ? firstEntry.id : domain.firstSlug;
    const href = firstEntry
      ? entryHref('knowledge', firstEntry.id)
      : withBase(`/knowledge/#domain-${domain.id}`);

    return {
      ...domain,
      firstSlug,
      href,
      totalCount: kItems.length,
      questionCount: qItems.length,
    };
  });
}

export const QUESTION_TYPE_COMPACT: Record<QuestionType, string> = {
  conceptual: '概念',
  coding: '手撕',
  debugging: '排障',
  'system-design': '设计',
};

const QUESTION_TYPE_RANK: Record<QuestionType, number> = {
  conceptual: 0,
  coding: 1,
  debugging: 2,
  'system-design': 3,
};

function sortQuestionsForDomain(
  items: CollectionEntry<'questions'>[]
): CollectionEntry<'questions'>[] {
  return [...items].sort((a, b) => {
    const ra = QUESTION_TYPE_RANK[a.data.questionType] ?? 99;
    const rb = QUESTION_TYPE_RANK[b.data.questionType] ?? 99;
    return ra !== rb ? ra - rb : a.data.order - b.data.order;
  });
}

export function getDomainUnits(bundle: AllContentBundle): DomainUnit[] {
  const publishedPMs = new Map(
    getPublishedPostmortems(bundle).map((pm) => [pm.id, pm])
  );

  return DOMAINS.map((domain) => {
    const knowledge = bundle.knowledge
      .filter((k) => k.data.domain === domain.id)
      .sort((a, b) => a.data.order - b.data.order);
    const questions = sortQuestionsForDomain(
      bundle.questions.filter((q) => q.data.domain === domain.id)
    );

    const pmIds = new Set<PostmortemId>();
    for (const k of knowledge) {
      for (const pm of k.data.postmortems ?? []) pmIds.add(pm as PostmortemId);
    }
    for (const q of questions) {
      for (const pm of q.data.postmortems ?? []) pmIds.add(pm as PostmortemId);
    }
    const postmortems = Array.from(pmIds)
      .sort()
      .map((id) => publishedPMs.get(id))
      .filter((pm): pm is PostmortemMeta & { href: string } => Boolean(pm));

    const firstEntry = knowledge[0];
    const href = firstEntry
      ? entryHref('knowledge', firstEntry.id)
      : withBase(`/knowledge/#domain-${domain.id}`);

    return {
      ...domain,
      firstSlug: firstEntry ? firstEntry.id : domain.firstSlug,
      href,
      knowledge,
      questions,
      postmortems,
    };
  });
}

export function getCrossTrackLinks(
  collection: CollectionKey,
  refs: {
    relatedKnowledge?: string[];
    relatedQuestions?: string[];
  },
  bundle: AllContentBundle
): CrossTrackLink[] {
  const links: CrossTrackLink[] = [];

  if (collection === 'knowledge' || collection === 'cases') {
    const qMap = new Map(bundle.questions.map((q) => [q.id, q]));
    for (const id of refs.relatedQuestions ?? []) {
      const q = qMap.get(id);
      if (!q) continue;
      links.push({
        code: extractQuestionCode(q.id, q.data.order),
        title: q.data.shortTitle ?? q.data.title,
        badge: QUESTION_TYPE_COMPACT[q.data.questionType] ?? '真题',
        badgeKind: q.data.questionType,
        href: entryHref('questions', q.id),
      });
    }
  } else if (collection === 'questions') {
    const kMap = new Map(bundle.knowledge.map((k) => [k.id, k]));
    for (const id of refs.relatedKnowledge ?? []) {
      const k = kMap.get(id);
      if (!k) continue;
      const d = DOMAIN_MAP[k.data.domain];
      links.push({
        code: d?.num ?? '原理',
        title: k.data.shortTitle ?? k.data.title,
        badge: '原理精讲',
        badgeKind: 'knowledge',
        href: entryHref('knowledge', k.id),
      });
    }
  }

  return links;
}

function toNavItem<K extends CollectionKey>(
  collection: K,
  entry: CollectionEntry<K>
): NavItem {
  const base: NavItem = {
    itemId: `${collection}/${entry.id}`,
    id: entry.id,
    collection,
    title: entry.data.title,
    shortTitle: entry.data.shortTitle ?? entry.data.title,
    href: entryHref(collection, entry.id),
    order: entry.data.order,
    estimatedMinutes: entry.data.estimatedMinutes,
  };
  if (collection === 'knowledge') {
    base.domain = (entry as CollectionEntry<'knowledge'>).data.domain;
  }
  if (collection === 'questions') {
    const q = entry as CollectionEntry<'questions'>;
    base.domain = q.data.domain;
    base.questionType = q.data.questionType;
    base.code = extractQuestionCode(q.id, q.data.order);
    base.typeBadge = QUESTION_TYPE_COMPACT[q.data.questionType];
  }
  return base;
}

export function buildSidebarGroups(bundle: AllContentBundle): SidebarGroup[] {
  const groups: SidebarGroup[] = [];

  if (bundle.guides.length > 0) {
    groups.push({
      id: 'guides',
      label: '备考路线与速查',
      shortLabel: '备考路线',
      collection: 'guides',
      href: withBase('/guides/'),
      items: bundle.guides.map((e) => toNavItem('guides', e)),
    });
  }

  for (const domain of DOMAINS) {
    const items = bundle.knowledge
      .filter((k) => k.data.domain === domain.id)
      .sort((a, b) => a.data.order - b.data.order)
      .map((e) => toNavItem('knowledge', e));
    const questions = sortQuestionsForDomain(
      bundle.questions.filter((q) => q.data.domain === domain.id)
    ).map((e) => toNavItem('questions', e));

    groups.push({
      id: `domain-${domain.id}`,
      label: `${domain.num} · ${domain.shortLabel}`,
      shortLabel: domain.shortLabel,
      badge: domain.num,
      collection: 'knowledge',
      href: withBase(`/knowledge/#domain-${domain.id}`),
      items,
      questions,
    });
  }

  if (bundle.cases.length > 0) {
    groups.push({
      id: 'cases',
      label: '生产案例与故障库',
      shortLabel: '生产案例',
      collection: 'cases',
      href: withBase('/cases/'),
      items: bundle.cases.map((e) => toNavItem('cases', e)),
    });
  }

  return groups;
}

export function getPrevNext<K extends CollectionKey>(
  collection: K,
  entries: CollectionEntry<K>[],
  currentId: string
): { prev: NavItem | null; next: NavItem | null } {
  let ordered = [...entries];

  if (collection === 'knowledge') {
    const domainRank = Object.fromEntries(DOMAINS.map((d, i) => [d.id, i]));
    ordered.sort((a, b) => {
      const ka = a as CollectionEntry<'knowledge'>;
      const kb = b as CollectionEntry<'knowledge'>;
      const da = domainRank[ka.data.domain] ?? 99;
      const db = domainRank[kb.data.domain] ?? 99;
      return da !== db ? da - db : ka.data.order - kb.data.order;
    });
  } else if (collection === 'questions') {
    const typeRank = Object.fromEntries(QUESTION_TYPES.map((q, i) => [q.id, i]));
    ordered.sort((a, b) => {
      const qa = a as CollectionEntry<'questions'>;
      const qb = b as CollectionEntry<'questions'>;
      const ta = typeRank[qa.data.questionType] ?? 99;
      const tb = typeRank[qb.data.questionType] ?? 99;
      return ta !== tb ? ta - tb : qa.data.order - qb.data.order;
    });
  } else {
    ordered.sort((a, b) => a.data.order - b.data.order);
  }

  const idx = ordered.findIndex((e) => e.id === currentId);
  if (idx === -1) return { prev: null, next: null };

  return {
    prev: idx > 0 ? toNavItem(collection, ordered[idx - 1]) : null,
    next: idx < ordered.length - 1 ? toNavItem(collection, ordered[idx + 1]) : null,
  };
}

export function getPostmortemGalleryHref(
  bundle: AllContentBundle,
  pmId: PostmortemId
): string {
  const gallery = bundle.cases.find((c) => c.data.caseType === 'postmortem-gallery');
  const anchor = POSTMORTEMS[pmId]?.anchor ?? pmId.toLowerCase();
  if (gallery) {
    return `${entryHref('cases', gallery.id)}#${anchor}`;
  }
  return withBase(`/cases/#${anchor}`);
}

export function getPublishedPostmortems(
  bundle: AllContentBundle
): Array<PostmortemMeta & { href: string }> {
  const gallery = bundle.cases.find((c) => c.data.caseType === 'postmortem-gallery');
  const body = gallery?.body ?? '';
  return (Object.keys(POSTMORTEMS) as PostmortemId[])
    .filter((id) => {
      const anchor = POSTMORTEMS[id].anchor;
      if (!body) {
        return Number(id.slice(-2)) <= 6;
      }
      return body.includes(`id="${anchor}"`) || body.includes(`id='${anchor}'`);
    })
    .map((id) => ({
      ...POSTMORTEMS[id],
      href: getPostmortemGalleryHref(bundle, id),
    }));
}

export function resolveRelatedItems(
  refs: {
    relatedKnowledge?: string[];
    relatedQuestions?: string[];
    relatedCases?: string[];
    postmortems?: string[];
  },
  bundle: AllContentBundle
): RelatedLinkCard[] {
  const cards: RelatedLinkCard[] = [];

  const kMap = new Map(bundle.knowledge.map((e) => [e.id, e]));
  const qMap = new Map(bundle.questions.map((e) => [e.id, e]));
  const cMap = new Map(bundle.cases.map((e) => [e.id, e]));

  for (const id of refs.relatedKnowledge ?? []) {
    const found = kMap.get(id);
    if (found) {
      cards.push({
        itemId: `knowledge/${found.id}`,
        title: found.data.title,
        summary: found.data.summary,
        href: entryHref('knowledge', found.id),
        collection: 'knowledge',
        collectionLabel: DOMAIN_MAP[found.data.domain]?.shortLabel ?? '知识体系',
        metaLabel: `${found.data.estimatedMinutes} min`,
      });
    }
  }

  for (const id of refs.relatedQuestions ?? []) {
    const found = qMap.get(id);
    if (found) {
      cards.push({
        itemId: `questions/${found.id}`,
        title: found.data.title,
        summary: found.data.summary,
        href: entryHref('questions', found.id),
        collection: 'questions',
        collectionLabel:
          QUESTION_TYPE_MAP[found.data.questionType]?.shortLabel ?? '实战真题',
        badgeText: extractQuestionCode(found.id, found.data.order),
        metaLabel: formatLevels(found.data.targetLevels),
      });
    }
  }

  for (const id of refs.relatedCases ?? []) {
    const found = cMap.get(id);
    if (found) {
      cards.push({
        itemId: `cases/${found.id}`,
        title: found.data.title,
        summary: found.data.summary,
        href: entryHref('cases', found.id),
        collection: 'cases',
        collectionLabel:
          found.data.caseType === 'postmortem-gallery' ? '故障复盘库' : '生产案例',
        metaLabel: `${found.data.estimatedMinutes} min`,
      });
    }
  }

  for (const pmId of refs.postmortems ?? []) {
    const meta = POSTMORTEMS[pmId as PostmortemId];
    if (meta) {
      cards.push({
        itemId: `postmortem/${meta.id}`,
        title: `${meta.id} · ${meta.title}`,
        summary: `典型线上故障解剖：${meta.category}`,
        href: getPostmortemGalleryHref(bundle, meta.id),
        collection: 'postmortem',
        collectionLabel: '故障复盘',
        badgeText: meta.id,
        metaLabel: meta.severity,
      });
    }
  }

  return cards;
}
