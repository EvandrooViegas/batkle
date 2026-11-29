const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=fs.readFileSync('lib/client/ideaStarters.js','utf8').replace(/^export /gm,'')
const {GENERIC_STARTERS,STARTER_SLOTS,starterKey,brandStarters,starterPool,fillSlots}=new Function(src+';return {GENERIC_STARTERS,STARTER_SLOTS,starterKey,brandStarters,starterPool,fillSlots}')()

const brand={
 services:['Reabilitação de fachadas — limpeza, reparação e pintura','Coberturas'],
 projects:[{name:'Ministério da Justiça — Reabilitação das Fachadas e Cobertura'},'Casa do Rio Project — moradia','A project with a name far too long to fit inside a small chip at all'],
 contentTopics:['Como identificar fissuras numa fachada antiga','A very long content topic that explains a whole angle in far more words than a chip can hold'],
}

test('brand suggestions come from service and project names, and short topics only',()=>{
 assert.deepEqual(brandStarters(brand),[
  'Questions people ask about Reabilitação de fachadas',
  'Behind the Ministério da Justiça project',
  'Como identificar fissuras numa fachada antiga',
  'Questions people ask about Coberturas',
  'Behind the Casa do Rio Project',
 ])
 assert.deepEqual(brandStarters(null),[])
 assert.deepEqual(brandStarters({services:'not a list',projects:[null,{}]}),[])
})

test('the pool mixes plain and brand suggestions without repeats',()=>{
 const pool=starterPool({...brand,contentTopics:['Meet the team','  meet   THE team ']})
 assert.equal(pool[0],GENERIC_STARTERS[0])
 assert.equal(pool[1],'Questions people ask about Reabilitação de fachadas')
 assert.equal(pool[2],GENERIC_STARTERS[1])
 assert.equal(pool.filter(s=>starterKey(s)==='meet the team').length,1)
 assert.deepEqual(starterPool(null),GENERIC_STARTERS)
})

test('the first row is the first unused suggestions; ideas already written from one count as used',()=>{
 const pool=starterPool(null)
 assert.deepEqual(fillSlots([],pool,new Set()),pool.slice(0,STARTER_SLOTS))
 const used=new Set([starterKey('before and after of a recent project')])
 assert.deepEqual(fillSlots([],pool,used),[pool[1],pool[2],pool[3]])
})

// Clicks as the composer makes them: each one marks the chip used and replaces it where it stood.
function click(row,pool,clicked,starter){
 clicked.push(starterKey(starter))
 return fillSlots(row,pool,new Set(clicked),starter)
}

test('a clicked suggestion is replaced in its own place by the next new one',()=>{
 const pool=starterPool(null), clicked=[]
 const row=fillSlots([],pool,new Set())
 const after=click(row,pool,clicked,row[1])
 assert.deepEqual(after,[row[0],pool[3],row[2]])
 const again=click(after,pool,clicked,after[0])
 assert.deepEqual(again,[pool[4],pool[3],row[2]])
})

test('once every suggestion is used they come round again, the one just clicked last, and stay put',()=>{
 const pool=['A','B','C','D'], clicked=[]
 let row=fillSlots([],pool,new Set())
 assert.deepEqual(row,['A','B','C'])
 row=click(row,pool,clicked,'A'); assert.deepEqual(row,['D','B','C'])
 row=click(row,pool,clicked,'B'); assert.deepEqual(row,['D','A','C'])
 row=click(row,pool,clicked,'C'); assert.deepEqual(row,['D','A','B'])
 // A came back round: clicking D replaces only D, never the recycled A or B beside it.
 row=click(row,pool,clicked,'D'); assert.deepEqual(row,['C','A','B'])
 assert.equal(row.length,STARTER_SLOTS)
})

test('an idea written later from a shown suggestion does not move the row',()=>{
 const pool=starterPool(null), clicked=[]
 const row=click(fillSlots([],pool,new Set()),pool,clicked,pool[0])
 const used=new Set([...clicked,starterKey(pool[0]),starterKey(row[1])])
 assert.deepEqual(fillSlots(row,pool,used,clicked.at(-1)),row)
})

test('a brand that loads later keeps the shown suggestions in place',()=>{
 const before=fillSlots([],starterPool(null),new Set())
 assert.deepEqual(fillSlots(before,starterPool(brand),new Set()),before)
})
