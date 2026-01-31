
import { Message, MessageRole, AgentStep } from "../types";

/**
 * التواصل مع الباك إند (FastAPI) الذي يدير سلسلة الوكلاء الستة
 */
export const callMuftiAPI = async (
  query: string,
  history: Message[],
  onStep: (step: AgentStep) => void
) => {
  onStep(AgentStep.GATEKEEPER);

  const response = await fetch("/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      history: history.map(m => ({ role: m.role, text: m.text }))
    })
  });

  if (!response.ok) throw new Error("فشل الاتصال بمجلس المفتي");

  const data = await response.json();
  
  if (data.status === "completed") {
    onStep(AgentStep.COMPLETED);
  } else {
    onStep(AgentStep.IDLE);
  }

  return data;
};
