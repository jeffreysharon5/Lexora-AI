import fitz  # PyMuPDF
import re
import json
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional
from app.services.ollama_service import ollama_service, ModelRole

logger = logging.getLogger("lexora.documents")

class DocumentService:
    """Extracts raw text and parses structured legal entities from uploaded documents."""

    def extract_text(self, file_path: str | Path, file_type: str) -> Dict[str, Any]:
        """Extract text and metadata from PDF, TXT, or DOCX."""
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"File not found: {file_path}")

        ext = path.suffix.lower()
        pages_content = []
        full_text = ""

        if ext == ".pdf":
            try:
                doc = fitz.open(str(path))
                for page_num in range(len(doc)):
                    page = doc[page_num]
                    text = page.get_text()
                    pages_content.append({
                        "page": page_num + 1,
                        "text": text.strip()
                    })
                    full_text += f"\n--- Page {page_num + 1} ---\n" + text
                doc.close()
            except Exception as e:
                logger.error(f"Error reading PDF {path}: {e}")
                raise
        elif ext in [".txt", ".text"]:
            try:
                with open(path, "r", encoding="utf-8", errors="ignore") as f:
                    full_text = f.read()
                pages_content.append({"page": 1, "text": full_text.strip()})
            except Exception as e:
                logger.error(f"Error reading text file {path}: {e}")
                raise
        elif ext in [".docx", ".doc"]:
            # Basic fallback text extraction for docx/doc or try reading text
            try:
                with open(path, "r", encoding="utf-8", errors="ignore") as f:
                    full_text = f.read()
                pages_content.append({"page": 1, "text": full_text[:5000].strip()})
            except Exception as e:
                logger.error(f"Error reading doc file {path}: {e}")
                full_text = ""
        else:
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                full_text = f.read()
            pages_content.append({"page": 1, "text": full_text.strip()})

        return {
            "full_text": full_text.strip(),
            "pages": pages_content,
            "page_count": len(pages_content),
            "char_count": len(full_text)
        }

    async def extract_structured_entities(self, text: str, filename: str) -> Dict[str, Any]:
        """Use fast model (qwen3:1.7b) and heuristics to extract entities, dates, amounts, and clauses."""
        if not text or not text.strip():
            return {
                "names": [],
                "dates": [],
                "amounts": [],
                "organizations": [],
                "clauses": [],
                "events": []
            }

        # 1. Regex heuristics
        date_pattern = r'\b(?:\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]+\d{4})\b'
        dates = list(set(re.findall(date_pattern, text, re.IGNORECASE)))[:10]

        amount_pattern = r'(?:Rs\.?|INR|₹|USD|\$)\s*[\d,]+(?:\.\d+)?(?:\s*(?:Lakh|Crore|Million|Billion))?'
        amounts = list(set(re.findall(amount_pattern, text, re.IGNORECASE)))[:10]

        # 2. Fast LLM Extraction using qwen3:1.7b
        sample_text = text[:3500]  # First 3500 characters
        prompt = f"""You are a specialized legal document information extractor.
Analyze the following legal document excerpt and extract structured entities.
Return ONLY a valid JSON object with the following keys:
- "names": list of individuals, parties, or accused persons mentioned
- "organizations": list of companies, banks, police stations, courts mentioned
- "dates": list of specific dates mentioned
- "amounts": list of monetary values or transaction figures
- "key_clauses_or_allegations": list of short summary strings for key contractual clauses, charges, or factual allegations
- "events": list of objects with "date" and "event" description

DOCUMENT EXCERPT ({filename}):
\"\"\"{sample_text}\"\"\"

Output valid JSON only:"""

        try:
            res = await ollama_service.generate(
                prompt=prompt,
                role=ModelRole.EXTRACTION_FAST,
                format_json=True,
                temperature=0.1,
                timeout=45.0
            )
            raw_json = res["response"].strip()
            parsed = json.loads(raw_json)
            
            # Combine heuristic dates/amounts if LLM missed any
            if not parsed.get("dates") and dates:
                parsed["dates"] = dates
            if not parsed.get("amounts") and amounts:
                parsed["amounts"] = amounts

            return parsed
        except Exception as e:
            logger.warning(f"Fast LLM extraction failed ({e}), falling back to regex extraction.")
            return {
                "names": [],
                "organizations": [],
                "dates": dates,
                "amounts": amounts,
                "key_clauses_or_allegations": ["Factual excerpt extracted from " + filename],
                "events": [{"date": d, "event": f"Reference date noted in {filename}"} for d in dates[:4]]
            }

document_service = DocumentService()
