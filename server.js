const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const DATA_FILE = path.join(__dirname, 'data.json');
const sessions = new Map();

const seed = {
  users: [{ id: 'u1', name: 'System Administrator', email: 'admin@campus.edu', password: process.env.ADMIN_PASSWORD || null, role: 'admin' }],
  students: [
    { id: 's1', name: 'Demo Student One', email: 'student1@example.test', phone: 'Not provided', program: 'Computer Science', year: '3rd Year', status: 'Active', joined: '2024-06-12' },
    { id: 's2', name: 'Demo Student Two', email: 'student2@example.test', phone: 'Not provided', program: 'Business Administration', year: '2nd Year', status: 'Active', joined: '2025-01-18' },
    { id: 's3', name: 'Demo Student Three', email: 'student3@example.test', phone: 'Not provided', program: 'Computer Science', year: '1st Year', status: 'Active', joined: '2025-07-04' },
    { id: 's4', name: 'Demo Student Four', email: 'student4@example.test', phone: 'Not provided', program: 'Design', year: '4th Year', status: 'Inactive', joined: '2023-06-09' }
  ],
  courses: [
    { id: 'c1', code: 'CS301', title: 'Data Structures', instructor: 'Instructor A', credits: 4, students: 42 },
    { id: 'c2', code: 'BUS201', title: 'Marketing Principles', instructor: 'Instructor B', credits: 3, students: 38 },
    { id: 'c3', code: 'DES401', title: 'Interaction Design', instructor: 'Instructor C', credits: 4, students: 25 }
  ],
  attendance: [
    { id: 'a1', studentId: 's1', courseId: 'c1', date: '2026-08-19', status: 'Present' },
    { id: 'a2', studentId: 's2', courseId: 'c2', date: '2026-08-19', status: 'Present' },
    { id: 'a3', studentId: 's3', courseId: 'c1', date: '2026-08-19', status: 'Absent' }
  ]
};
function db() { if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2)); return JSON.parse(fs.readFileSync(DATA_FILE)); }
function save(data) { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }
function json(res, code, data) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); }
function id(prefix) { return prefix + crypto.randomBytes(4).toString('hex'); }
function body(req) { return new Promise((resolve, reject) => { let raw=''; req.on('data', x => raw += x); req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch(e) { reject(e); } }); }); }
function current(req) { const token = (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('sid=')); return token && sessions.get(token.slice(4)); }
function guard(req,res) { const user=current(req); if (!user) { json(res,401,{error:'Please sign in.'}); return null; } return user; }
function serveFile(res, file) { const ext=path.extname(file); const types={'.html':'text/html','.css':'text/css','.js':'application/javascript'}; fs.readFile(file,(e,d)=>{ if(e) return json(res,404,{error:'Not found'}); res.writeHead(200,{'Content-Type':types[ext]||'text/plain'}); res.end(d); }); }

const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url, `http://${req.headers.host}`); const p=url.pathname;
  if (p === '/api/login' && req.method === 'POST') { const b=await body(req), u=db().users.find(x=>x.email===b.email && x.password===b.password); if(!u) return json(res,401,{error:'Invalid email or password.'}); const token=crypto.randomBytes(24).toString('hex'); sessions.set(token,{id:u.id,name:u.name,email:u.email,role:u.role}); res.writeHead(200,{'Content-Type':'application/json','Set-Cookie':`sid=${token}; HttpOnly; SameSite=Lax; Path=/`}); return res.end(JSON.stringify({user:sessions.get(token)})); }
  if (p === '/api/logout' && req.method === 'POST') { const token=(req.headers.cookie||'').match(/sid=([^;]+)/); if(token) sessions.delete(token[1]); res.writeHead(204,{'Set-Cookie':'sid=; Max-Age=0; Path=/'}); return res.end(); }
  if (p === '/api/me') { const u=current(req); return u ? json(res,200,{user:u}) : json(res,401,{error:'Unauthenticated'}); }
  if (!p.startsWith('/api/')) return serveFile(res, p === '/' ? path.join(PUBLIC,'index.html') : path.join(PUBLIC,p));
  if (!guard(req,res)) return;
  let data=db();
  if (p === '/api/dashboard') { const present=data.attendance.filter(a=>a.status==='Present').length, total=data.attendance.length; return json(res,200,{students:data.students.length,courses:data.courses.length,active:data.students.filter(s=>s.status==='Active').length,attendance:total?Math.round(present/total*100):0,recent:data.students.slice(-4).reverse()}); }
  for (const key of ['students','courses','attendance']) {
    const base='/api/'+key, match=p.match(new RegExp('^'+base+'(?:/([^/]+))?$'));
    if (!match) continue; const itemId=match[1];
    if (req.method === 'GET') return json(res,200,{[key]:data[key]});
    if (req.method === 'POST') { const b=await body(req); const item={...b,id:id(key[0])}; data[key].push(item); save(data); return json(res,201,{item}); }
    const i=data[key].findIndex(x=>x.id===itemId); if(i<0) return json(res,404,{error:'Record not found'});
    if (req.method === 'PUT') { const b=await body(req); data[key][i]={...data[key][i],...b,id:itemId}; save(data); return json(res,200,{item:data[key][i]}); }
    if (req.method === 'DELETE') { data[key].splice(i,1); save(data); return json(res,204,{}); }
  }
  json(res,404,{error:'API route not found'});
});
server.listen(PORT,()=>console.log(`CampusHub running at http://localhost:${PORT}`));
