import {startManualApi} from '../tests/manual-contract-real-api.fixture.mjs'
if(process.env.AVANTE_LOCAL_CONTRACT_DEMO!=='true')throw Error('local_demo_disabled')
const lab=await startManualApi({localDemo:true})
console.log('AVANTE_LOCAL_HML_READY http://127.0.0.1:8765 fixture_only=true dispatch=false')
let closing=false
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,async()=>{if(closing)return;closing=true;try{await lab.close()}finally{process.exit(0)}})
