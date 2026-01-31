
import React, { useState, useRef, useEffect } from 'react';
import { Message, MessageRole, AgentStep } from './types';
import { callMuftiAPI } from './services/muftiEngine';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: MessageRole.MUFTI,
      text: "مرحباً بكم في مجلس المفتي الذكي. أنا البواب، وظيفتي التأكد من اكتمال كافة تفاصيل مسألتكم (الحيثيات) قبل عرضها على مراجع الاستنباط لضمان دقة الحكم الشرعي.",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<AgentStep>(AgentStep.IDLE);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: MessageRole.USER, text: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const result = await callMuftiAPI(input, messages, (step) => setCurrentStep(step));

      const muftiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: MessageRole.MUFTI,
        text: result.answer,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, muftiMsg]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: 'err',
        role: MessageRole.MUFTI,
        text: "نعتذر، حدث اضطراب في الاتصال بالمجلس الفقهي.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
      setCurrentStep(AgentStep.IDLE);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#fcfdfd] overflow-hidden font-sans">
      <header className="bg-emerald-950 text-white px-6 py-4 shadow-xl flex items-center justify-between border-b-4 border-amber-500 z-50">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 md:w-12 md:h-12 bg-amber-500 rounded-xl flex items-center justify-center text-emerald-950 shadow-lg transform -rotate-2">
            <i className="fa-solid fa-kaaba text-xl md:text-2xl"></i>
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black quran-font text-amber-50 leading-tight">المفتي الذكي</h1>
            <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em] flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Gemini 3 Flash • استقصاء الحيثيات
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 scrollbar-hide bg-[url('https://www.transparenttextures.com/patterns/pinstriped-suit.png')]">
        <div className="max-w-4xl mx-auto space-y-10 pb-12">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.role === MessageRole.USER ? 'items-start' : 'items-end'}`}>
              <div className={`relative p-6 md:p-8 rounded-[2rem] shadow-xl transition-all duration-300 max-w-[95%] md:max-w-[85%] ${
                msg.role === MessageRole.USER 
                  ? 'bg-emerald-800 text-white rounded-tr-none border-l-4 border-amber-400' 
                  : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none border-r-4 border-r-amber-500'
              }`}>
                <div className="quran-font text-xl md:text-2xl leading-relaxed whitespace-pre-wrap tracking-wide">
                  {msg.text}
                </div>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex flex-col items-end animate-in fade-in duration-300">
              <div className="bg-white/90 backdrop-blur-sm p-6 rounded-[2rem] rounded-tl-none shadow-2xl border-r-4 border-r-amber-500 flex flex-col gap-3 min-w-[280px]">
                <div className="flex items-center gap-4 text-emerald-900">
                  <i className="fa-solid fa-feather-pointed animate-bounce text-amber-600"></i>
                  <div className="text-sm font-black uppercase tracking-wider">
                    {currentStep === AgentStep.GATEKEEPER ? 'البواب يحلل الحيثيات...' : 'استنباط متسلسل من أمهات الكتب...'}
                  </div>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 animate-[loading_1s_infinite]"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 p-6 md:p-8 shadow-[0_-10px_40px_rgba(0,0,0,0.02)]">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="relative group">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب تفاصيل مسألتك هنا.."
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] py-5 md:py-6 pr-8 pl-20 focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50/50 transition-all text-lg md:text-xl quran-font outline-none"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-emerald-900 text-white w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center hover:bg-emerald-950 shadow-lg disabled:bg-slate-200 transition-all active:scale-95"
            >
              {isLoading ? <i className="fa-solid fa-spinner animate-spin"></i> : <i className="fa-solid fa-magnifying-glass"></i>}
            </button>
          </form>
          <div className="mt-4 flex justify-center gap-4 opacity-30 text-[8px] md:text-[9px] font-black uppercase tracking-[0.3em] text-emerald-900">
            <span>تحليل النازلة</span>
            <i className="fa-solid fa-chevron-left"></i>
            <span>جمع الحيثيات</span>
            <i className="fa-solid fa-chevron-left"></i>
            <span>الاستنباط المتسلسل</span>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes loading { 0% { transform: translateX(-100%); } 100% { transform: translateX(400%); } }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

export default App;
