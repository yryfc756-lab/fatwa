
import os
import time
import json
import base64
from pypdf import PdfReader
from supabase import create_client, Client
import google.generativeai as genai
from google.generativeai import types

# Load Environment Variables
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

# Initialize Clients
genai.configure(api_key=GOOGLE_API_KEY)
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def split_text(text, chunk_size=800, overlap=100):
    chunks = []
    for i in range(0, len(text), chunk_size - overlap):
        chunks.append(text[i:i + chunk_size])
    return chunks

def ingest_pdf(file_path, book_name):
    reader = PdfReader(file_path)
    model = genai.GenerativeModel('gemini-1.5-flash-latest')
    
    print(f"Starting ingestion for: {book_name}")
    
    for i, page in enumerate(reader.pages):
        print(f"Processing Page {i+1}...")
        
        # 1. OCR Strategy: If text exists use it, otherwise use Gemini OCR
        text = page.extract_text()
        if not text or len(text) < 20:
            # Simple simulation: in reality, we'd convert page to image and send to Gemini
            # For this script, we'll assume text or manual upload
            print(f"Skipping OCR for page {i+1} - requires vision conversion in production")
            continue
            
        chunks = split_text(text)
        
        for chunk_idx, chunk in enumerate(chunks):
            # 2. Generate Embedding
            try:
                embedding_response = genai.embed_content(
                    model="models/embedding-001",
                    content=chunk,
                    task_type="retrieval_document"
                )
                embedding = embedding_response['embedding']
                
                # 3. Upsert to Supabase
                data = {
                    "content": chunk,
                    "metadata": {"book": book_name, "page": i + 1},
                    "embedding": embedding
                }
                
                supabase.table("documents").insert(data).execute()
                print(f"Inserted chunk {chunk_idx} of page {i+1}")
                
                # CRITICAL: Rate Limiting
                time.sleep(5)
                
            except Exception as e:
                print(f"Error on chunk {chunk_idx}: {e}")
                print("Waiting 60s for rate limit recovery...")
                time.sleep(60)

if __name__ == "__main__":
    # Example usage:
    # ingest_pdf("path/to/fatwa_book.pdf", "فتاوى اللجنة الدائمة")
    pass
