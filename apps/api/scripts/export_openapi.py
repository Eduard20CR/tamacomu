"""Print the API's OpenAPI schema as JSON, with no server and no database running.

The web's types are generated from it: run scripts/generate-api-types.sh from the repo root.
"""

import json

from app.main import app


def main() -> None:
    print(json.dumps(app.openapi(), indent=2))


if __name__ == "__main__":
    main()
