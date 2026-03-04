import { parseStringPromise } from 'xml2js';

export interface ArxivPaper {
  id: string;
  arxivId: string;
  title: string;
  authors: string[];
  abstract: string;
  published: string;
  updated: string;
  categories: string[];
  pdfUrl: string;
  absUrl: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  'cs.AI': '人工知能',
  'cs.LG': '機械学習',
  'cs.CL': '自然言語処理',
  'cs.CV': 'コンピュータビジョン',
  'cs.RO': 'ロボティクス',
  'cs.NE': 'ニューラルネットワーク',
  'stat.ML': '統計的機械学習',
  'cs.IR': '情報検索',
  'cs.HC': '人間コンピュータ相互作用',
};

export function getCategoryLabel(cat: string): string {
  return CATEGORY_LABELS[cat] || cat;
}

function extractArxivId(fullId: string): string {
  // e.g. http://arxiv.org/abs/2401.12345v1 -> 2401.12345
  const match = fullId.match(/abs\/([^v]+)/);
  return match ? match[1] : fullId;
}

export async function fetchArxivPapers(
  categories: string[] = ['cs.AI', 'cs.LG', 'cs.CL', 'cs.CV'],
  maxResults: number = 20,
  query?: string
): Promise<ArxivPaper[]> {
  const catQuery = categories.map((c) => `cat:${c}`).join('+OR+');
  const searchQuery = query
    ? `(${catQuery})+AND+all:${encodeURIComponent(query)}`
    : catQuery;

  const url = `https://export.arxiv.org/api/query?search_query=${searchQuery}&sortBy=submittedDate&sortOrder=descending&max_results=${maxResults}`;

  const res = await fetch(url, {
    headers: { 'User-Agent': 'AI-Paper-Reader/1.0' },
    next: { revalidate: 1800 }, // cache 30 min
  });

  if (!res.ok) throw new Error(`arxiv API error: ${res.status}`);

  const xml = await res.text();
  const parsed = await parseStringPromise(xml, { explicitArray: false });
  const feed = parsed.feed;

  if (!feed.entry) return [];

  const entries = Array.isArray(feed.entry) ? feed.entry : [feed.entry];

  return entries.map((entry: Record<string, unknown>): ArxivPaper => {
    const id = typeof entry.id === 'string' ? entry.id : '';
    const arxivId = extractArxivId(id);

    const authorRaw = entry.author as Record<string, string> | Record<string, string>[] | undefined;
    const authors: string[] = Array.isArray(authorRaw)
      ? authorRaw.map((a) => a.name)
      : authorRaw
      ? [authorRaw.name]
      : [];

    const categoryRaw = entry.category as { $: { term: string } } | { $: { term: string } }[] | undefined;
    const categories: string[] = Array.isArray(categoryRaw)
      ? categoryRaw.map((c) => c.$.term)
      : categoryRaw
      ? [categoryRaw.$.term]
      : [];

    const title = typeof entry.title === 'string' ? entry.title.replace(/\n/g, ' ').trim() : '';
    const abstract = typeof entry.summary === 'string' ? entry.summary.replace(/\n/g, ' ').trim() : '';
    const published = typeof entry.published === 'string' ? entry.published : '';
    const updated = typeof entry.updated === 'string' ? entry.updated : '';

    const linkRaw = entry.link as { $: { rel?: string; href: string } }[] | { $: { rel?: string; href: string } } | undefined;
    const links = Array.isArray(linkRaw) ? linkRaw : linkRaw ? [linkRaw] : [];
    const pdfLink = links.find((l) => l.$.rel === 'related' || l.$.href?.includes('pdf'));
    const absLink = links.find((l) => l.$.rel === 'alternate' || l.$.href?.includes('abs'));

    return {
      id: arxivId,
      arxivId,
      title,
      authors,
      abstract,
      published,
      updated,
      categories,
      pdfUrl: pdfLink?.$.href || `https://arxiv.org/pdf/${arxivId}`,
      absUrl: absLink?.$.href || `https://arxiv.org/abs/${arxivId}`,
    };
  });
}

export async function fetchArxivPaper(arxivId: string): Promise<ArxivPaper | null> {
  const url = `https://export.arxiv.org/api/query?id_list=${arxivId}`;

  const res = await fetch(url, {
    headers: { 'User-Agent': 'AI-Paper-Reader/1.0' },
    next: { revalidate: 3600 },
  });

  if (!res.ok) return null;

  const xml = await res.text();
  const parsed = await parseStringPromise(xml, { explicitArray: false });
  const feed = parsed.feed;

  if (!feed.entry) return null;

  const entry = Array.isArray(feed.entry) ? feed.entry[0] : feed.entry;
  const id = typeof entry.id === 'string' ? entry.id : '';
  const id2 = extractArxivId(id);

  const authorRaw = entry.author as Record<string, string> | Record<string, string>[] | undefined;
  const authors: string[] = Array.isArray(authorRaw)
    ? authorRaw.map((a) => a.name)
    : authorRaw
    ? [authorRaw.name]
    : [];

  const categoryRaw = entry.category as { $: { term: string } } | { $: { term: string } }[] | undefined;
  const categories: string[] = Array.isArray(categoryRaw)
    ? categoryRaw.map((c) => c.$.term)
    : categoryRaw
    ? [categoryRaw.$.term]
    : [];

  const linkRaw = entry.link as { $: { rel?: string; href: string } }[] | { $: { rel?: string; href: string } } | undefined;
  const links = Array.isArray(linkRaw) ? linkRaw : linkRaw ? [linkRaw] : [];
  const pdfLink = links.find((l) => l.$.rel === 'related' || l.$.href?.includes('pdf'));
  const absLink = links.find((l) => l.$.rel === 'alternate' || l.$.href?.includes('abs'));

  return {
    id: id2,
    arxivId: id2,
    title: (typeof entry.title === 'string' ? entry.title : '').replace(/\n/g, ' ').trim(),
    authors,
    abstract: (typeof entry.summary === 'string' ? entry.summary : '').replace(/\n/g, ' ').trim(),
    published: typeof entry.published === 'string' ? entry.published : '',
    updated: typeof entry.updated === 'string' ? entry.updated : '',
    categories,
    pdfUrl: pdfLink?.$.href || `https://arxiv.org/pdf/${id2}`,
    absUrl: absLink?.$.href || `https://arxiv.org/abs/${id2}`,
  };
}
