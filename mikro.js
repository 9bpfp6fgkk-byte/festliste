// Mikrofon: sammelt den Ton in Stücken von etwa 0,1 s und gibt sie an die Spracherkennung weiter. Es wird nichts gespeichert.
registerProcessor('mikro',class extends AudioWorkletProcessor{
  constructor(){super();this.b=new Float32Array(4096);this.n=0;this.an=true;this.port.onmessage=()=>{this.an=false;this.port.postMessage(this.b.slice(0,this.n));this.port.postMessage(null)}}
  process(e){const x=e[0][0];if(x&&this.an)for(const v of x){this.b[this.n++]=v;if(this.n===4096){this.port.postMessage(this.b.slice());this.n=0}}return this.an}
});
