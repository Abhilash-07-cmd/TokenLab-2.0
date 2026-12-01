# TokenLab 2.0 🧠

An interactive LLM Tokenization Explorer built with React and Flask that helps users understand how Large Language Models process text through tokenization, token IDs, and related concepts.

## 🚀 About the Project

TokenLab 2.0 is an educational tool designed to visualize and explore how text is converted into tokens by different tokenizer models.

It provides an interactive interface for analyzing text, comparing tokenizers, exploring vocabulary, and understanding the LLM processing pipeline.

## ✨ Features

### 1. Token Analyzer
- Analyze text using a tokenizer.
- Visualize individual tokens.
- Explore token IDs.
- View token statistics.

### 2. Tokenizer Compare
- Compare tokenization across supported tokenizer models.
- Observe differences in token count and text splitting.

### 3. Pipeline Explorer
- Explore the stages involved in LLM text processing.
- Understand the journey from raw text to tokens and numerical representations.

### 4. Batch Playground
- Analyze multiple text samples together.
- Compare tokenization across different inputs.

### 5. Vocabulary Explorer
- Explore tokenizer vocabulary.
- Understand the relationship between tokens and token IDs.

## 🛠️ Tech Stack

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Python
- Flask
- Flask-CORS
- tiktoken

## 📂 Project Structure

```text
TokenLab-2.0/
│
├── app.py
├── requirements.txt
├── .gitignore
│
└── frontend/
    ├── package.json
    ├── index.html
    ├── src/
    └── public/
