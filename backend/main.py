
import codecs
import random
from collections import Counter
from functools import lru_cache

import regex
import tiktoken

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# =========================================================
# CONFIGURATION
# =========================================================

MAX_CHARS = 50_000
MAX_PIPELINE_CHARS = 2_000
MAX_BATCH_ITEMS = 50
MAX_BATCH_TEXT_CHARS = 1_000

TOKENIZERS = {
    "o200k_base": "GPT-4o / GPT-4.1 family",
    "cl100k_base": "GPT-4 / GPT-3.5 family",
    "p50k_base": "GPT-3 / Codex family",
    "r50k_base": "GPT-2 / GPT-3 family",
    "gpt2": "GPT-2 encoding",
}


# =========================================================
# APPLICATION
# =========================================================

app = FastAPI(
    title="TokenLab API",
    description="Interactive tokenizer and BPE exploration API",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# REQUEST MODELS
# =========================================================

class TokenizeRequest(BaseModel):
    text: str = Field(..., max_length=MAX_CHARS)
    tokenizer: str = "o200k_base"


class CompareRequest(BaseModel):
    text: str = Field(..., max_length=MAX_CHARS)


class BatchRequest(BaseModel):
    texts: list[str] = Field(..., min_length=1, max_length=MAX_BATCH_ITEMS)
    tokenizer: str = "o200k_base"


class PipelineRequest(BaseModel):
    text: str = Field(..., max_length=MAX_CHARS)
    tokenizer: str = "o200k_base"


# =========================================================
# TOKENIZER HELPERS
# =========================================================

@lru_cache(maxsize=None)
def load_encoding(name: str):
    return tiktoken.get_encoding(name)


def get_encoding(name: str):

    if name not in TOKENIZERS:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown tokenizer: {name}"
        )

    try:
        return load_encoding(name)

    except Exception:
        raise HTTPException(
            status_code=503,
            detail=f"Unable to load tokenizer: {name}"
        )


def encode_text(encoding, text: str):
    return encoding.encode(text, disallowed_special=())


def get_token_bytes(encoding, token_id: int):
    return encoding.decode_single_token_bytes(token_id)


def display_bytes(raw: bytes):
    return raw.decode("utf-8", errors="replace")


def utf16_length(text: str):
    return len(text.encode("utf-16-le")) // 2


def get_regex_chunks(encoding, text: str):
    return list(regex.finditer(encoding._pat_str, text))


# =========================================================
# TOKEN CATEGORIES
# =========================================================

def categorize_token(
    token_text,
    fragment,
    start_cp,
    end_cp,
    chunk_starts,
    chunk_ends
):

    stripped = token_text.strip()

    if fragment:
        return "fragment"

    if not stripped:
        return "space"

    if all(char.isdigit() for char in stripped):
        return "number"

    if all(not char.isalnum() for char in stripped):

        if any(ord(char) > 2000 for char in stripped):
            return "symbol"

        return "punctuation"

    if start_cp in chunk_starts and end_cp in chunk_ends:
        return "word"

    return "subword"


# =========================================================
# TOKEN ANALYSIS
# =========================================================

def analyze_tokens(encoding, text):

    token_ids = encode_text(encoding, text)

    regex_matches = get_regex_chunks(encoding, text)

    chunk_starts = {match.start() for match in regex_matches}
    chunk_ends = {match.end() for match in regex_matches}

    decoder = codecs.getincrementaldecoder("utf-8")(
        errors="replace"
    )

    tokens = []

    position_cp = 0
    position_u16 = 0

    for token_id in token_ids:

        raw = get_token_bytes(encoding, token_id)

        token_text = display_bytes(raw)

        try:
            raw.decode("utf-8")
            fragment = False

        except UnicodeDecodeError:
            fragment = True

        decoded_output = decoder.decode(raw)

        start_cp = position_cp
        start_u16 = position_u16

        position_cp += len(decoded_output)
        position_u16 += utf16_length(decoded_output)

        category = categorize_token(
            token_text,
            fragment,
            start_cp,
            position_cp,
            chunk_starts,
            chunk_ends
        )

        tokens.append({
            "id": token_id,
            "text": token_text,
            "hex": raw.hex(" "),
            "bytes": len(raw),
            "category": category,
            "fragment": fragment,
            "start": start_u16,
            "end": position_u16
        })

    # Flush remaining decoder output
    tail = decoder.decode(b"", final=True)

    if tail and tokens:
        tokens[-1]["end"] += utf16_length(tail)

    return token_ids, tokens


# =========================================================
# STATISTICS
# =========================================================

def build_statistics(text, token_ids, tokens):

    token_count = len(token_ids)

    word_count = len(text.split())

    total_bytes = len(text.encode("utf-8"))

    categories = Counter(
        token["category"] for token in tokens
    )

    unique_tokens = len(set(token_ids))

    token_lengths = Counter()

    for token in tokens:

        length = len(token["text"])

        if length == 0:
            length = 1

        if length >= 8:
            token_lengths["8+"] += 1

        else:
            token_lengths[str(length)] += 1

    for i in range(1, 8):
        token_lengths.setdefault(str(i), 0)

    token_lengths.setdefault("8+", 0)

    top_tokens = Counter(
        token["text"] for token in tokens
    ).most_common(8)

    return {
        "bytes": total_bytes,
        "unique_tokens": unique_tokens,

        "chars_per_token": round(
            len(text) / token_count, 2
        ) if token_count else 0,

        "bytes_per_token": round(
            total_bytes / token_count, 2
        ) if token_count else 0,

        "tokens_per_word": round(
            token_count / word_count, 2
        ) if word_count else 0,

        "categories": dict(categories),

        "length_hist": dict(token_lengths),

        "top_tokens": [
            {
                "text": text,
                "count": count
            }
            for text, count in top_tokens
        ]
    }


# =========================================================
# ROOT & HEALTH
# =========================================================

@app.get("/")
def home():

    return {
        "message": "TokenLab API is running",
        "version": "2.0.0",
        "docs": "/docs"
    }


@app.get("/api/health")
def health():

    return {
        "status": "healthy",
        "service": "TokenLab API"
    }


# =========================================================
# TOKENIZER LIST
# =========================================================

@app.get("/api/tokenizers")
def list_tokenizers():

    result = []

    for encoding_name, label in TOKENIZERS.items():

        try:
            encoding = get_encoding(encoding_name)
            vocab_size = encoding.n_vocab

        except HTTPException:
            vocab_size = None

        result.append({
            "id": encoding_name,
            "label": label,
            "n_vocab": vocab_size
        })

    return {
        "tokenizers": result
    }


# =========================================================
# TOKENIZE ENDPOINT
# =========================================================

@app.post("/api/tokenize")
def tokenize(req: TokenizeRequest):

    encoding = get_encoding(req.tokenizer)

    token_ids, tokens = analyze_tokens(
        encoding,
        req.text
    )

    statistics = build_statistics(
        req.text,
        token_ids,
        tokens
    )

    return {
        "original_text": req.text,
        "tokenizer": req.tokenizer,
        "tokens": tokens,
        "token_ids": token_ids,
        "token_count": len(token_ids),
        "word_count": len(req.text.split()),
        "character_count": len(req.text),
        "stats": statistics
    }


# =========================================================
# COMPARE TOKENIZERS
# =========================================================

@app.post("/api/compare")
def compare_tokenizers(req: CompareRequest):

    rows = []

    for encoding_name, label in TOKENIZERS.items():

        encoding = get_encoding(encoding_name)

        token_ids = encode_text(
            encoding,
            req.text
        )

        count = len(token_ids)

        rows.append({
            "id": encoding_name,
            "label": label,
            "count": count,

            "chars_per_token": round(
                len(req.text) / count, 2
            ) if count else 0
        })

    return {
        "rows": rows
    }


# =========================================================
# BATCH TOKENIZATION
# =========================================================

@app.post("/api/batch")
def batch_tokenize(req: BatchRequest):

    encoding = get_encoding(req.tokenizer)

    results = []

    for text in req.texts:

        if len(text) > MAX_BATCH_TEXT_CHARS:

            raise HTTPException(
                status_code=400,
                detail="Each text must be 1,000 characters or fewer."
            )

        token_ids = encode_text(
            encoding,
            text
        )

        pieces = []

        for token_id in token_ids:

            raw = get_token_bytes(
                encoding,
                token_id
            )

            pieces.append({
                "id": token_id,
                "text": display_bytes(raw),
                "hex": raw.hex(" ")
            })

        results.append({
            "text": text,
            "count": len(token_ids),
            "chars": len(text),
            "pieces": pieces
        })

    return {
        "tokenizer": req.tokenizer,
        "results": results
    }


# =========================================================
# TOKENIZATION PIPELINE
# =========================================================

@app.post("/api/pipeline")
def pipeline(req: PipelineRequest):

    encoding = get_encoding(req.tokenizer)

    truncated = len(req.text) > MAX_PIPELINE_CHARS

    text = req.text[:MAX_PIPELINE_CHARS]

    raw_bytes = text.encode("utf-8")

    chunks = []

    all_ids = []

    matches = get_regex_chunks(
        encoding,
        text
    )

    for match in matches:

        chunk_text = match.group()

        chunk_ids = encode_text(
            encoding,
            chunk_text
        )

        all_ids.extend(chunk_ids)

        chunk_tokens = []

        for token_id in chunk_ids:

            raw = get_token_bytes(
                encoding,
                token_id
            )

            chunk_tokens.append({
                "id": token_id,
                "text": display_bytes(raw),
                "hex": raw.hex(" ")
            })

        chunks.append({
            "text": chunk_text,
            "start": match.start(),
            "end": match.end(),
            "tokens": chunk_tokens
        })

    return {
        "tokenizer": req.tokenizer,
        "truncated": truncated,
        "raw": text,
        "byte_count": len(raw_bytes),
        "bytes": [
            f"{byte:02x}"
            for byte in raw_bytes[:600]
        ],
        "chunks": chunks,
        "ids": all_ids
    }


# =========================================================
# VOCABULARY LOOKUP
# =========================================================

@app.get("/api/vocab/{tokenizer}/{token_id}")
def vocabulary_lookup(
    tokenizer: str,
    token_id: int
):

    encoding = get_encoding(tokenizer)

    try:

        raw = get_token_bytes(
            encoding,
            token_id
        )

    except (KeyError, ValueError, OverflowError):

        raise HTTPException(
            status_code=404,
            detail=f"Token ID {token_id} not found."
        )

    return {
        "id": token_id,
        "text": display_bytes(raw),
        "hex": raw.hex(" "),
        "bytes": len(raw)
    }


# =========================================================
# RANDOM VOCABULARY TOKEN
# =========================================================

@app.get("/api/vocab/{tokenizer}")
def random_vocabulary_token(tokenizer: str):

    encoding = get_encoding(tokenizer)

    for _ in range(20):

        token_id = random.randrange(
            encoding.n_vocab
        )

        try:

            raw = get_token_bytes(
                encoding,
                token_id
            )

        except (KeyError, ValueError, OverflowError):
            continue

        return {
            "id": token_id,
            "text": display_bytes(raw),
            "hex": raw.hex(" "),
            "bytes": len(raw)
        }

    raise HTTPException(
        status_code=500,
        detail="Could not find a valid random token."
    )


# =========================================================
# RUN APPLICATION
# =========================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True
    )
