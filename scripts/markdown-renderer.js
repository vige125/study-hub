import MarkdownIt from 'markdown-it';
import tasks from 'markdown-it-task-lists';
import texmath from 'markdown-it-texmath';
import katex from 'katex';
import hljs from 'highlight.js/lib/common';
import 'katex/dist/katex.min.css';

const renderer = new MarkdownIt({
  html:false, linkify:true,
  highlight(code, language) {
    if (language && hljs.getLanguage(language)) {
      return hljs.highlight(code,{language,ignoreIllegals:true}).value;
    }
    return '';
  }
});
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
window.StudyMarkdownRender = {render: function (source) { return renderer.render(String(source || '')); }};
