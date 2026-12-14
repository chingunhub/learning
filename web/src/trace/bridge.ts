import type { TraceProgram, TraceLog } from '../../../shared/trace';
import worker from '../../../sandbox/trace-worker.js?raw';

// Pass the program as data, never HTML. The example can post messages of its
// own, so use a private reply port and a deadline owned by the parent window.
const frame = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; connect-src 'none'">
<script>
  addEventListener('message',function start(e){
    if(e.source!==parent||!e.ports.length)return;
    removeEventListener('message',start);
    const port=e.ports[0];
    let url,worker;
    try{
      url=URL.createObjectURL(new Blob([e.data.script],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onerror=(err)=>{
        err.preventDefault();
        port.postMessage({error:err.message||'Could not run the example.'});
      };
      const channel=new MessageChannel();
      channel.port1.onmessage=e=>port.postMessage(e.data);
      worker.postMessage(e.data.points,[channel.port2]);
      port.onmessage=()=>{worker.terminate(); URL.revokeObjectURL(url);};
    }catch(err){port.postMessage({error:err.message});}
  });
</script>`;

export function playTrace(program: TraceProgram, signal: AbortSignal): Promise<TraceLog> {
  const script =
    worker +
    `
  self.onmessage = async function start(e) {
    self.onmessage=null;
    const reply=e.ports[0];
    const result=await recordExample(e.data,async function(__bfHere,__bfTap,console,__bfDocument){
      'use strict';
      ${program.script}
    });
    reply.postMessage(result);
  }`;
  return new Promise((resolve) => {
    const host = document.createElement('iframe');
    const { port1, port2 } = new MessageChannel();
    host.sandbox.add('allow-scripts');
    host.hidden = true;
    host.title = 'Run one example';
    const stop = () => finish({ error: 'The example took too long. Check whether a loop can finish.' });
    const deadline = setTimeout(stop, 2600);
    function finish(result: Partial<TraceLog>) {
      clearTimeout(deadline);
      signal.removeEventListener('abort', stop);
      port1.postMessage('stop');
      port1.close();
      host.remove();
      resolve({ steps: [], count: 0, output: [], ...result });
    }
    if (signal.aborted) return stop();
    signal.addEventListener('abort', stop, { once: true });
    port1.onmessage = (e) => finish(e.data);
    host.onload = () => host.contentWindow?.postMessage({ script, points: program.points }, '*', [port2]);
    host.srcdoc = frame;
    document.body.append(host);
  });
}
