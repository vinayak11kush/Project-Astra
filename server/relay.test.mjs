import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

test('crew relay shares state and reserves the pilot seat', {timeout:12000}, async () => {
  const child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:'0',ALLOWED_ORIGINS:'*'},stdio:['ignore','pipe','pipe']})
  try {
    const [line]=await once(child.stdout,'data')
    const port=Number(String(line).match(/listening on (\d+)/)?.[1])
    assert.ok(port)
    const base=`http://127.0.0.1:${port}/api/rooms/TEST123`
    const post=(route,data={},token='')=>fetch(`${base}/${route}`,{
      method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
      body:JSON.stringify(data),signal:AbortSignal.timeout(4000),
    })
    const a=await (await post('join',{name:'Alpha'})).json()
    const b=await (await post('join',{name:'Beta'})).json()
    const pose={x:0,y:0,z:-19,yaw:0,uniform:0,seated:true,piloting:true,carried:null}
    assert.equal((await post('state',{pose,patch:{reactors:[true,false,true]}},a.token)).status,200)
    assert.equal((await post('state',{pose},b.token)).status,409)
    assert.equal((await post('state',{pose},'invalid')).status,401)
    const stream=await fetch(`${base}/events?token=${b.token}`,{signal:AbortSignal.timeout(4000)})
    assert.equal(stream.status,200)
    const reader=stream.body.getReader(), decoder=new TextDecoder()
    let text=''
    while(!text.includes('event: snapshot')) {
      const {value,done}=await reader.read()
      if(done) break
      text+=decoder.decode(value)
    }
    assert.match(text,/"reactors":\[true,false,true\]/)
    assert.match(text,/Alpha/)
    await reader.cancel()
    assert.equal((await post('leave',{},a.token)).status,200)
    await new Promise(resolve=>setTimeout(resolve,70))
    assert.equal((await post('state',{pose},b.token)).status,200)
    await post('leave',{},b.token)
  } finally {child.kill()}
})
