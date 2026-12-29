import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root='https://kdrive.infomaniak.com/app/share/2623877/ed64a7c3-0b3e-4a5a-abee-edcc11a9b770/files/7'
const browser=await chromium.launch()
async function read(){
 const p=await browser.newPage({viewport:{width:1500,height:4000}})
 await p.goto(root,{waitUntil:'domcontentloaded'})
 await p.getByText(/\.pdf$/i).first().waitFor({timeout:60000})
 const names=async()=> (await p.locator('body').innerText()).split('\n').map(x=>x.trim()).filter(x=>/\.pdf$/i.test(x))
 await p.waitForTimeout(3000)
 const list=await names()
 assert(list.length && new Set(list).size===list.length)
 const rows=[]
 await p.getByText(list[0],{exact:true}).dblclick()
 for(const name of list){
  await p.waitForFunction(n=>document.title.startsWith(n+' - ') && location.pathname.includes('/preview/pdf/'),name,{timeout:15000})
  const url=p.url(),id=Number(url.split('/').pop())
  assert(Number.isSafeInteger(id)&&id>0&&url===root+'/preview/pdf/'+id)
  rows.push([id,name.slice(0,-4).replaceAll('_',' ')])
  if(rows.length<list.length){await p.waitForTimeout(500);await p.keyboard.press('ArrowRight')}
 }
 assert.equal(new Set(rows.map(r=>r[0])).size,list.length)
 await p.close()
 return rows
}
try{
 const files=await read()
 const old=JSON.parse(fs.readFileSync('catalogue.json','utf8')).files
 if(old.some(([id,n])=>!files.some(([i,m])=>id===i&&n===m)))assert.deepEqual(await read(),files)
 fs.writeFileSync('catalogue.json',JSON.stringify({checked:new Date().toISOString(),files},null,1))
 console.log(files.length+' PDF')
}finally{await browser.close()}
