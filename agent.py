import os
import requests
from typing import List, Dict

from Bio import Entrez

from pydantic import BaseModel
from langchain_openai import ChatOpenAI
from langchain_core.tools import tool
from langchain_core.prompts import ChatPromptTemplate
from langchain.agents import create_agent
from langchain.agents.structured_output import ToolStrategy
import time

DB = "pubmed"
QUERY = "key genes in guanidine metabolism"
RETMAX = 5  # how many hits to work with
MAX_TOOL_CHARS = 500000

# NCBI requires that you identify yourself via email, and recommends using an API key
# for higher rate limits. Both should be set in .env file.
Entrez.email = os.getenv("NCBI_EMAIL")
if not Entrez.email:
    raise ValueError("NCBI_EMAIL must be set in .env file")

ncbi_api_key = os.getenv("NCBI_API_KEY")
if ncbi_api_key:
    Entrez.api_key = ncbi_api_key

class ContactInfo(BaseModel):
    gene_name: str
    old_annotation: str
    new_annotation: str
    source_paper_1: str
    source_paper_2: str
    report: str


# ----------------------------
# PubMed search helper
# ----------------------------

def _fetch_guanidine_pubmed() -> str:
    """
    Run ESearch -> ESummary for the hard-coded query 'guanidine metabolism'
    and return a compact text blob with a paper list (no full abstracts).
    """

    # 1) ESearch: search PubMed and store results on the History server.
    print(f"[PubMed] Searching for query: {QUERY!r}")
    search_handle = Entrez.esearch(
        db=DB,
        term=QUERY,
        usehistory="y",
        retmax=RETMAX,
    )
    search_record = Entrez.read(search_handle)
    search_handle.close()

    count = int(search_record["Count"])
    webenv = search_record["WebEnv"]
    query_key = search_record["QueryKey"]

    if count == 0:
        return "No PubMed hits found for 'guanidine metabolism'."

    lines: List[str] = []
    lines.append(
        f"PubMed search for {QUERY!r} returned {count} hits (showing up to {RETMAX}).\n"
    )

    # 2) ESummary: get XML document summaries (DocSums) for the result set.
    print("[PubMed] Fetching document summaries (ESummary)…")
    summary_handle = Entrez.esummary(
        db=DB,
        webenv=webenv,
        query_key=query_key,
        retmax=RETMAX,
    )
    summary_records = Entrez.read(summary_handle)
    summary_handle.close()

    lines.append("=== Top document summaries ===")
    for i, doc in enumerate(summary_records, start=1):
        pmid = doc.get("Id")
        title = (doc.get("Title") or "").strip()
        journal = doc.get("FullJournalName") or doc.get("Source", "")
        pubdate = doc.get("PubDate", "")

        lines.append(f"[{i}] PMID {pmid} | {pubdate} | {journal}")
        lines.append(f"     {title}")

    # Join and hard-truncate to be extra safe about message size
    text = "\n".join(lines)
    if len(text) > MAX_TOOL_CHARS:
        text = text[:MAX_TOOL_CHARS] + "\n\n[TRUNCATED OUTPUT]\n"

    return text

@tool
def pubmed_search(question: str) -> str:
    """
    Retrieve PubMed literature for guanidine metabolism and return
    document summaries plus abstracts.

    The input is the user's question; the tool ignores it for the query
    (which is hard-coded to 'guanidine metabolism') but you may use it
    to decide how to interpret the results in your answer.
    """
    return _fetch_guanidine_pubmed()

# ----------------------------
# CLI entrypoint
# ----------------------------

def main():
    print("=== PubMed Literature Agent (GPT-5) ===")
    user_query = input(
        "Enter your question: "
    ).strip()

    if not user_query:
        print("No input provided. Exiting.")
        return

    # LLM: GPT-5 via OpenAI (through langchain-openai)
    # API key should be set in .env file as OPENAI_API_KEY
    openai_api_key = os.getenv("OPENAI_API_KEY")
    if not openai_api_key:
        raise ValueError("OPENAI_API_KEY must be set in .env file")
    
    llm = ChatOpenAI(
        model="gpt-5",       # <-- use GPT-5
        temperature=0.7,
        api_key=openai_api_key
    )

    agent = create_agent(
        model=llm,
        response_format=ToolStrategy(ContactInfo)
    )

    result = agent.invoke({
        "messages": [{"role": "user", "content": f"User asked: {user_query} Return a structued answer and a report indicating all genes involved and its corresponding old annotated function and current annotation, following by 2 source papers. Call this tool AT MOST ONCE. After you see its output, you must answer."}]
    })

    print("\n=== Detailed Report ===\n")
    print(result["structured_response"])


if __name__ == "__main__":
    main()
