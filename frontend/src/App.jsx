
import React, { useEffect, useState } from "react";
import {
  Activity,
  ArrowDown,
  BarChart3,
  Binary,
  BookOpen,
  Boxes,
  Braces,
  Check,
  ChevronRight,
  CircleHelp,
  Code2,
  Copy,
  Database,
  FileText,
  Layers,
  RefreshCw,
  Search,
  Sparkles,
  Terminal,
  Zap
} from "lucide-react";


const API = "http://127.0.0.1:8000";

const NAVIGATION = [
  { id: "analyzer", label: "Token Analyzer", icon: Layers },
  { id: "compare", label: "Tokenizer Compare", icon: BarChart3 },
  { id: "pipeline", label: "Pipeline Explorer", icon: Activity },
  { id: "batch", label: "Batch Playground", icon: Braces },
  { id: "vocab", label: "Vocabulary Explorer", icon: Database }
];

const COLORS = {
  word: "blue",
  subword: "purple",
  space: "gray",
  number: "green",
  punctuation: "orange",
  symbol: "pink",
  fragment: "red"
};


async function apiRequest(path, options = {}) {

  const response = await fetch(`${API}${path}`, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });

  const data = await response.json();

  if (!response.ok) {

    throw new Error(
      data.detail || data.error || "API request failed"
    );
  }

  return data;
}


function App() {

  const [page, setPage] = useState("analyzer");

  const [tokenizers, setTokenizers] = useState([]);

  const [tokenizer, setTokenizer] = useState("o200k_base");

  const [apiStatus, setApiStatus] = useState("checking");


  useEffect(() => {

    async function loadTokenizers() {

      try {

        const data = await apiRequest("/api/tokenizers");

        setTokenizers(data.tokenizers);

        setApiStatus("connected");

      } catch {

        setApiStatus("disconnected");
      }
    }

    loadTokenizers();

  }, []);


  const activePage = NAVIGATION.find(
    item => item.id === page
  );


  return (

    <div className="app-shell">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">

          <div className="brand-icon">
            <Binary size={24} />
          </div>

          <div>
            <div className="brand-name">
              TokenLab
            </div>

            <div className="brand-subtitle">
              LLM TOKEN EXPLORER
            </div>
          </div>

        </div>


        <div className="nav-label">
          WORKSPACE
        </div>


        <nav className="navigation">

          {NAVIGATION.map(item => {

            const Icon = item.icon;

            return (

              <button
                key={item.id}
                className={`nav-item ${page === item.id ? "active" : ""}`}
                onClick={() => setPage(item.id)}
              >

                <Icon size={18} />

                <span>{item.label}</span>

                {page === item.id && (
                  <ChevronRight size={16} className="nav-arrow" />
                )}

              </button>
            );
          })}

        </nav>


        <div className="sidebar-bottom">

          <div className="connection-card">

            <div className="connection-title">
              API STATUS
            </div>

            <div className="connection-status">

              <span
                className={`status-dot ${
                  apiStatus === "connected"
                    ? "online"
                    : apiStatus === "disconnected"
                    ? "offline"
                    : ""
                }`}
              />

              {apiStatus === "connected"
                ? "Backend connected"
                : apiStatus === "disconnected"
                ? "Backend unavailable"
                : "Checking connection..."}
            </div>

          </div>


          <div className="sidebar-footer">

            <div className="footer-icon">
              <Sparkles size={16} />
            </div>

            <div>
              <strong>TokenLab 2.0</strong>

              <div className="muted-small">
                Built for learning LLM internals
              </div>
            </div>

          </div>

        </div>

      </aside>


      {/* MAIN */}

      <main className="main-content">


        {/* TOP BAR */}

        <header className="topbar">

          <div className="breadcrumbs">

            <span>Workspace</span>

            <ChevronRight size={15} />

            <strong>
              {activePage?.label}
            </strong>

          </div>


          <div className="topbar-right">

            <div className="model-select">

              <div className="model-icon">
                <Zap size={15} />
              </div>

              <select
                value={tokenizer}
                onChange={e => setTokenizer(e.target.value)}
              >

                {tokenizers.map(item => (

                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.label}
                  </option>

                ))}

              </select>

            </div>

          </div>

        </header>


        {/* PAGE */}

        <div className="page-container">


          {page === "analyzer" && (

            <Analyzer
              tokenizer={tokenizer}
              tokenizers={tokenizers}
            />

          )}


          {page === "compare" && (

            <Compare
              tokenizers={tokenizers}
            />

          )}


          {page === "pipeline" && (

            <Pipeline
              tokenizer={tokenizer}
            />

          )}


          {page === "batch" && (

            <Batch
              tokenizer={tokenizer}
            />

          )}


          {page === "vocab" && (

            <Vocabulary
              tokenizer={tokenizer}
            />

          )}


        </div>

      </main>

    </div>
  );
}


// ==========================================================
// PAGE HEADER
// ==========================================================

function PageHeader({ eyebrow, title, description }) {

  return (

    <div className="page-header">

      <div className="eyebrow">
        {eyebrow}
      </div>

      <h1>{title}</h1>

      <p>{description}</p>

    </div>
  );
}


// ==========================================================
// STAT CARD
// ==========================================================

function StatCard({ label, value, description, icon: Icon }) {

  return (

    <div className="stat-card">

      <div className="stat-top">

        <span>{label}</span>

        <div className="stat-icon">
          <Icon size={18} />
        </div>

      </div>

      <div className="stat-value">
        {value}
      </div>

      <div className="stat-description">
        {description}
      </div>

    </div>
  );
}


// ==========================================================
// TOKEN ANALYZER
// ==========================================================

function Analyzer({ tokenizer, tokenizers }) {

  const [text, setText] = useState(
    "Artificial intelligence is transforming the world. Tokenization converts text into smaller pieces that language models can process."
  );

  const [result, setResult] = useState(null);

  const [selectedToken, setSelectedToken] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");


  async function analyze() {

    setLoading(true);
    setError("");
    setSelectedToken(null);

    try {

      const data = await apiRequest("/api/tokenize", {
        method: "POST",
        body: JSON.stringify({
          text,
          tokenizer
        })
      });

      setResult(data);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }


  useEffect(() => {

    analyze();

  }, [tokenizer]);


  const stats = result?.stats;


  return (

    <>

      <PageHeader
        eyebrow="TOKENIZATION WORKSPACE"
        title="Token Analyzer"
        description="Explore how text is broken into tokens, IDs, bytes, and subword units."
      />


      {/* INPUT */}

      <section className="panel input-panel">

        <div className="panel-heading">

          <div>
            <h2>Input Text</h2>

            <p>
              Enter text to analyze its token structure.
            </p>
          </div>

          <div className="input-actions">

            <button
              className="secondary-button"
              onClick={() => {
                setText("");
                setResult(null);
              }}
            >
              Clear
            </button>

            <button
              className="secondary-button"
              onClick={() => setText(
                "Hello world! Artificial intelligence is changing technology. 🚀"
              )}
            >
              Example
            </button>

          </div>

        </div>


        <textarea
          className="text-input"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Type or paste your text here..."
        />


        <div className="input-bottom">

          <div className="input-count">

            {text.length.toLocaleString()} characters

            <span>·</span>

            {text.split(/\s+/).filter(Boolean).length} words

          </div>


          <button
            className="primary-button"
            onClick={analyze}
            disabled={loading}
          >

            {loading ? (
              <>
                <RefreshCw size={16} className="spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Analyze Tokens
              </>
            )}

          </button>

        </div>

      </section>


      {error && (

        <div className="error-box">
          {error}
        </div>

      )}


      {result && (

        <>


          {/* STATISTICS */}

          <section className="stats-grid">

            <StatCard
              label="Total Tokens"
              value={result.token_count}
              description="Token count for this text"
              icon={Layers}
            />

            <StatCard
              label="Unique Tokens"
              value={stats.unique_tokens}
              description="Distinct token IDs"
              icon={Database}
            />

            <StatCard
              label="UTF-8 Bytes"
              value={stats.bytes}
              description="Encoded text size"
              icon={Binary}
            />

            <StatCard
              label="Tokens / Word"
              value={stats.tokens_per_word}
              description="Average token density"
              icon={Activity}
            />

          </section>


          {/* TOKEN VISUALIZATION */}

          <section className="panel">

            <div className="panel-heading">

              <div>

                <h2>Token Visualization</h2>

                <p>
                  Click a token to inspect its details.
                </p>

              </div>

              <div className="token-total-badge">
                {result.token_count} tokens
              </div>

            </div>


            <div className="token-legend">

              {Object.entries(COLORS).map(([category, color]) => (

                <div
                  key={category}
                  className="legend-item"
                >

                  <span className={`legend-dot ${color}`} />

                  {category}

                </div>

              ))}

            </div>


            <div className="token-board">

              {result.tokens.map((token, index) => (

                <button
                  key={`${token.id}-${index}`}
                  className={`token-block ${COLORS[token.category] || "gray"} ${
                    selectedToken === index ? "selected" : ""
                  }`}
                  onClick={() => setSelectedToken(index)}
                  title={`Token ID: ${token.id}`}
                >

                  <span className="token-text">
                    {token.text === " "
                      ? "␣"
                      : token.text === "\n"
                      ? "↵"
                      : token.text}
                  </span>

                  <span className="token-id">
                    {token.id}
                  </span>

                </button>

              ))}

            </div>


            {selectedToken !== null && (

              <TokenDetails
                token={result.tokens[selectedToken]}
                index={selectedToken}
              />

            )}

          </section>


          {/* ANALYTICS */}

          <div className="analytics-grid">


            {/* LENGTH HISTOGRAM */}

            <section className="panel">

              <div className="panel-heading">

                <div>

                  <h2>Token Length Distribution</h2>

                  <p>
                    Tokens grouped by displayed text length
                  </p>

                </div>

              </div>


              <div className="histogram">

                {Object.entries(stats.length_hist).map(([length, count]) => {

                  const max = Math.max(
                    ...Object.values(stats.length_hist),
                    1
                  );

                  const height = (count / max) * 100;

                  return (

                    <div
                      className="histogram-column"
                      key={length}
                    >

                      <span className="histogram-value">
                        {count}
                      </span>

                      <div className="histogram-bar-area">

                        <div
                          className="histogram-bar"
                          style={{
                            height: `${height}%`
                          }}
                        />

                      </div>

                      <span className="histogram-label">
                        {length}
                      </span>

                    </div>

                  );

                })}

              </div>

            </section>


            {/* TOP TOKENS */}

            <section className="panel">

              <div className="panel-heading">

                <div>

                  <h2>Most Frequent Tokens</h2>

                  <p>
                    Repeated token patterns
                  </p>

                </div>

              </div>


              <div className="top-token-list">

                {stats.top_tokens.map((item, index) => (

                  <div
                    className="top-token-row"
                    key={`${item.text}-${index}`}
                  >

                    <span className="top-token-rank">
                      {index + 1}
                    </span>

                    <span className="top-token-text">
                      {item.text || "Empty"}
                    </span>

                    <span className="top-token-count">
                      {item.count}
                    </span>

                  </div>

                ))}

              </div>

            </section>


          </div>


          {/* CATEGORY BREAKDOWN */}

          <section className="panel">

            <div className="panel-heading">

              <div>

                <h2>Token Categories</h2>

                <p>
                  Distribution by category
                </p>

              </div>

            </div>


            <div className="category-bars">

              {Object.entries(stats.categories).map(([category, count]) => (

                <div
                  className="category-row"
                  key={category}
                >

                  <div className="category-name">

                    <span className={`legend-dot ${COLORS[category]}`} />

                    {category}

                  </div>


                  <div className="category-track">

                    <div
                      className={`category-fill ${COLORS[category]}`}
                      style={{
                        width: `${(count / result.token_count) * 100}%`
                      }}
                    />

                  </div>


                  <span className="category-count">
                    {count}
                  </span>

                </div>

              ))}

            </div>

          </section>


        </>

      )}

    </>
  );
}


// ==========================================================
// TOKEN DETAILS
// ==========================================================

function TokenDetails({ token, index }) {

  return (

    <div className="token-detail-card">

      <div className="token-detail-header">

        <div>

          <div className="eyebrow">
            SELECTED TOKEN · #{index + 1}
          </div>

          <h3>
            {token.text || "(empty token)"}
          </h3>

        </div>

        <span className={`category-pill ${COLORS[token.category]}`}>
          {token.category}
        </span>

      </div>


      <div className="token-detail-grid">

        <Detail label="Token ID" value={token.id} />

        <Detail label="Byte Length" value={token.bytes} />

        <Detail label="Start Position" value={token.start} />

        <Detail label="End Position" value={token.end} />

        <Detail label="UTF-8 Fragment" value={token.fragment ? "Yes" : "No"} />

        <Detail label="Hex Bytes" value={token.hex || "—"} />

      </div>

    </div>

  );
}


function Detail({ label, value }) {

  return (

    <div className="detail-item">

      <div className="detail-label">
        {label}
      </div>

      <div className="detail-value">
        {String(value)}
      </div>

    </div>

  );
}


// ==========================================================
// TOKENIZER COMPARISON
// ==========================================================

function Compare({ tokenizers }) {

  const [text, setText] = useState(
    "Artificial intelligence is changing the world."
  );

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");


  async function compare() {

    setLoading(true);
    setError("");

    try {

      const data = await apiRequest("/api/compare", {
        method: "POST",
        body: JSON.stringify({ text })
      });

      setResult(data.rows);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }


  const maxCount = Math.max(
    ...(result || []).map(item => item.count),
    1
  );


  return (

    <>

      <PageHeader
        eyebrow="ENCODING ANALYSIS"
        title="Tokenizer Comparison"
        description="Compare how different tokenization encodings split the same input text."
      />


      <section className="panel">

        <div className="panel-heading">

          <div>

            <h2>Comparison Input</h2>

            <p>
              All supported encodings will analyze this text.
            </p>

          </div>

        </div>


        <textarea
          className="text-input"
          value={text}
          onChange={e => setText(e.target.value)}
        />


        <div className="input-bottom">

          <span className="input-count">
            {text.length} characters
          </span>

          <button
            className="primary-button"
            onClick={compare}
            disabled={loading}
          >

            <BarChart3 size={16} />

            {loading ? "Comparing..." : "Compare Encodings"}

          </button>

        </div>

      </section>


      {error && (
        <div className="error-box">{error}</div>
      )}


      {result && (

        <section className="panel">

          <div className="panel-heading">

            <div>

              <h2>Results</h2>

              <p>
                Token counts across encodings
              </p>

            </div>

          </div>


          <div className="compare-chart">

            {result.map(item => (

              <div
                className="compare-row"
                key={item.id}
              >

                <div className="compare-name">
                  {item.label}
                </div>

                <div className="compare-track">

                  <div
                    className="compare-fill"
                    style={{
                      width: `${(item.count / maxCount) * 100}%`
                    }}
                  />

                </div>

                <div className="compare-count">
                  {item.count}
                </div>

              </div>

            ))}

          </div>


          <div className="compare-table">

            <div className="compare-table-header">
              <span>Encoding</span>
              <span>Tokens</span>
              <span>Chars / Token</span>
            </div>


            {result.map(item => (

              <div
                className="compare-table-row"
                key={item.id}
              >

                <span>

                  <strong>{item.label}</strong>

                  <small>{item.id}</small>

                </span>

                <span>{item.count}</span>

                <span>{item.chars_per_token}</span>

              </div>

            ))}

          </div>

        </section>

      )}

    </>

  );
}


// ==========================================================
// PIPELINE EXPLORER
// ==========================================================

function Pipeline({ tokenizer }) {

  const [text, setText] = useState(
    "Hello world! Tokenization is fascinating. 🚀"
  );

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");


  async function runPipeline() {

    setLoading(true);
    setError("");

    try {

      const data = await apiRequest("/api/pipeline", {
        method: "POST",
        body: JSON.stringify({
          text,
          tokenizer
        })
      });

      setResult(data);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }


  useEffect(() => {

    runPipeline();

  }, [tokenizer]);


  return (

    <>

      <PageHeader
        eyebrow="TOKENIZATION INTERNALS"
        title="Pipeline Explorer"
        description="Explore the stages from raw text to UTF-8 bytes, regex chunks, BPE pieces, and token IDs."
      />


      <section className="panel">

        <div className="panel-heading">

          <div>

            <h2>Pipeline Input</h2>

            <p>
              Enter a short text for detailed analysis.
            </p>

          </div>

        </div>


        <textarea
          className="text-input"
          value={text}
          onChange={e => setText(e.target.value)}
        />


        <div className="input-bottom">

          <span className="input-count">
            Maximum detailed analysis: 2,000 characters
          </span>

          <button
            className="primary-button"
            onClick={runPipeline}
            disabled={loading}
          >

            <Activity size={16} />

            {loading ? "Processing..." : "Run Pipeline"}

          </button>

        </div>

      </section>


      {error && (
        <div className="error-box">{error}</div>
      )}


      {result && (

        <div className="pipeline-container">


          {result.truncated && (

            <div className="warning-box">
              Your text was shortened to the first 2,000 characters for pipeline visualization.
            </div>

          )}


          {/* RAW TEXT */}

          <PipelineStage
            number="01"
            title="Raw Text"
            description="Original input before tokenization."
          >

            <div className="pipeline-raw">
              {result.raw}
            </div>

          </PipelineStage>


          <div className="pipeline-arrow">
            <ArrowDown size={20} />
          </div>


          {/* BYTES */}

          <PipelineStage
            number="02"
            title="UTF-8 Bytes"
            description={`${result.byte_count} total bytes. Displaying up to 600 bytes.`}
          >

            <div className="byte-grid">

              {result.bytes.map((byte, index) => (

                <div
                  className="byte-cell"
                  key={index}
                  title={`Byte ${index}: ${byte}`}
                >
                  {byte}
                </div>

              ))}

            </div>

          </PipelineStage>


          <div className="pipeline-arrow">
            <ArrowDown size={20} />
          </div>


          {/* REGEX CHUNKS */}

          <PipelineStage
            number="03"
            title="Regex Pre-tokenization"
            description="The encoding's regex pattern separates text into chunks before BPE."
          >

            <div className="chunk-list">

              {result.chunks.map((chunk, index) => (

                <div
                  className="chunk-card"
                  key={index}
                >

                  <div className="chunk-header">

                    <span>
                      Chunk {index + 1}
                    </span>

                    <span>
                      {chunk.start}–{chunk.end}
                    </span>

                  </div>

                  <div className="chunk-text">
                    {chunk.text}
                  </div>

                </div>

              ))}

            </div>

          </PipelineStage>


          <div className="pipeline-arrow">
            <ArrowDown size={20} />
          </div>


          {/* BPE TOKENS */}

          <PipelineStage
            number="04"
            title="BPE Token Pieces"
            description="Each regex chunk is encoded into token pieces."
          >

            <div className="chunk-list">

              {result.chunks.map((chunk, index) => (

                <div
                  className="chunk-card"
                  key={index}
                >

                  <div className="chunk-header">

                    <span>
                      Chunk {index + 1}
                    </span>

                    <span>
                      {chunk.tokens.length} tokens
                    </span>

                  </div>


                  <div className="pipeline-token-row">

                    {chunk.tokens.map((token, tokenIndex) => (

                      <div
                        className="pipeline-token"
                        key={tokenIndex}
                      >

                        <span className="pipeline-token-text">
                          {token.text || "∅"}
                        </span>

                        <span className="pipeline-token-id">
                          {token.id}
                        </span>

                      </div>

                    ))}

                  </div>

                </div>

              ))}

            </div>

          </PipelineStage>


          <div className="pipeline-arrow">
            <ArrowDown size={20} />
          </div>


          {/* FINAL IDs */}

          <PipelineStage
            number="05"
            title="Final Token IDs"
            description={`${result.ids.length} token IDs produced by the selected encoding.`}
          >

            <div className="id-grid">

              {result.ids.map((id, index) => (

                <div
                  className="id-cell"
                  key={index}
                >

                  <span className="id-index">
                    {index}
                  </span>

                  <strong>{id}</strong>

                </div>

              ))}

            </div>

          </PipelineStage>


        </div>

      )}

    </>

  );
}


function PipelineStage({
  number,
  title,
  description,
  children
}) {

  return (

    <section className="panel pipeline-stage">

      <div className="pipeline-stage-heading">

        <div className="stage-number">
          {number}
        </div>

        <div>

          <h2>{title}</h2>

          <p>{description}</p>

        </div>

      </div>

      {children}

    </section>

  );
}


// ==========================================================
// BATCH PLAYGROUND
// ==========================================================

function Batch({ tokenizer }) {

  const [text, setText] = useState(
    "Hello world\nArtificial Intelligence\nPython\nこんにちは\n😀\nTokenization"
  );

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");


  async function analyzeBatch() {

    const texts = text
      .split("\n")
      .filter(item => item.trim() !== "");


    if (!texts.length) {

      setError("Enter at least one text.");
      return;
    }


    setLoading(true);
    setError("");

    try {

      const data = await apiRequest("/api/batch", {
        method: "POST",
        body: JSON.stringify({
          texts,
          tokenizer
        })
      });

      setResult(data.results);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }

  }


  return (

    <>

      <PageHeader
        eyebrow="MULTI TEXT ANALYSIS"
        title="Batch Playground"
        description="Analyze multiple words, languages, emojis, and sentences using the same tokenizer."
      />


      <section className="panel">

        <div className="panel-heading">

          <div>

            <h2>Text Samples</h2>

            <p>
              Enter one sample per line.
            </p>

          </div>

        </div>


        <textarea
          className="text-input batch-input"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Enter text samples, one per line..."
        />


        <div className="input-bottom">

          <span className="input-count">
            {text.split("\n").filter(Boolean).length} samples
          </span>

          <button
            className="primary-button"
            onClick={analyzeBatch}
            disabled={loading}
          >

            <Boxes size={16} />

            {loading ? "Analyzing..." : "Analyze Batch"}

          </button>

        </div>

      </section>


      {error && (
        <div className="error-box">{error}</div>
      )}


      {result && (

        <section className="panel">

          <div className="panel-heading">

            <div>

              <h2>Batch Results</h2>

              <p>
                Each sample is tokenized separately.
              </p>

            </div>

          </div>


          <div className="batch-results">

            {result.map((item, index) => (

              <div
                className="batch-card"
                key={index}
              >

                <div className="batch-card-header">

                  <span className="batch-index">
                    Sample {index + 1}
                  </span>

                  <span className="batch-count">
                    {item.count} tokens
                  </span>

                </div>


                <div className="batch-original">
                  {item.text}
                </div>


                <div className="batch-token-list">

                  {item.pieces.map((piece, tokenIndex) => (

                    <div
                      className="batch-token"
                      key={tokenIndex}
                    >

                      <span>
                        {piece.text || "∅"}
                      </span>

                      <small>
                        {piece.id}
                      </small>

                    </div>

                  ))}

                </div>

              </div>

            ))}

          </div>

        </section>

      )}

    </>

  );

}


// ==========================================================
// VOCABULARY EXPLORER
// ==========================================================

function Vocabulary({ tokenizer }) {

  const [tokenId, setTokenId] = useState("");

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");


  async function lookup() {

    if (tokenId.trim() === "") {

      setError("Enter a token ID.");
      return;
    }

    setLoading(true);
    setError("");

    try {

      const data = await apiRequest(
        `/api/vocab/${tokenizer}/${tokenId}`
      );

      setResult(data);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }

  }


  async function randomToken() {

    setLoading(true);
    setError("");

    try {

      const data = await apiRequest(
        `/api/vocab/${tokenizer}`
      );

      setResult(data);

      setTokenId(String(data.id));

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }

  }


  useEffect(() => {

    setResult(null);
    setTokenId("");

  }, [tokenizer]);


  return (

    <>

      <PageHeader
        eyebrow="VOCABULARY INSPECTION"
        title="Vocabulary Explorer"
        description="Look up token IDs, inspect their byte representation, or discover random tokens from a tokenizer vocabulary."
      />


      <section className="panel">

        <div className="panel-heading">

          <div>

            <h2>Token Lookup</h2>

            <p>
              Enter a token ID or select a random token.
            </p>

          </div>

        </div>


        <div className="lookup-form">

          <input
            type="number"
            value={tokenId}
            onChange={e => setTokenId(e.target.value)}
            placeholder="Enter token ID..."
          />


          <button
            className="primary-button"
            onClick={lookup}
            disabled={loading}
          >

            <Search size={16} />

            Lookup

          </button>


          <button
            className="secondary-button"
            onClick={randomToken}
            disabled={loading}
          >

            <RefreshCw size={16} />

            Random Token

          </button>

        </div>


        {error && (
          <div className="error-box">{error}</div>
        )}


        {result && (

          <div className="vocab-result">

            <div className="vocab-main">

              <div className="eyebrow">
                TOKEN CONTENT
              </div>

              <div className="vocab-text">
                {result.text || "(empty or special byte fragment)"}
              </div>

            </div>


            <div className="vocab-grid">

              <Detail
                label="Token ID"
                value={result.id}
              />

              <Detail
                label="Byte Count"
                value={result.bytes}
              />

              <Detail
                label="Hexadecimal"
                value={result.hex || "—"}
              />

            </div>

          </div>

        )}

      </section>


      <section className="panel vocab-info">

        <div className="info-icon">
          <CircleHelp size={20} />
        </div>

        <div>

          <h3>What is a tokenizer vocabulary?</h3>

          <p>
            A tokenizer vocabulary contains entries associated with token IDs.
            Token IDs are numerical representations used by language models.
            Some entries represent whole words, while others represent
            subwords, spaces, symbols, or byte fragments.
          </p>

        </div>

      </section>

    </>

  );

}


export default App;
