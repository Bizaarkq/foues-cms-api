import type { DataMigration } from './runner';

/**
 * Issue #31: `category` was added to articles as required, with "news" as its
 * default. Strapi applies a default only to new entries, so older articles have
 * no category and a list filtered by "news" leaves them out.
 */
const migration: DataMigration = {
  name: '014-article-category',

  async up(strapi) {
    const updated = await strapi.db
      .connection('articles')
      .whereNull('category')
      .update({ category: 'news' });

    strapi.log.info(`[data-migrations] Set the category of ${updated} article(s) to "news".`);
  },
};

export default migration;
