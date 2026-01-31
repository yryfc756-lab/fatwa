
import os
import json
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List
import google.generativeai as genai
from supabase import create_client, Client

app = FastAPI()

# Configuration
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

# Clients
genai.configure(api_key=GOOGLE_API_KEY)
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

class MessageSchema(BaseModel):
    role: str
    text: str

class ChatRequest(BaseModel):
    query: str
    history: List[MessageSchema]

@app.post("/chat")
async def chat_endpoint(request: ChatRequest):
    # استخدام Gemini 3 Flash للاستقصاء والتحليل
    model_flash = genai.GenerativeModel('gemini-3-flash-preview')
    
    # 1. البواب الاستقصائي (The Investigative Gatekeeper)
    history_str = "\n".join([f"{m.role}: {m.text}" for m in request.history[-4:]])
    
    gatekeeper_prompt = f"""
    أنت 'البواب الفقيه المستقصي'. وظيفتك تحليل فتوى المستخدم قبل البحث.
    الهدف: لا تسمح بالبحث إلا إذا اكتملت 'حيثيات الفتوى'.
    
    السياق السابق: {history_str}
    المدخل الجديد: {request.query}
    
    قواعدك:
    1. ابحث عن النواقص: (مكان الواقعة، حالة السائل، هل هناك ضرورة قصوى، تفاصيل طبية أو مالية دقيقة).
    2. إذا كان السؤال عاماً أو ينقصه تفصيل مؤثر في الحكم، اطلب التوضيح بأسئلة ذكية (action: clarify).
    3. إذا كانت الصورة مكتملة تماماً، لخص المسألة في تقرير فني (action: search).
    
    أجب بصيغة JSON فقط:
    {{
      "action": "clarify" | "search",
      "text_to_user": "أسئلتك الاستقصائية للسائل بلهجة رصينة",
      "search_query": "تقرير الحيثيات المكتمل للبحث في المراجع"
    }}
    """
    
    try:
        gate_res = model_flash.generate_content(
            gatekeeper_prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        decision = json.loads(gate_res.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gatekeeper error: {str(e)}")
    
    if decision["action"] == "clarify":
        return {"status": "clarify", "answer": decision["text_to_user"]}

    # 2. البحث المتجهي في الطبقات (Tiered Vector Search)
    search_query = decision["search_query"]
    try:
        embedding_res = genai.embed_content(
            model="models/text-embedding-004",
            content=search_query,
            task_type="retrieval_query"
        )
        query_vector = embedding_res['embedding']

        # جلب 15 نتيجة لتمثيل الطبقات (الأمهات، ثم الموسوعات، ثم الفتاوى المعاصرة)
        rpc_res = supabase.rpc("match_documents", {
            "query_embedding": query_vector,
            "match_threshold": 0.65,
            "match_count": 15
        }).execute()
        
        context_chunks = rpc_res.data
        if not context_chunks:
            return {"status": "completed", "answer": "بعد فحص المراجع المتاحة، لم أجد علة فقهية مطابقة لهذه النازلة، والأحوط مراجعة هيئة كبار العلماء مباشرة."}

        # 3. محرك المفتي (Tiered Reasoning Engine)
        mufti_prompt = f"""
        أنت المفتي المحقق. مهمتك الاستنباط المتسلسل من النصوص التالية.
        المسألة: {search_query}
        
        النصوص المستخرجة (مرتبة حسب الأولوية العلمية):
        {json.dumps(context_chunks, ensure_ascii=False)}

        منهجية البحث المتسلسل (5 فـ 5):
        - المرحلة 1: افحص أول 5 نصوص (أمهات الكتب). إذا وجدت الحكم والعلة، توقف وصُغ الفتوى.
        - المرحلة 2: إذا لم تجد، انتقل للـ 5 التالية (الموسوعات المقارنة).
        - المرحلة 3: إذا لم تجد، افحص الـ 5 الأخيرة (الفتاوى المعاصرة).
        - في حال عدم وجود معلومة صريحة أو قياس صحيح في أي منها، قل: "لم أجد معلومة كافية في المراجع العلمية".
        
        الشروط:
        - استخرج الأدلة بحد أقصى 5.
        - اذكر الكتاب والصفحة.
        - صُغ الفتوى بأسلوب شرعي أكاديمي.
        - الناتج: "الفتوى الشرعية" فقط.
        """

        mufti_res = model_flash.generate_content(mufti_prompt)
        answer = mufti_res.text

        return {
            "status": "completed",
            "answer": answer
        }

    except Exception as e:
        print(f"Engine Error: {e}")
        return {"status": "completed", "answer": "أواجه صعوبة تقنية في جلب المراجع حالياً، يرجى المحاولة بعد قليل."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
