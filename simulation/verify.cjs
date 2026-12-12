// Run from any working directory with Node.js. No third-party packages.
const {execFileSync}=require('node:child_process');
const {readdirSync}=require('node:fs');
const {join}=require('node:path');
const run=args=>execFileSync(process.execPath,args,{cwd:__dirname,stdio:'inherit'});
const tests=readdirSync(join(__dirname,'tests'))
  .filter(name=>name.endsWith('.cjs') && name!=='replay.cjs')
  .map(name=>'tests/'+name);
run(['--test',...tests]);
run(['study.cjs','--check']);
