# Call OpenAI directly through its SDK, without a gateway

The API calls OpenAI directly with the official `openai` Python SDK and the Responses API, starting with `gpt-6-luna`; there is no gateway such as OpenRouter. The model is a setting (`LLM_MODEL`, with the key in `LLM_API_KEY`), so moving to another OpenAI model needs no code change. We chose OpenAI because its Structured Outputs force each answer to follow a JSON Schema as a stable feature (DeepSeek, the cheaper-looking option, only offers this for tools, in beta), because `gpt-6-luna` costs as little as the cheapest alternatives ($0.10 input / $0.50 output per 1M tokens in December 2026), and because `langchain-openai` is LangChain's most complete integration if LangGraph comes later. The Responses API is used from the start so that tools work with reasoning on, which Chat Completions does not allow.

## Consequences

- Changing provider is a code change in the API's LLM client, not only a setting; we accept that in exchange for one less intermediary and its fee.
- OpenAI does not return the cost of a call, only its tokens. The API computes each call's cost from the `usage` tokens and per-model prices kept in its settings (reasoning tokens are billed as output) and writes it to a structured log.
- Pydantic still checks every answer, and the code still checks ranges and applies the consequences ([ADR-0002](0002-llm-decides-code-executes.md)): forcing the format is not trusting the content.
