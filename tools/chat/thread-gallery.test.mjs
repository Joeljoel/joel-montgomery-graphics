import test from 'node:test';
import assert from 'node:assert/strict';
import { stepThreadImage, stepVersion } from './image-history.mjs';

test('walks each generation before advancing to the next image, including uploads', () => {
  const groups=[1,3,1,2];
  let cursor={groupIndex:0,versionIndex:0};
  const order=[cursor];
  while(true){
    const next=stepThreadImage(groups,cursor.groupIndex,cursor.versionIndex,1);
    if(!next)break;
    order.push(next);cursor=next;
  }
  assert.deepEqual(order.map(x=>[x.groupIndex,x.versionIndex]),[[0,0],[1,0],[1,1],[1,2],[2,0],[3,0],[3,1]]);
  for(let i=order.length-1;i>0;i--){
    cursor=stepThreadImage(groups,cursor.groupIndex,cursor.versionIndex,-1);
    assert.deepEqual(cursor,order[i-1]);
  }
  assert.equal(stepThreadImage(groups,0,0,-1),null);
  assert.equal(stepThreadImage(groups,3,1,1),null);
});

test('entering a previous image lands on its last generation, and forward on its first', () => {
  assert.deepEqual(stepThreadImage([3,1,4],1,0,-1),{groupIndex:0,versionIndex:2});
  assert.deepEqual(stepThreadImage([3,1,4],1,0,1),{groupIndex:2,versionIndex:0});
  assert.equal(stepVersion({versions:['a','b','c'],index:2},-2).index,0);
  assert.equal(stepThreadImage([1],0,0,1),null);
});
