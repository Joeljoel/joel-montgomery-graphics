import './pdf-lib.min.js';
import { analysePage, summarisePages } from './core.mjs';

import { findRasterOutline } from './raster-outline.mjs';
import { writeBleed } from './bleed.mjs';

self.onmessage = async ({data: file}) => {
  try {
    const library = self.PDFLib;
    if (file.members) {
      const {zipPdfs} = await import('./zip.mjs');
      const {writeLayup, appendLayup} = await import('./layup.mjs');
      const combined = file.action === 'layup' && file.options.combine ? await library.PDFDocument.create() : null;
      const files=[];
      for (const [index, member] of file.members.entries()) {
        self.postMessage({progress: 'Processing '+(index+1)+' of '+file.members.length+'…'});
        try {
          const options = {...file.options, groupTrim:member.trim};
          if (combined) {
            await appendLayup(combined,member.file,options,library);
            continue;
          }
          const bytes=file.action==='bleed'
            ? await writeBleed(member.file,file.mm,file.marks,library,true,member.hasRasterOutline,member.trim)
            : await writeLayup(member.file,options,library);
          files.push({name:member.file.name.replace(/\.pdf$/i,'')+'-'+file.suffix+'.pdf',bytes});
        } catch (error) { throw Error(member.file.name+' — '+error.message); }
      }
      if (combined) {
        const bytes = await combined.save();
        self.postMessage({bytes}, [bytes.buffer]);
      } else self.postMessage({bytes:zipPdfs(files)});
      return;
    }
    if (file.action === 'layup') {
      const { writeLayup } = await import('./layup.mjs');
      const bytes = await writeLayup(file.source, file.options, library);
      self.postMessage({ bytes }, [bytes.buffer]);
      return;
    }
    if (file.action === 'bleed') {
      const bytes = await writeBleed(file.source, file.mm, file.marks, library, file.recover, file.recreateOutline, file.groupTrim);
      self.postMessage({ bytes }, [bytes.buffer]);
      return;
    }
    const doc = await library.PDFDocument.load(await file.arrayBuffer(), {updateMetadata: false});
    const pages = doc.getPages().map(page => analysePage(page, library));
    if (!pages.length) throw new Error('This PDF has no pages.');
    const illustrator = doc.getPages().some(page => page.node.lookup(library.PDFName.of('PieceInfo'))?.has?.(library.PDFName.of('Illustrator')));
    const hasRasterOutline = doc.getPages().some(page => findRasterOutline(page, library));
    self.postMessage({pages, illustrator, hasRasterOutline, summary: summarisePages(pages)});
  } catch (error) {
    self.postMessage({error: String(error.message || error)});
  }
};

