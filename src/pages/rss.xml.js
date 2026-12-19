import rss from '@astrojs/rss';
import { getSortedPosts } from '../utils/posts';
import { withBase } from '../utils/url';

export async function GET(context) {
  const posts = await getSortedPosts();
  return rss({
    title: 'WAHAHA.BLOG',
    description: '在月之暗面，记录每一次微小的闪光。',
    site: new URL(withBase('/'), context.site ?? 'https://618lixin.github.io'),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `blog/${post.id}/`,
      categories: post.data.tags,
    })),
    customData: '<language>zh-CN</language>',
  });
}
