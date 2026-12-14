# The LLM decides, the code executes

A Gummy's LLM chooses what it says and which Action it takes, in validated structured output, but the code applies the consequences: damage, Health, Death, Needs, and Affinity changes from Actions. Where the LLM judges something the code cannot, such as the tone of a conversation, it picks a value from a small fixed range and the code checks and applies it. This keeps one bad or manipulated model answer from killing every Gummy or breaking the game's rules, and makes the outcomes testable without an LLM.
