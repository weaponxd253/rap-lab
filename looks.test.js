import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LOOKS,NPCS,SPRITE,SPRITE_SIZE,PORTRAIT_SIZE,DEFAULT_LOOK,lookFor,expressionForGrade} from './looks.js';
import {freshBuild,validBuild} from './model.js';

// Width and height of a WebP file, read from its header.
function webpSize(file){
  const b=readFileSync(new URL(file,import.meta.url));
  assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
  const chunk=b.toString('ascii',12,16);
  if(chunk==='VP8X')return {width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)};
  if(chunk==='VP8 ')return {width:b.readUInt16LE(26)&0x3fff,height:b.readUInt16LE(28)&0x3fff};
  if(chunk==='VP8L'){const bits=b.readUInt32LE(21);return {width:1+(bits&0x3fff),height:1+((bits>>14)&0x3fff)};}
  throw new Error(`Unknown WebP chunk ${chunk} in ${file}`);
}

test('every character has art in the shared format',()=>{
  assert.equal(SPRITE_SIZE.width,SPRITE.frameWidth*SPRITE.columns);assert.equal(SPRITE_SIZE.height,SPRITE.frameHeight*4);
  for(const look of [...LOOKS,...NPCS]){
    assert.deepEqual(webpSize(look.sprite),SPRITE_SIZE,`${look.id} sprite sheet`);
    assert.deepEqual(webpSize(look.portraits),PORTRAIT_SIZE,`${look.id} portrait strip`);
  }
  const ids=[...LOOKS,...NPCS].map(l=>l.id);assert.equal(new Set(ids).size,ids.length);
});
test('builds carry a look, and older or retired looks still load',()=>{
  assert.equal(freshBuild().look,DEFAULT_LOOK);
  const old=freshBuild();delete old.look;assert.equal(validBuild(old),true);assert.equal(lookFor(old).id,DEFAULT_LOOK);
  const retired={...freshBuild(),look:'look-01'};assert.equal(validBuild(retired),true);assert.equal(lookFor(retired).id,DEFAULT_LOOK);
  assert.equal(validBuild({...freshBuild(),look:42}),false);
});
test('grades map to portrait expressions',()=>{assert.deepEqual(['S','A','B','C','D'].map(expressionForGrade),['pleased','pleased','neutral','skeptical','skeptical']);});
test('playable looks have a foot line inside the frame',()=>{for(const l of [...LOOKS,...NPCS])assert.ok(l.feetY>300&&l.feetY<SPRITE.frameHeight,l.id);assert.equal(LOOKS.length,3);});
