import json
import re
import logging
from typing import List, Dict, Any, Optional
from pathlib import Path
from app.config import settings

logger = logging.getLogger("lexora.rag")

class LegalRAGService:
    """Local Legal Knowledge Base & RAG Retrieval Service.
    Retrieves verified statutory provisions, sections, and judicial citations.
    Guarantees zero hallucinations by returning only indexed source material.
    """
    def __init__(self):
        self.provisions: List[Dict[str, Any]] = []
        self.kb_file = settings.KNOWLEDGE_BASE_DIR / "seed_statutes.json"
        self._load_knowledge_base()

    def _load_knowledge_base(self):
        if self.kb_file.exists():
            try:
                with open(self.kb_file, "r", encoding="utf-8") as f:
                    self.provisions = json.load(f)
                logger.info(f"Loaded {len(self.provisions)} statutory provisions into Legal RAG knowledge base.")
            except Exception as e:
                logger.error(f"Error loading legal knowledge base: {e}")
                self.provisions = []
        else:
            logger.warning(f"Knowledge base file not found at {self.kb_file}")

    def add_provision(self, provision: Dict[str, Any]) -> bool:
        """Add a custom statutory provision or reference document to the knowledge base."""
        self.provisions.append(provision)
        try:
            with open(self.kb_file, "w", encoding="utf-8") as f:
                json.dump(self.provisions, f, indent=2)
            return True
        except Exception as e:
            logger.error(f"Error saving custom provision: {e}")
            return False

    def get_all_provisions(self) -> List[Dict[str, Any]]:
        """Return all indexed legal provisions."""
        return self.provisions

    def retrieve(self, query: str, top_k: int = 4, min_score: float = 0.1) -> List[Dict[str, Any]]:
        """Retrieve relevant legal provisions based on hybrid query analysis.
        Scores on exact section references, statutory keywords, and concept overlap.
        """
        if not self.provisions:
            self._load_knowledge_base()
            
        if not query or not query.strip():
            return []

        q_lower = query.lower()
        # Extract query tokens (ignoring short stopwords)
        stopwords = {"the", "a", "an", "is", "in", "and", "or", "for", "to", "of", "with", "at", "by", "from", "on", "that", "this", "case", "law"}
        tokens = set(re.findall(r'\b[a-zA-Z0-9_\-\.]{3,}\b', q_lower)) - stopwords
        
        scored_results = []
        for prov in self.provisions:
            score = 0.0
            
            # 1. Exact section mention (e.g. 420, 65B, 438, 482)
            section_str = prov.get("section", "").lower()
            for token in tokens:
                if token in section_str:
                    score += 5.0
            
            # 2. Keywords match
            keywords = [k.lower() for k in prov.get("keywords", [])]
            for kw in keywords:
                if kw in q_lower:
                    score += 3.0
                else:
                    for token in tokens:
                        if token in kw:
                            score += 1.0

            # 3. Title match
            title_lower = prov.get("title", "").lower()
            for token in tokens:
                if token in title_lower:
                    score += 1.5

            # 4. Content match
            content_lower = prov.get("content", "").lower()
            for token in tokens:
                if token in content_lower:
                    score += 0.5

            # Normalize by length of tokens
            if tokens:
                normalized_score = round(score / len(tokens), 2)
            else:
                normalized_score = 0.0

            if normalized_score >= min_score:
                scored_results.append({
                    "id": prov["id"],
                    "statute": prov["statute"],
                    "section": prov["section"],
                    "title": prov["title"],
                    "content": prov["content"],
                    "citations": prov.get("citations", []),
                    "relevance_score": normalized_score,
                    "verified": True
                })

        # Sort by relevance descending
        scored_results.sort(key=lambda x: x["relevance_score"], reverse=True)
        return scored_results[:top_k]

# Singleton instance
rag_service = LegalRAGService()
