import MarkdownIt from 'markdown-it';
import tasks from 'markdown-it-task-lists';
import texmath from 'markdown-it-texmath';
import katex from 'katex';
import hljs from 'highlight.js/lib/common';
import 'katex/dist/katex.min.css';
import WikiLinks from '../wiki-links.js';

const renderer = new MarkdownIt({
  html:false, linkify:true,
  highlight(code, language) {
    if (language && hljs.getLanguage(language)) {
      return hljs.highlight(code,{language,ignoreIllegals:true}).value;
    }
    return '';
  }
});
renderer.inline.ruler.before('link','wiki-link',function (state, silent) {
  const link = WikiLinks.read(state.src,state.pos);
  if (!link || link.end > state.posMax) return false;
  if (!silent) {
    const token = state.push('wiki_link','',0);
    token.meta = link;
  }
  state.pos = link.end;
  return true;
});
renderer.renderer.rules.wiki_link = function (tokens, index, options, env) {
  const link = tokens[index].meta;
  const id = env.resolveWiki ? env.resolveWiki(link.target) : null;
  const esc = renderer.utils.escapeHtml;
  const href = id ? '#notes/' + encodeURIComponent(id) : '#wiki-link';
  return '<a class="wiki-link' + (id ? '' : ' unresolved') + '" href="' + esc(href) +
    '" data-wiki-target="' + esc(link.target) + '">' + esc(link.label) + '</a>';
};
renderer.use(tasks,{enabled:true});
renderer.core.ruler.after('github-task-lists','task-source-lines',function (state) {
  state.tokens.forEach(function (token) {
    if (token.type !== 'inline' || !token.map || !token.children) return;
    token.children.forEach(function (child) {
      if (child.type === 'html_inline' && child.content.includes('task-list-item-checkbox')) {
        child.content = child.content.replace('<input ','<input data-source-line="' + token.map[0] + '" ');
      }
    });
  });
});
renderer.use(texmath,{engine:katex,delimiters:'dollars',katexOptions:{throwOnError:false,trust:false}});
window.StudyMarkdownRender = {render: function (source, resolveWiki) { return renderer.render(String(source || ''),{resolveWiki}); }};
