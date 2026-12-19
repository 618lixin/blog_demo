import { defineConfig } from 'astro/config';

export default defineConfig({
  // GitHub Pages 项目站点：https://618lixin.github.io/blog_demo/
  site: 'https://618lixin.github.io',
  base: '/blog_demo',
  markdown: {
    shikiConfig: {
      theme: {
        name: 'darkside-mono',
        type: 'dark',
        colors: {
          'editor.background': '#080808',
          'editor.foreground': '#d6d6d6',
        },
        settings: [
          {
            settings: {
              foreground: '#d6d6d6',
              background: '#080808',
            },
          },
          {
            scope: ['comment', 'punctuation.definition.comment', 'string.comment'],
            settings: { foreground: '#5c5c5c', fontStyle: 'italic' },
          },
          {
            scope: [
              'keyword',
              'keyword.control',
              'storage',
              'storage.type',
              'storage.modifier',
              'keyword.operator.new',
              'keyword.operator.expression',
              'entity.name.function.constructor',
            ],
            settings: { foreground: '#ffffff', fontStyle: 'bold' },
          },
          {
            scope: [
              'string',
              'string.quoted',
              'string.template',
              'punctuation.definition.string',
              'markup.inline.raw',
              'markup.raw',
            ],
            settings: { foreground: '#9c9c9c' },
          },
          {
            scope: [
              'constant.numeric',
              'constant.language',
              'constant.character',
              'constant.other',
              'variable.other.constant',
              'support.constant',
            ],
            settings: { foreground: '#ececec' },
          },
          {
            scope: [
              'entity.name.function',
              'support.function',
              'meta.function-call.generic',
              'variable.function',
            ],
            settings: { foreground: '#f4f4f4' },
          },
          {
            scope: [
              'entity.name.type',
              'entity.name.class',
              'support.type',
              'support.class',
              'entity.other.inherited-class',
            ],
            settings: { foreground: '#ffffff', fontStyle: 'italic' },
          },
          {
            scope: ['entity.name.tag', 'support.type.property-name', 'meta.object-literal.key'],
            settings: { foreground: '#ffffff' },
          },
          {
            scope: ['entity.other.attribute-name', 'variable.parameter', 'variable.other'],
            settings: { foreground: '#bdbdbd' },
          },
          {
            scope: ['punctuation', 'meta.brace', 'keyword.operator'],
            settings: { foreground: '#7a7a7a' },
          },
          {
            scope: ['invalid', 'invalid.illegal'],
            settings: { foreground: '#ffffff', fontStyle: 'underline' },
          },
        ],
      },
    },
  },
});
