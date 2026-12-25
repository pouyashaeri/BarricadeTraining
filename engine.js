function engine(){
const L="ABCDEFGHI",x=p=>p%9,y=p=>Math.floor(p/9),goal=(p,i)=>y(p)===(i?0:8),name=p=>L[x(p)]+(y(p)+1),id=s=>L.indexOf(s[0])+9*(+s[1]-1);
const walls=[];
for(let o of "HV")for(let r=0;r<8;r++)for(let c=0;c<8;c++)walls.push(o+name(c+9*r));
function fresh(){return {p:[4,76],n:[10,10],w:[],g:Array.from({length:81},(_,a)=>[a-9,a+9,a-1,a+1].filter(b=>b>=0&&b<81&&Math.abs(x(a)-x(b))<=1)),h:[[4],[76]]}}
function moves(s,i){
let a=s.p[i],b=s.p[1-i],m=[];
for(let t of s.g[a]){
if(t!==b)m.push(t);
else if(s.g[b].includes(2*b-a))m.push(2*b-a);
else m.push(...s.g[b].filter(q=>q!==a&&Math.abs(q-b)!==Math.abs(a-b)));
}
return m;
}
function map(g,i){
let d=Array(81).fill(99),q=[];
for(let a=0;a<81;a++)if(goal(a,i)){d[a]=0;q.push(a)}
for(let a of q)for(let b of g[a])if(d[b]===99){d[b]=d[a]+1;q.push(b)}
return d;
}
function distances(s){return s.d||(s.d=[map(s.g,0),map(s.g,1)])}
function dist(s,i){return distances(s)[i][s.p[i]]}
function route(s,i){
let a=s.p[i],d=distances(s)[i],r=[a];
while(d[a]>0&&d[a]<99){a=s.g[a].find(b=>d[b]<d[a]);r.push(a)}
return r;
}
function play(s,i,a){
let p=s.p.slice(),n=s.n.slice(),h=s.h.slice();
if(typeof a==="number"){p[i]=a;h[i]=h[i].concat(a);return {...s,p,h}}
if(!n[i])return "No walls remaining";
if(!walls.includes(a))return "Invalid wall";
let k=id(a.slice(1)),v=a[0]==="V",u=v?1:9,t=10-u;
if(s.w.includes((v?"H":"V")+a.slice(1)))return "Walls cannot cross";
let g=s.g.slice();
for(let b of [k,k+t]){
if(!g[b].includes(b+u))return "Walls cannot overlap";
g[b]=g[b].filter(q=>q!==b+u);g[b+u]=g[b+u].filter(q=>q!==b);
}
n[i]--;
let z={g,p,n,w:s.w.concat(a),h:[[p[0]],[p[1]]]};
let b0=dist(z,0)===99,b1=dist(z,1)===99;
if(b0||b1)return "No route for "+(b0&&b1?"either player":b0?"Blue":"Red");
return z;
}
let cache;
function solve(g){
if(cache&&cache.g===g)return cache;
let rev=Array.from({length:13122},()=>[]),v=new Int8Array(13122),d=new Int16Array(13122),left=new Int8Array(13122),q=[];
for(let i of [0,1])for(let a=0;a<81;a++)for(let b=0;b<81;b++){
if(a===b||goal(a,i)||goal(b,1-i))continue;
let k=i*6561+a*81+b,m=moves({g,p:i?[b,a]:[a,b]},i);
if(m.some(t=>goal(t,i))){v[k]=1;d[k]=1;q.push(k);continue}
left[k]=m.length;
for(let t of m)rev[(1-i)*6561+b*81+t].push(k);
}
for(let k of q)for(let j of rev[k])if(!v[j]&&(v[k]<0||!--left[j])){v[j]=-v[k];d[j]=d[k]+1;q.push(j)}
return cache={g,v,d};
}
const blockers={};
for(let w of walls){
let a=id(w.slice(1)),d=w[0]==="H"?9:1;
for(let k of [a,a+10-d]){
let key=k*81+k+d;
if(!blockers[key])blockers[key]=[];
blockers[key].push(w);
}
}
function choices(s,i,full){
let j=1-i,A=s.p[i],B=s.p[j],m=moves(s,i);
if(!s.n[i])return m;
if(full||dist(s,j)<=2||s.g[A].includes(B))return m.concat(walls);
let set=new Set();
for(let side of [j,i]){
let r=route(s,side);
for(let k=1;k<r.length;k++){
let u=r[k-1],v=r[k];
for(let w of blockers[Math.min(u,v)*81+Math.max(u,v)]){
if(side===j)set.add(w);else set.add((w[0]==="H"?"V":"H")+w.slice(1));
}
}
}
return m.concat([...set]);
}
function choose(s,i,ms=3000,level=3){
const WIN=50000;
let start=performance.now(),end=start+ms,j=1-i,A=s.p[i],B=s.p[j],h=s.h[i],nodes=0,tt=new Map(),depth=0;
let available=moves(s,i),winning=available.find(a=>goal(a,i));
let result=(a,why,extra={})=>({a,why,depth,nodes,time:Math.round(performance.now()-start),...extra});
if(winning!==undefined)return result(winning,"Immediate win");
let repeat=a=>h.slice(-10).filter(b=>b===a).length;
let cost=a=>distances(s)[i][a]*100+Math.min(65,repeat(a)*15+(a===h[h.length-2]?22:0))+Math.abs(x(a)-4);
if(!s.n[i]&&!s.n[j]){
let {v,d}=solve(s.g),key=j*6561+B*81;
let score=a=>-v[key+a]*(100000-d[key+a])*10000-cost(a);
let a=available.sort((a,b)=>score(b)-score(a))[0],t=i*6561+A*81+B;
return result(a,"Exact endgame",{outcome:v[t],plies:d[t]});
}
function rank(z,t,full,root=false){
let u=1-t,arr=[],f=dist(z,t),b=dist(z,u);
for(let a of choices(z,t,full)){
let r=play(z,t,a);if(typeof r==="string")continue;
nodes++;
let P=r.p[t],Q=r.p[u],d=distances(r),own=d[t][P],opp=d[u][Q];
let next=moves(r,u),bad=next.some(l=>goal(l,u)),won=goal(P,t);
let jump=next.some(l=>d[u][l]<opp-1);
let free=r.g[P].filter(q=>d[t][q]<own).length-r.g[Q].filter(q=>d[u][q]<opp).length;
let penalty=root&&typeof a==="number"?Math.min(115,repeat(a)*27+(a===h[h.length-2]?32:0)):0;
let score=(opp-own)*100+(r.n[t]-r.n[u])*46+free*9+(Math.abs(x(Q)-4)-Math.abs(x(P)-4))*2-(jump?96:0);
let net=opp-b-own+f-1;
arr.push({a,r,own,bad,won,net,penalty,score:won?WIN:bad?-WIN+1:score,order:score-penalty+(won?1e6:bad?-1e6:0)});
}
arr.sort((a,b)=>b.order-a.order);
if(arr.some(c=>!c.bad||c.won))arr=arr.filter(c=>!c.bad||c.won);
return arr;
}
let opts=rank(s,i,true,true);
if(!opts.length)return result(null,"No move");
if(level===0)return result(opts[Math.floor(Math.random()*Math.min(3,opts.length))].a,"Practice");
let far=Math.abs(x(A)-x(B))+Math.abs(y(A)-y(B))>=3;
if(!s.n[i]&&(far||repeat(A)>1||opts.every(c=>c.bad))){
let p=opts.slice().sort((a,b)=>cost(a.a)-cost(b.a))[0];
if(p.own<dist(s,i))return result(p.a,"Route progress");
}
if(opts.length===1)return result(opts[0].a,"Only safe reply");
let top=opts[0],base=dist(s,i);depth=1;
if(level===1)return result(top.a,"Static evaluation");
for(let c of opts){
let replies=rank(c.r,j,true);
c.reply=replies.length?replies[0].a:undefined;
c.floor=-(replies.length?replies[0].score:-WIN);
c.guard=c.floor-c.penalty+.18*c.order;
}
opts.sort((a,b)=>b.guard-a.guard);
top=opts[0];depth=2;
let roots=opts.filter((c,k)=>k<16||typeof c.a==="number"||c.net>0);
let key=(r,t)=>t+"|"+r.p+"|"+r.n+"|"+r.w.slice().sort().join("");
const timeout={};
function neg(z,t,n,alpha,beta,ply){
if(performance.now()>end)throw timeout;
if(moves(z,t).some(a=>goal(a,t)))return WIN-ply;
let k=key(z,t),old=tt.get(k),alpha0=alpha,beta0=beta;
if(old&&old.n>=n){
if(old.type===0)return old.val;
if(old.type===1)alpha=Math.max(alpha,old.val);else beta=Math.min(beta,old.val);
if(alpha>=beta)return old.val;
}
let arr=rank(z,t,false);
if(!arr.length)return -WIN+ply;
if(n===1)return arr[0].score===-WIN+1?-WIN+ply+1:arr[0].score;
let best=-Infinity,action;
let branch=arr.filter((c,k)=>k<7||c.net>0||typeof c.a==="number"||(old&&c.a===old.action));
if(old)branch.sort((a,b)=>Number(b.a===old.action)-Number(a.a===old.action));
for(let c of branch){
let v=-neg(c.r,1-t,n-1,-beta,-alpha,ply+1);
if(v>best){best=v;action=c.a}
alpha=Math.max(alpha,best);if(alpha>=beta)break;
}
if(tt.size<45000)tt.set(k,{action,n,val:best,type:best<=alpha0?-1:best>=beta0?1:0});
return best;
}
try{
for(let n=3;n<=(level===2?4:12);n++){
let pick=top,high=-Infinity;
for(let c of roots){
let val=-neg(c.r,j,n-1,-Infinity,Infinity,1);
let v=Math.abs(val)>40000?val+Math.max(-.4,Math.min(.4,c.order/10000)):val*.76+.24*c.guard-c.penalty*.76;
if(v>high){high=v;pick=c}
}
depth=n;top=pick;
if(Math.abs(high)>40000)break;
}
}catch(e){if(e!==timeout)throw e}
if(top.bad||top.floor<-40000){
let arms=opts.filter(c=>typeof c.a==="number").sort((a,b)=>cost(a.a)-cost(b.a));
if(arms.length&&arms[0].own<base)top=arms[0];
}
return result(top.a,"Tactical search",{reply:top.reply,checked:opts.length});
}
return {fresh,choose,play,distances,moves,goal,name,id,walls,x,y,solve,route,dist};
}
if(typeof module!=="undefined")module.exports=engine;
