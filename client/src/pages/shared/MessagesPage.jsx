import { useEffect, useRef, useState } from 'react';
import { Send, Paperclip, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { formatDateTime } from '../../utils/formatters';

export const MessagesPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [threads, setThreads] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    api.get('/messages/threads').then((res) => {
      const list = res.data.data || [];
      setThreads(list);
      if (list.length > 0 && !activeProject) {
        setActiveProject(list[0].project);
      }
    });
  }, []);

  useEffect(() => {
    if (!activeProject) return;
    api.get(`/messages/${activeProject._id}`).then((res) => {
      setMessages(res.data.data || []);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    });

    if (socket) {
      socket.emit('project:join', activeProject._id);
      const handler = (msg) => {
        if (msg.project === activeProject._id) {
          setMessages((prev) => [...prev, msg]);
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
        }
      };
      socket.on('message:new', handler);
      return () => {
        socket.emit('project:leave', activeProject._id);
        socket.off('message:new', handler);
      };
    }
  }, [activeProject?._id, socket]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeProject || (!text.trim() && !file)) return;
    try {
      const formData = new FormData();
      formData.append('projectId', activeProject._id);
      formData.append('content', text);
      if (file) formData.append('attachments', file);

      const res = await api.post('/messages', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (!socket) {
        setMessages((prev) => [...prev, res.data.data]);
      }
      setText('');
      setFile(null);
    } catch {
      toast.error('Failed to send message');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Breadcrumbs items={[{ label: 'Messages' }]} />
        <h1 className="mt-1 text-xl sm:text-2xl font-bold">Project Communication</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[540px]">
        <Card padding="p-3" className="space-y-1 max-h-[540px] overflow-y-auto">
          <p className="px-2 py-1 text-xs font-semibold uppercase text-slate-400">Project Channels</p>
          {threads.map((t) => (
            <button
              key={t.project._id}
              onClick={() => setActiveProject(t.project)}
              className={`w-full text-left p-3 rounded-lg transition-colors flex items-center justify-between gap-2 ${
                activeProject?._id === t.project._id
                  ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{t.project.name}</p>
                <p className="text-xs text-slate-500 truncate">{t.lastMessage?.content || 'No messages yet'}</p>
              </div>
              {t.unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-primary-600 text-white">
                  {t.unreadCount}
                </span>
              )}
            </button>
          ))}
        </Card>

        <Card padding="p-0" className="lg:col-span-2 flex flex-col h-[540px]">
          {activeProject ? (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-sm">{activeProject.name}</h2>
                  <p className="text-xs text-slate-500">{activeProject.code} • Real-time thread</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((m) => {
                  const isMe = m.sender?._id === user?._id;
                  return (
                    <div key={m._id} className={`flex gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}>
                      {!isMe && <Avatar src={m.sender?.avatar} name={m.sender?.name} size="sm" />}
                      <div
                        className={`max-w-[78%] rounded-xl px-3.5 py-2.5 text-sm ${
                          isMe
                            ? 'bg-primary-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {!isMe && (
                          <p className="text-[11px] font-semibold opacity-75 mb-0.5">
                            {m.sender?.name} ({m.sender?.role})
                          </p>
                        )}
                        {m.content && <p className="whitespace-pre-wrap">{m.content}</p>}
                        {m.attachments?.map((att, idx) => (
                          <a key={idx} href={att.url} target="_blank" rel="noreferrer" className="block mt-1 text-xs underline">
                            📎 {att.originalName}
                          </a>
                        ))}
                        <p className={`text-[10px] mt-1 ${isMe ? 'text-primary-100' : 'text-slate-400'}`}>
                          {formatDateTime(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleSend} className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <label className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                  <Paperclip className="w-4 h-4" />
                  <input type="file" className="hidden" onChange={(e) => setFile(e.target.files[0])} />
                </label>
                <input
                  type="text"
                  placeholder={file ? `Attached: ${file.name}` : 'Type a message...'}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent outline-none"
                />
                <Button type="submit" size="sm"><Send className="w-4 h-4" /></Button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <MessageSquare className="w-8 h-8 mb-2" />
              <p className="text-sm">Select a project channel to start messaging</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
