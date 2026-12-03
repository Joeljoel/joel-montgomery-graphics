import { replyParts } from './reply-format.mjs';

// A deliberately limited Markdown renderer. Only fixed DOM elements are created;
// raw HTML and code are always text. The established link validator handles URLs.
const element = (parent,tag) => parent.ownerDocument.createElement(tag);
function appendText(parent,text,origin) {
  for (const part of replyParts(text,origin)) {
    if (!part.href) { parent.append(part.text); continue; }
    const a=element(parent,'a');
    a.href=part.href; a.textContent=part.text;
    a.target=part.internal?'_top':'_blank'; a.rel='noopener noreferrer';
    parent.append(a);
  }
}
function inline(parent,text,origin,depth=0) {
  if(depth>8){appendText(parent,text,origin);return;}
  // Links and inline code are atomic; don't interpret markers inside their URLs/code.
  const tokens=/(\x60+)([^\n]+?)\1|\[[^\]\n]+\]\((?:https?:\/\/|\/(?!\/))[^ \t\r\n<>)]*\)|(\*\*\*|___|\*\*|__|~~|\*|_)(?=\S)(.+?)(?<=\S)\3|\\([\\*_~\x60])/g;
  let end=0;
  for(const m of text.matchAll(tokens)){
    // Avoid interpreting underscores inside identifiers.
    if(m[3]?.startsWith('_') && (/\w/.test(text[m.index-1]||'') || /\w/.test(text[m.index+m[0].length]||'')))continue;
    appendText(parent,text.slice(end,m.index),origin);
    if(m[1]){const code=element(parent,'code');code.textContent=m[2];parent.append(code);}
    else if(m[3]){
      const tag=m[3]==='~~'?'del':m[3].length>=2?'strong':'em';
      const node=element(parent,tag);
      if(m[3].length===3){const em=element(node,'em');inline(em,m[4],origin,depth+1);node.append(em);}
      else inline(node,m[4],origin,depth+1);
      parent.append(node);
    }else if(m[5])parent.append(m[5]);
    else appendText(parent,m[0],origin);
    end=m.index+m[0].length;
  }
  appendText(parent,text.slice(end),origin);
}
const listItem=line=>line.match(/^([ \t]*)([-+*]|\d{1,9}[.)])\s+(.+)$/);
const indentation=s=>s.replace(/\t/g,'    ').length;
const fence=line=>line.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
const heading=line=>line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
const rule=line=>/^ {0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(line);
const cells=line=>line.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(s=>s.trim().replace(/\\\|/g,'|'));
const tableSeparator=line=>line?.includes('|')&&cells(line).every(c=>/^:?-{3,}:?$/.test(c));
const isTable=(lines,i)=>lines[i]?.includes('|')&&tableSeparator(lines[i+1])&&cells(lines[i]).length===cells(lines[i+1]).length;
const startsBlock=(lines,i)=>!lines[i]?.trim()||fence(lines[i])||heading(lines[i])||rule(lines[i])||listItem(lines[i])||/^\s*>/.test(lines[i])||isTable(lines,i);

function list(parent,lines,i,origin,base,depth){
  const first=listItem(lines[i]), ordered=/^\d/.test(first[2]);
  const node=element(parent,ordered?'ol':'ul');
  if(ordered)node.start=parseInt(first[2],10);
  parent.append(node);
  while(i<lines.length){
    const m=listItem(lines[i]);
    if(!m||indentation(m[1])!==base||/^\d/.test(m[2])!==ordered)break;
    const li=element(node,'li');node.append(li);
    if(ordered)li.value=parseInt(m[2],10);
    inline(li,m[3],origin);i++;
    while(i<lines.length){
      const next=listItem(lines[i]);
      if(next&&indentation(next[1])>base&&depth<8){i=list(li,lines,i,origin,indentation(next[1]),depth+1);continue;}
      if(!next&&lines[i].trim()&&indentation(lines[i].match(/^\s*/)[0])>base&&!startsBlock(lines,i)){
        li.append(' ');inline(li,lines[i].trim(),origin);i++;continue;
      }
      // A blank line between same-level items shouldn't reset numbering.
      if(!lines[i].trim()&&listItem(lines[i+1]||'')){const after=listItem(lines[i+1]);if(indentation(after[1])>=base){i++;continue;}}
      break;
    }
  }
  return i;
}

function blocks(parent,lines,origin,depth=0){
  for(let i=0;i<lines.length;){
    const line=lines[i];
    if(!line.trim()){i++;continue;}
    const f=fence(line),h=heading(line);
    if(f){
      const body=[];i++;
      while(i<lines.length){
        const closing=fence(lines[i]);
        if(closing&&closing[1][0]===f[1][0]&&closing[1].length>=f[1].length&&!closing[2].trim()){i++;break;}
        body.push(lines[i++]);
      }
      const pre=element(parent,'pre'),code=element(pre,'code');
      code.textContent=body.join('\n');pre.append(code);parent.append(pre);continue;
    }
    if(h){
      // The page already has an h1; keep reply headings below it.
      const node=element(parent,'h'+Math.min(h[1].length+1,6));inline(node,h[2],origin);parent.append(node);i++;continue;
    }
    if(rule(line)){parent.append(element(parent,'hr'));i++;continue;}
    if(/^\s*>/.test(line)&&depth<8){
      const quoted=[];while(i<lines.length&&/^\s*>/.test(lines[i]))quoted.push(lines[i++].replace(/^\s*>\s?/,''));
      const node=element(parent,'blockquote');blocks(node,quoted,origin,depth+1);parent.append(node);continue;
    }
    if(isTable(lines,i)){
      const wrap=element(parent,'div');wrap.className='markdown-table';
      const table=element(wrap,'table'),head=element(table,'thead'),body=element(table,'tbody');
      const headers=cells(line),align=cells(lines[i+1]);i+=2;
      const row=(section,values,header)=>{
        const tr=element(section,'tr');section.append(tr);
        headers.forEach((_,j)=>{const td=element(tr,header?'th':'td');if(header)td.scope='col';
          if(align[j].endsWith(':'))td.style.textAlign=align[j].startsWith(':')?'center':'right';
          inline(td,values[j]||'',origin);tr.append(td);});
      };
      row(head,headers,true);
      while(i<lines.length&&lines[i].trim()&&lines[i].includes('|')&&!fence(lines[i])&&!heading(lines[i]))row(body,cells(lines[i++]),false);
      table.append(head,body);wrap.append(table);parent.append(wrap);continue;
    }
    const item=listItem(line);
    if(item){i=list(parent,lines,i,origin,indentation(item[1]),0);continue;}
    const p=element(parent,'p');const paragraph=[line];i++;
    while(i<lines.length&&!startsBlock(lines,i))paragraph.push(lines[i++]);
    inline(p,paragraph.join('\n'),origin);parent.append(p);
  }
}

export function renderMarkdown(parent,content,origin){
  blocks(parent,String(content??'').replace(/\r\n?/g,'\n').split('\n'),origin);
}
