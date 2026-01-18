# LangGraph Studio Setup

This project is set up for developing and debugging LangGraph applications using LangGraph Studio.

## Prerequisites

- Python 3.11 or higher
- pip (Python package manager)

## Setup Instructions

### 1. Install LangGraph CLI

Install the LangGraph CLI with the in-memory option:

```bash
pip install -U "langgraph-cli[inmem]"
```

### 2. Set up Environment Variables

Create a `.env` file in the project root from the example:

```bash
# Copy the example file (Windows PowerShell)
Copy-Item .env.example .env

# Or create manually
New-Item -Path .env -ItemType File
```

Then edit `.env` and add your API keys:
- `OPENAI_API_KEY` - Your OpenAI API key (required)
- `NCBI_EMAIL` - Your email address (required by NCBI for API usage)
- `NCBI_API_KEY` - Your NCBI API key (optional but recommended for higher rate limits)
- `LANGSMITH_API_KEY` - Your LangSmith API key (optional but recommended for debugging)

See `.env.example` for a template with all required variables.

### 3. Install Project Dependencies

Install the project dependencies in editable mode:

```bash
pip install -e .
```

### 4. Start LangGraph Development Server

Run the development server:

```bash
langgraph dev
```

This will start the LangGraph server on `http://127.0.0.1:2024` with live code reloading.

### 5. Access LangGraph Studio

Once the server is running, the CLI will provide a URL to access LangGraph Studio. It should look like:

```
https://smith.langchain.com/studio/?baseUrl=http://127.0.0.1:2024
```

Open this URL in your browser to:
- Interact with your agent
- Visualize the graph architecture
- Debug agent behavior
- View execution traces

## Project Structure

```
.
├── src/
│   └── agent.py          # Your LangGraph agent definition
├── langgraph.json        # LangGraph configuration
├── pyproject.toml        # Project dependencies
├── .env                  # Environment variables (create from .env.example - NOT committed to git)
├── .env.example          # Example environment variables template
└── README.md             # This file
```

## Troubleshooting

### Safari Users

If you're using Safari and having connection issues, use the `--tunnel` option:

```bash
langgraph dev --tunnel
```

This creates a secure tunnel that works with Safari.

### Port Already in Use

If port 2024 is already in use, you can specify a different port:

```bash
langgraph dev --port 2025
```

## Next Steps

- Modify `src/agent.py` to build your own agent
- Add more nodes and edges to create complex workflows
- Check the [LangGraph documentation](https://docs.langchain.com/langgraph) for more examples

