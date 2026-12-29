/* Headless test only: decode actual embedded PNGs through Pillow, no GPU rendering claim. */
import {spawnSync} from 'node:child_process';
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{
 const bytes=Buffer.from(await blob.arrayBuffer()),script='import sys,io,struct;from PIL import Image;i=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*i.size)+i.tobytes())';
 let p=spawnSync('python3',['-c',script],{input:bytes,maxBuffer:32*1024*1024});
 if(p.error?.code==='ENOENT')p=spawnSync('python',['-c',script],{input:bytes,maxBuffer:32*1024*1024});
 if(p.status!==0||p.stdout.length<8)throw Error('PNG decode failed');
 const width=p.stdout.readUInt32LE(0),height=p.stdout.readUInt32LE(4);if(p.stdout.length!==8+width*height*4)throw Error('PNG byte count mismatch');
 return {width,height,data:new Uint8Array(p.stdout.subarray(8)),close(){}};
};
