import './pdf-lib.min.js';
import { analysePage, summarisePages } from './core.mjs';

import { findRasterOutline } from './raster-outline.mjs';
import { writeBleed } from './bleed.mjs';

self.onmessage = async ({data: file}) => {
  try {
    const library = self.PDFLib;
    if (file.members) {
      const {zipPdfs} = await import('./zip.mjs');
      const {writeLayup} = await import('./layup.mjs');
      const files=[];
      for (const member of file.members) {
        self.postMessage({progress: 'Processing '+(files.length+1)+' of '+file.members.length+'…'});
        try {
          const bytes=file.action==='bleed'
            ? await writeBleed(member.file,file.mm,file.marks,library,true,member.hasRasterOutline,file.groupTrim)
            : await writeLayup(member.file,{...file.options,manual:false,groupTrim:file.groupTrim},library);
          files.push({name:member.file.name.replace(/\.pdf$/i,'')+'-'+file.suffix+'.pdf',bytes});
        } catch (error) { throw Error(member.file.name+' — '+error.message); }
      }
      self.postMessage({bytes:zipPdfs(files)});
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

