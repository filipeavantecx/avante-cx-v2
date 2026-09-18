const fs=require('fs');

function patch(path,fn){
  const before=fs.readFileSync(path,'utf8');
  const after=fn(before);
  if(after!==before) fs.writeFileSync(path,after);
}

patch('src/App.jsx',s=>{
  if(!s.includes("WhatsAppPage")) s=s.replace("import ChatPage from './pages/ChatPage'","import ChatPage from './pages/ChatPage'\nimport WhatsAppPage from './pages/WhatsAppPage'");
  if(!s.includes('path="whatsapp"')) s=s.replace('path="chat" element={<ProtectedRoute><ChatPage/></ProtectedRoute>}/>','path="chat" element={<ProtectedRoute><ChatPage/></ProtectedRoute>}/>\n      <Route path="whatsapp" element={<ProtectedRoute><WhatsAppPage/></ProtectedRoute>}/>');
  return s;
});

patch('src/components/AppLayout.jsx',s=>{
  if(!s.includes("'/whatsapp'")) s=s.replace("['/chat', 'Chat', MessageCircle, null],","['/chat', 'Chat', MessageCircle, null],\n  ['/whatsapp', 'WhatsApp', MessageCircle, null],");
  return s;
});

console.log('Central WhatsApp habilitada no build.');
