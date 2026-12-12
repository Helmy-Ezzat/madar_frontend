import assert from 'node:assert/strict';
import test from 'node:test';
import {cvDownloadFilename} from '../lib/cv-download-filename.ts';

test('uses owner download UTF-8 filename and retains compatibility for prior uploads',()=>{
 const filename='سيرة ذاتية أحمد.pdf';
 assert.equal(cvDownloadFilename(`attachment; filename="CV.pdf"; filename*=UTF-8''${encodeURIComponent(filename)}`),filename);
 assert.equal(cvDownloadFilename('attachment; filename="CV.pdf"'),'CV.pdf');
 assert.equal(cvDownloadFilename(null),'CV.pdf');
});
test('uses safe fallback for invalid names',()=>{
 for(const bad of ['%GG','../bad.pdf','bad.exe','COM1.pdf',encodeURIComponent('abc\u202e.pdf')]){
  assert.equal(cvDownloadFilename(`attachment; filename*=UTF-8''${bad}`),'CV.pdf');
 }
});
