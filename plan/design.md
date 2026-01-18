






Text Encoder output (semantic meaning)
          ↓
    ┌────────────────┐
    │  Fusion Model  │  ← combines biology text + omics structure
    └────────────────┘
          ↑
Graph Encoder output (network context)






User / pipeline request
        ↓
[1] Orchestrator
        ↓
[2] Data Harvester ───→ shared artifacts (genes, omics)
        ↓                      ↓
[3] Text-View Builder     [4] Graph-View Builder
        ↓                      ↓
        └────→ [5] Multimodal Encoder & Fusion
                           ↓
                  [6] Task Head Agent
                           ↓
                 [7] Report / Human-in-loop








## 1. Task Orchestrator (brain / router)

**Input:** “Update annotations for Synechocystis 6803 genes, prioritize guanidine metabolism.”

**Output:** A plan like:

- fetch genome + expression sets
- build text features for all loci
- build regulation/coexpression graph
- run fusion
- produce 3 lists: “correct legacy”, “new functions”, “genes to test”

**What it does:**

- Detects which sub-tasks are needed (re-annotate? predict? rank?).
- Checks what data already exists in storage (Supabase / S3 / your RAGFlow KB) so we don’t re-download.
- Calls the next agents **in order** and merges their artifacts.

Think of this as your “controller” chain in LangChain.

---

## 2. Data Harvester / Normalizer

**Job:** turn messy bio data into standardized inputs.

**Substeps:**

1. **Genome / locus list loader** – pull Synechocystis 6803 gene list with IDs like `sll1077`, `slr2031`, etc.
2. **Annotation fetcher** – grab legacy annotations (old GenBank, NCBI, UniProt) and *possible* updated ones.
3. **Omics fetcher** – pull RNA-seq matrices, possibly from multiple experiments.
4. **Batch correction / normalization** – run the typical: log-transform, ComBat / RUV / simple per-batch z-score.

**Output artifact (very important):**

```json
{
  "genes": [
    {
      "id": "sll1077",
      "legacy_annotation": "Agmatinase (SpeB)",
      "sources": [
        "NCBI: ...",
        "Uniprot: ..."
      ]
    },
    ...
  ],
  "expression_matrix_ref": "s3://.../syn6803_expression.parquet",
  "metadata": {
    "strain": "PCC 6803",
    "n_samples": 312,
    "conditions": ["N-limited", "light shift", ...]
  }
}

```

This artifact is what both the **Text-View** and **Graph-View** agents will read.

---

## 3. Text-View Builder (LLM-facing agent)

**Why:** your model needs a **textual description per gene** that’s as rich as possible, because text encoders do better when the input is verbose and structured.

**What it does:**

- For each gene, compile:
    - gene/locus ID
    - legacy annotation
    - any updated / conflicting annotation
    - organism
    - nearby genes / operon notes
    - literature snippets that mention this gene or its homologs
- Then **format** this into a canonical promptable text, e.g.:

> Gene: sll1077
> 
> 
> Organism: Synechocystis sp. PCC 6803
> 
> Legacy annotation: Agmatinase (SpeB)
> 
> Updated/candidate annotation: Guanidinase (GdmH), arginase-family
> 
> Evidence: co-occurs with genes for guanidine metabolism in cyanobacteria; homologs in *Bacillus* annotated as guanidinase; catalytic residues conserved.
> 

**Output artifact:**

```json
{
  "text_views": {
    "sll1077": "Gene: sll1077 ...",
    "sll0228": "Gene: sll0228 ..."
  }
}

```

Later, the fusion agent will feed this to the **text encoder** (BERT-style).

---

## 4. Graph-View Builder (structure agent)

This is your biology-structure agent.

**Inputs:**

- normalized expression
- TF / sigma-factor info
- operon maps
- coexpression (corr / mutual info)
- maybe protein–protein from other cyanobacteria

**What it does:**

1. Build **nodes**: genes, transcripts, regulators, sometimes metabolites.
2. Build **edges** with types:
    - `COEXPRESSED_WITH`
    - `REGULATED_BY`
    - `IN_OPERON_WITH`
    - `ORTHOLOG_OF`
    - `IN_PATHWAY`
3. Store it as a **heterogeneous graph** (PyG / DGL format, or just JSON if early stage).

**Output artifact:**

```json
{
  "graph": {
    "nodes": [
      {"id": "sll1077", "type": "gene"},
      {"id": "rre1", "type": "TF"}
    ],
    "edges": [
      {"src": "rre1", "dst": "sll1077", "type": "REGULATES"},
      {"src": "sll1077", "dst": "sll0228", "type": "COEXPRESSED_WITH"}
    ]
  }
}

```

This is what the **GNN** will eat.

---

## 5. Multimodal Encoder & Fusion Agent

This is the **heart** — the part you summarized earlier.

**Inputs:**

- `text_views[...]` → goes into **text encoder**
- `graph` → goes into **GNN / R-GCN**
- optional: omics vectors per gene (expression profile) → small MLP encoder

**Steps inside this agent:**

1. **Text encoder**: `t_i = TextEnc(text_views[gene_i])`
2. **Graph encoder**: `g_i = GNN(graph, node=gene_i)`
3. **Fusion** (several options):
    - concat + MLP: `z_i = MLP([t_i || g_i])`
    - gated fusion: `α = sigmoid(W[t_i || g_i])`, `z_i = α * t_i + (1-α) * g_i`
    - cross-attention if you want fancier
4. Save **z_i** as the unified embedding for gene i.

**Output artifact:**

```json
{
  "embeddings": {
    "sll1077": [0.12, -0.4, 0.98, ...],
    "sll0228": [...],
    ...
  }
}

```

This artifact is task-agnostic, so you can reuse it for multiple downstream tasks.

---

## 6. Task Head Agent (multi-head)

Now we mount **three separate “heads”** on top of the fused embedding. This maps perfectly to the 3 tasks in your doc.

**Head A – Re-annotation head**

- Input: `z_i`, legacy label, organism
- Output: corrected label + confidence + rationale
- Logic: classification over controlled vocab (EC numbers, UniProt keywords) + textual justification

**Head B – Function completion head**

- Input: `z_i`
- Output: 1–3 GO/KEGG/process labels + confidence
- Logic: k-NN over known genes in embedding space, or softmax over known processes

**Head C – Condition-specific ranking head**

- Input: `z_i`, plus condition/query, e.g. “guanidine metabolism in N-fixing strain”
- Output: ranked list of genes with influence scores

**Output artifact (final machine answer):**

```json
{
  "reannotation": [
    {
      "gene": "sll1077",
      "old": "Agmatinase",
      "new": "Guanidinase (guanidine amidinohydrolase)",
      "confidence": 0.91,
      "evidence": ["text: homologs in guanidine pathway", "graph: coexpression with gdm genes"]
    }
  ],
  "function_prediction": [
    {
      "gene": "slr2031",
      "predicted_function": ["cell envelope / S-layer", "export"],
      "confidence": 0.73
    }
  ],
  "importance_ranking": [
    {
      "gene": "rre1",
      "score": 0.88,
      "role": "two-component response regulator"
    }
  ]
}

```

---

## 7. Scientist-in-the-Loop / Report Agent

Because biology is noisy, we don’t just dump predictions.

**What this agent does:**

- Groups genes into **tiers**:
    - Tier 1: high-confidence, multi-evidence
    - Tier 2: plausible but needs experiment
    - Tier 3: low signal / conflicting
- Generates a **human-readable report**:
    - “These 5 genes should be re-annotated immediately in our local genome DB.”
    - “These 3 should go to Pakrasi Lab for expression validation.”
    - “These 2 are candidates for guanidine metabolism in the SFEE project.”

Optionally this is where you plug in RAGFlow / Supabase to **write back** the new annotations.