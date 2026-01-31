
export enum MessageRole {
  USER = 'user',
  MUFTI = 'mufti',
  SYSTEM = 'system'
}

export enum AgentStep {
  IDLE = 'idle',
  GATEKEEPER = 'gatekeeper', // العميل 1: جمع الحيثيات
  DESCRIBER = 'describer',     // العميل 2: الوصف العلمي والواقعي
  REASONER = 'reasoner',       // العميل 3: استخراج العلل من الكتب
  LINKER = 'linker',           // العميل 4: الربط والقياس الأصولي
  DRAFTER = 'drafter',         // العميل 5: صياغة الفتوى
  REVIEWER = 'reviewer',       // العميل 6: المراجعة والتدقيق النهائي
  COMPLETED = 'completed'
}

export interface Source {
  book: string;
  page: string;
  excerpt: string;
}

export interface Message {
  id: string;
  role: MessageRole;
  text: string;
  sources?: Source[];
  timestamp: Date;
  isThinking?: boolean;
  currentStep?: AgentStep;
}
