// Store PDFs without recompression. ZIP offsets and sizes are 32-bit.
const crcTable = Uint32Array.from({length:256}, (_,n)=>{
  for (let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
  return n>>>0;
});

export function zipPdfs(files) {
  const parts=[], directory=[], names=new Set();
  let offset=0, directorySize=0;
  for (const {name,bytes} of files) {
    const base=name.replace(/[\\/]/g,'_').replace(/\.pdf$/i,'');
    let filename=base+'.pdf', suffix=2;
    while(names.has(filename.toLowerCase())) filename=base+' ('+(suffix++)+').pdf';
    names.add(filename.toLowerCase());
    const label=new TextEncoder().encode(filename);
    let crc=0xffffffff;
    for(const byte of bytes) crc=(crc>>>8)^crcTable[(crc^byte)&255];
    const header=new Uint8Array(30+label.length);
    const h=new DataView(header.buffer);
    h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true);
    h.setUint16(6,0x800,true); h.setUint16(12,33,true);
    h.setUint32(14,~crc,true); h.setUint32(18,bytes.length,true);
    h.setUint32(22,bytes.length,true); h.setUint16(26,label.length,true);
    header.set(label,30);
    const entry=new Uint8Array(46+label.length), e=new DataView(entry.buffer);
    e.setUint32(0,0x02014b50,true); e.setUint16(4,20,true);
    entry.set(header.subarray(4,30),6); e.setUint32(42,offset,true); entry.set(label,46);
    directory.push(entry); directorySize+=entry.length;
    parts.push(header,bytes); offset+=header.length+bytes.length;
  }
  if(files.length>65535 || offset+directorySize>0xffffffff) throw Error('This group exceeds the ZIP size limit.');
  const end=new Uint8Array(22), e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true);
  e.setUint32(12,directorySize,true); e.setUint32(16,offset,true);
  return new Blob([...parts,...directory,end],{type:'application/zip'});
}
