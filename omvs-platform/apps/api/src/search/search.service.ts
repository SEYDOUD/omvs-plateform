import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@elastic/elasticsearch';

export interface SearchQueryDto {
  q?: string;
  type?: string;
  langue?: string;
  collection?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);
  private readonly client: Client;
  private readonly index = 'omvs_documents';

  constructor(private readonly config: ConfigService) {
    this.client = new Client({
      node: config.get('ELASTICSEARCH_NODE', 'http://elasticsearch:9200'),
    });
  }

  async search(query: SearchQueryDto) {
    const { q, type, langue, collection, dateFrom, dateTo, page = 1, limit = 10 } = query;

    const filters: any[] = [];
    if (type)       filters.push({ term: { type } });
    if (langue)     filters.push({ term: { langue } });
    if (collection) filters.push({ term: { collection } });
    if (dateFrom || dateTo) {
      const range: any = {};
      if (dateFrom) range.gte = dateFrom;
      if (dateTo)   range.lte = dateTo;
      filters.push({ range: { dateEdition: range } });
    }

    const must: any[] = q
      ? [{ multi_match: { query: q, fields: ['titre^3', 'resume^2', 'mots_cles^2', 'auteurs'], fuzziness: 'AUTO' } }]
      : [{ match_all: {} }];

    try {
      const res = await this.client.search({
        index: this.index,
        from: (page - 1) * limit,
        size: limit,
        query: { bool: { must, filter: filters } },
        highlight: {
          pre_tags: ['<mark>'],
          post_tags: ['</mark>'],
          fields: {
            titre:  { number_of_fragments: 1 },
            resume: { number_of_fragments: 2, fragment_size: 200 },
          },
        },
        sort: q ? ['_score'] : [{ dateEdition: { order: 'desc' } }],
      } as any);

      const total = typeof res.hits.total === 'number'
        ? res.hits.total
        : (res.hits.total as any)?.value ?? 0;

      const hits = res.hits.hits.map((h: any) => ({
        ...h._source,
        _id: h._id,
        _score: h._score,
        highlights: h.highlight ?? {},
      }));

      return { total, page, limit, hits };
    } catch (err) {
      this.logger.error('Erreur ES search:', err.message);
      return { total: 0, page, limit, hits: [] };
    }
  }

  async suggest(q: string): Promise<string[]> {
    if (!q || q.length < 2) return [];
    try {
      const res = await this.client.search({
        index: this.index,
        size: 6,
        _source: ['titre'],
        query: {
          multi_match: {
            query: q,
            fields: ['titre', 'mots_cles'],
            type: 'phrase_prefix',
          },
        },
      } as any);
      return res.hits.hits
        .map((h: any) => h._source?.titre as string)
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  async facets(filters: { type?: string; langue?: string; collection?: string }) {
    const must: any[] = [];
    if (filters.type)       must.push({ term: { type: filters.type } });
    if (filters.langue)     must.push({ term: { langue: filters.langue } });
    if (filters.collection) must.push({ term: { collection: filters.collection } });

    try {
      const res = await this.client.search({
        index: this.index,
        size: 0,
        query: must.length ? { bool: { filter: must } } : { match_all: {} },
        aggs: {
          types:       { terms: { field: 'type',       size: 30 } },
          langues:     { terms: { field: 'langue',     size: 10 } },
          collections: { terms: { field: 'collection', size: 30 } },
          annees: {
            date_histogram: {
              field: 'dateEdition',
              calendar_interval: 'year',
              format: 'yyyy',
              min_doc_count: 1,
              order: { _key: 'desc' },
            },
          },
        },
      } as any);

      const toBuckets = (key: string) =>
        ((res.aggregations?.[key] as any)?.buckets ?? [])
          .reduce((acc: any, b: any) => {
            acc[b.key_as_string ?? b.key] = b.doc_count;
            return acc;
          }, {} as Record<string, number>);

      return {
        type:       toBuckets('types'),
        langue:     toBuckets('langues'),
        collection: toBuckets('collections'),
        annee:      toBuckets('annees'),
      };
    } catch (err) {
      this.logger.error('Erreur ES facets:', err.message);
      return { type: {}, langue: {}, collection: {}, annee: {} };
    }
  }

  async moreLikeThis(resoludocId: string) {
    try {
      const res = await this.client.search({
        index: this.index,
        size: 3,
        query: {
          more_like_this: {
            fields: ['titre', 'resume', 'mots_cles'],
            like: [{ _index: this.index, _id: resoludocId }],
            min_term_freq: 1,
            max_query_terms: 12,
          },
        },
      } as any);
      return res.hits.hits.map((h: any) => ({ ...h._source, _id: h._id }));
    } catch {
      return [];
    }
  }

  async indexDocument(doc: any) {
    try {
      await this.client.index({
        index: this.index,
        id: doc.resoludocId,
        document: {
          resoludocId:       doc.resoludocId,
          titre:             doc.titre,
          resume:            doc.resume,
          dateEdition:       doc.dateEdition,
          type:              doc.type,
          collection:        doc.collection,
          source_collection: doc.source_collection,
          langue:            doc.langue,
          auteurs:           doc.auteurs,
          mots_cles:         doc.mots_cles,
          acces_chatbot:     doc.acces_chatbot,
        },
      });
    } catch (err) {
      this.logger.error('Erreur indexDocument ES:', err.message);
    }
  }

  async deleteDocument(resoludocId: string) {
    try {
      await this.client.delete({ index: this.index, id: resoludocId });
    } catch { /* ignore not-found */ }
  }
}
