// Bundle the same editable index.html and local scripts into one offline file.
const fs=require('node:fs'),path=require('node:path');
const local=file=>path.join(__dirname,file);
const read=file=>fs.readFileSync(local(file),'utf8').replace(/\r\n/g,'\n');
const license=read(fs.existsSync(local('LICENSE'))?'LICENSE':'../LICENSE');
const image=fs.readFileSync(local('src/helmet.jpg')).toString('base64');
const page=read('index.html')
  .replace('<head>',()=>'<head>\n<!--\n'+license+'\n-->')
  .replace(/<link rel="stylesheet" href="(src\/[\w-]+\.css)">/g,(_,name)=>'<style>'+read(name)+'</style>')
  .replace(/<script src="(src\/[\w-]+\.js)"><\/script>/g,(_,name)=>{
    const source=read(name);
    new Function(source);
    if(/<\/script/i.test(source))throw Error('Inline script terminator in '+name);
    return '<script>'+source+'</script>';
  })
  .replace('src="src/helmet.jpg"',()=> 'src="data:image/jpeg;base64,'+image+'"');
if(/(?:src|href)="src\//.test(page))throw Error('Unresolved resource in bundle');
fs.writeFileSync(local('PipistrelloLab.html'),page);
